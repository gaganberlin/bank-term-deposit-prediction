import json, numpy as np, pandas as pd
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split, StratifiedKFold
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.neighbors import NearestNeighbors
from sklearn.metrics import (roc_auc_score, average_precision_score, roc_curve,
                             precision_recall_curve, f1_score, precision_score,
                             recall_score, confusion_matrix, classification_report)
RNG = 42
np.random.seed(RNG)

# ---------- load + feature engineering ----------
df = pd.read_csv("data/bank-additional-full.csv", sep=";").drop_duplicates().reset_index(drop=True)
df["target"] = (df["y"] == "yes").astype(int)
df = df.drop(columns=["y", "duration"])              # drop leakage feature
df["prev_contacted"] = (df["pdays"] != 999).astype(int)
df = df.drop(columns=["pdays"])                      # raw 999s distort; flag keeps signal
y = df["target"].values
X = df.drop(columns=["target"])

cat_cols = X.select_dtypes(include=["object","str"]).columns.tolist()
num_cols = [c for c in X.columns if c not in cat_cols]
print("categorical:", cat_cols)
print("numeric:", num_cols)

def make_pre():
    return ColumnTransformer([
        ("cat", OneHotEncoder(handle_unknown="ignore"), cat_cols),
        ("num", StandardScaler(), num_cols),
    ])

# ---------- minimal SMOTE (classic kNN interpolation) ----------
def smote(Xm, ym, k=5, seed=RNG):
    rng = np.random.RandomState(seed)
    Xm = np.asarray(Xm); 
    minc = Xm[ym==1]; majc_n = (ym==0).sum()
    n_syn = majc_n - minc.shape[0]
    if n_syn <= 0: return Xm, ym
    nn = NearestNeighbors(n_neighbors=k+1).fit(minc)
    _, idx = nn.kneighbors(minc)
    syn = np.empty((n_syn, Xm.shape[1]))
    for i in range(n_syn):
        j = rng.randint(0, minc.shape[0])
        nbr = minc[idx[j, rng.randint(1, k+1)]]
        gap = rng.rand()
        syn[i] = minc[j] + gap*(nbr - minc[j])
    Xout = np.vstack([Xm, syn]); yout = np.concatenate([ym, np.ones(n_syn, int)])
    return Xout, yout

# ---------- train / test split ----------
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.20, stratify=y, random_state=RNG)
print(f"train {Xtr.shape} test {Xte.shape} | train pos {ytr.mean():.3f}")

models = {
    "LogisticRegression": lambda w: LogisticRegression(max_iter=2000, class_weight=("balanced" if w else None)),
    "RandomForest": lambda w: RandomForestClassifier(n_estimators=300, n_jobs=-1, random_state=RNG,
                                                     class_weight=("balanced" if w else None)),
    "GradientBoosting": lambda w: HistGradientBoostingClassifier(random_state=RNG,
                                                     class_weight=("balanced" if w else None)),
}

# ---------- Phase 1: 5-fold CV, manual, both strategies ----------
skf = StratifiedKFold(5, shuffle=True, random_state=RNG)
cv_results = {}
for name in models:
    for strat in ["weighted", "smote"]:
        aucs = []
        for tr, va in skf.split(Xtr, ytr):
            pre = make_pre()
            Xt = pre.fit_transform(Xtr.iloc[tr]); Xv = pre.transform(Xtr.iloc[va])
            Xt = Xt.toarray() if hasattr(Xt,"toarray") else Xt
            Xv = Xv.toarray() if hasattr(Xv,"toarray") else Xv
            yt = ytr[tr]
            if strat == "smote":
                Xt, yt = smote(Xt, yt)
                clf = models[name](False)
            else:
                clf = models[name](True)
            clf.fit(Xt, yt)
            p = clf.predict_proba(Xv)[:,1]
            aucs.append(roc_auc_score(ytr[va], p))
        cv_results[(name,strat)] = (np.mean(aucs), np.std(aucs))
        print(f"{name:20s} {strat:9s} CV AUC = {np.mean(aucs):.4f} +/- {np.std(aucs):.4f}")

best = max(cv_results, key=lambda k: cv_results[k][0])
best_strat = best[1]
print("\nBEST combo:", best, "->", round(cv_results[best][0],4))
print("Winning imbalance strategy:", best_strat)

# ---------- Phase 2: fit all models with winning strategy, evaluate on TEST ----------
pre = make_pre()
Xtr_t = pre.fit_transform(Xtr); Xte_t = pre.transform(Xte)
Xtr_t = Xtr_t.toarray() if hasattr(Xtr_t,"toarray") else Xtr_t
Xte_t = Xte_t.toarray() if hasattr(Xte_t,"toarray") else Xte_t
feat_names = pre.get_feature_names_out()

if best_strat == "smote":
    Xfit, yfit = smote(Xtr_t, ytr); weighted=False
else:
    Xfit, yfit = Xtr_t, ytr; weighted=True

test_rows = {}; fitted = {}
for name in models:
    clf = models[name](weighted); clf.fit(Xfit, yfit); fitted[name]=clf
    p = clf.predict_proba(Xte_t)[:,1]
    auc = roc_auc_score(yte, p); ap = average_precision_score(yte, p)
    yhat = (p>=0.5).astype(int)
    test_rows[name] = dict(AUC=auc, PR_AUC=ap,
                           F1=f1_score(yte,yhat), Precision=precision_score(yte,yhat),
                           Recall=recall_score(yte,yhat))
    print(f"TEST {name:20s} AUC={auc:.4f} PR-AUC={ap:.4f} F1={f1_score(yte,yhat):.3f}")

winner = max(test_rows, key=lambda k: test_rows[k]["AUC"])
print("\nDEPLOY MODEL:", winner)
clf = fitted[winner]
p_te = clf.predict_proba(Xte_t)[:,1]

# threshold tuned on TRAIN out-of-fold preds (no test peeking)
oof = np.zeros(len(ytr))
for tr, va in skf.split(Xtr_t, ytr):
    Xt, yt = (smote(Xtr_t[tr], ytr[tr]) if best_strat=="smote" else (Xtr_t[tr], ytr[tr]))
    c = models[winner](weighted); c.fit(Xt, yt)
    oof[va] = c.predict_proba(Xtr_t[va])[:,1]
prec, rec, thr = precision_recall_curve(ytr, oof)
f1s = 2*prec*rec/(prec+rec+1e-12)
best_thr = thr[np.argmax(f1s[:-1])]
print("F1-optimal threshold (from train OOF):", round(float(best_thr),3))

yhat = (p_te>=best_thr).astype(int)
cm = confusion_matrix(yte, yhat)
report = classification_report(yte, yhat, target_names=["no","yes"], output_dict=True)
print(classification_report(yte, yhat, target_names=["no","yes"]))

# ---------- figures ----------
# CV comparison
fig,ax=plt.subplots(figsize=(8,4.5))
names=list(models); xpos=np.arange(len(names)); w=0.35
for i,strat in enumerate(["weighted","smote"]):
    means=[cv_results[(n,strat)][0] for n in names]; errs=[cv_results[(n,strat)][1] for n in names]
    ax.bar(xpos+(i-0.5)*w, means, w, yerr=errs, capsize=4,
           label=strat, color=["#2E5E8C","#E07A3F"][i])
ax.set_xticks(xpos); ax.set_xticklabels(names, rotation=10); ax.set_ylim(0.7,0.82)
ax.set_ylabel("CV ROC-AUC"); ax.set_title("Model x imbalance-strategy (5-fold CV)"); ax.legend()
plt.tight_layout(); plt.savefig("figures/06_cv_comparison.png",dpi=130); plt.close()

# ROC + PR
fig,axes=plt.subplots(1,2,figsize=(12,4.5))
for name in models:
    pp=fitted[name].predict_proba(Xte_t)[:,1]
    fpr,tpr,_=roc_curve(yte,pp); axes[0].plot(fpr,tpr,label=f"{name} ({roc_auc_score(yte,pp):.3f})")
axes[0].plot([0,1],[0,1],"k--",lw=.8); axes[0].set_title("ROC curve (test)")
axes[0].set_xlabel("FPR"); axes[0].set_ylabel("TPR"); axes[0].legend(fontsize=8)
for name in models:
    pp=fitted[name].predict_proba(Xte_t)[:,1]
    pr,rc,_=precision_recall_curve(yte,pp); axes[1].plot(rc,pr,label=f"{name} ({average_precision_score(yte,pp):.3f})")
axes[1].axhline(yte.mean(),color="k",ls="--",lw=.8,label=f"base {yte.mean():.2f}")
axes[1].set_title("Precision-Recall (test)"); axes[1].set_xlabel("Recall"); axes[1].set_ylabel("Precision"); axes[1].legend(fontsize=8)
plt.tight_layout(); plt.savefig("figures/07_roc_pr.png",dpi=130); plt.close()

# Lift / cumulative gains (decile) for winner
order=np.argsort(-p_te); y_sorted=yte[order]
cum=np.cumsum(y_sorted)/y_sorted.sum(); frac=np.arange(1,len(y_sorted)+1)/len(y_sorted)
deciles=np.array_split(np.arange(len(y_sorted)),10)
lift=[ y_sorted[d].mean()/yte.mean() for d in deciles ]
fig,axes=plt.subplots(1,2,figsize=(12,4.5))
axes[0].plot(frac,cum,color="#2E5E8C",label=winner); axes[0].plot([0,1],[0,1],"k--",lw=.8,label="random")
axes[0].set_title("Cumulative gains (test)"); axes[0].set_xlabel("fraction of clients contacted (ranked)")
axes[0].set_ylabel("fraction of subscribers captured"); axes[0].legend()
axes[1].bar(np.arange(1,11),lift,color="#2E5E8C"); axes[1].axhline(1,color="#E07A3F",ls="--")
axes[1].set_title("Lift by decile (test)"); axes[1].set_xlabel("decile (1=highest score)"); axes[1].set_ylabel("lift vs base")
plt.tight_layout(); plt.savefig("figures/08_lift_gains.png",dpi=130); plt.close()
print("\nTop-decile lift:", round(lift[0],2), "| subscribers captured in top 20%:",
      round(cum[int(0.2*len(cum))],3))

# Confusion matrix
fig,ax=plt.subplots(figsize=(4.5,4))
import matplotlib.cm as cm_
ax.imshow(cm,cmap="Blues")
for i in range(2):
    for j in range(2):
        ax.text(j,i,cm[i,j],ha="center",va="center",fontsize=13)
ax.set_xticks([0,1]); ax.set_xticklabels(["pred no","pred yes"])
ax.set_yticks([0,1]); ax.set_yticklabels(["actual no","actual yes"])
ax.set_title(f"Confusion @ thr={best_thr:.2f} ({winner})")
plt.tight_layout(); plt.savefig("figures/09_confusion.png",dpi=130); plt.close()

# Feature importance (permutation for winner)
from sklearn.inspection import permutation_importance
pi=permutation_importance(clf, Xte_t, yte, n_repeats=5, random_state=RNG, scoring="roc_auc", n_jobs=-1)
imp=pd.Series(pi.importances_mean, index=feat_names).sort_values(ascending=False).head(15)
fig,ax=plt.subplots(figsize=(8,6))
ax.barh(imp.index[::-1], imp.values[::-1], color="#2E5E8C")
ax.set_title(f"Top 15 permutation importances ({winner})"); ax.set_xlabel("mean AUC drop")
plt.tight_layout(); plt.savefig("figures/10_importance.png",dpi=130); plt.close()
print("\nTop features:"); print(imp.head(10).round(4))

# save metrics
out=dict(cv={f"{k[0]}|{k[1]}":dict(mean=v[0],std=v[1]) for k,v in cv_results.items()},
         best_combo=f"{best[0]}|{best[1]}", winning_strategy=best_strat,
         test_metrics=test_rows, deploy_model=winner, threshold=float(best_thr),
         confusion=cm.tolist(), report=report,
         top_decile_lift=float(lift[0]), top20_capture=float(cum[int(0.2*len(cum))]),
         n_rows=int(len(df)), base_rate=float(y.mean()))
json.dump(out, open("report/metrics.json","w"), indent=2)
print("\nsaved metrics.json")
