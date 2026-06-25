import pandas as pd, numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns
sns.set_theme(style="whitegrid")
PAL = ["#2E5E8C", "#E07A3F"]  # no, yes

df = pd.read_csv("data/bank-additional-full.csv", sep=";")
df = df.drop_duplicates().reset_index(drop=True)
df["target"] = (df["y"] == "yes").astype(int)
N = len(df)
base = df["target"].mean()
print(f"rows after dedup: {N}, base subscribe rate: {base:.4f}")

def conv_by(col, top=None):
    g = df.groupby(col)["target"].agg(["mean","count"]).sort_values("mean", ascending=False)
    if top: g = g.head(top)
    return g

# --- Fig 1: target imbalance
fig, ax = plt.subplots(figsize=(5,4))
vc = df["y"].value_counts()
ax.bar(["no","yes"], [vc["no"], vc["yes"]], color=PAL)
for i,v in enumerate([vc["no"], vc["yes"]]):
    ax.text(i, v+300, f"{v}\n({v/N:.1%})", ha="center", fontsize=10)
ax.set_title("Target imbalance: term-deposit subscription")
ax.set_ylabel("clients")
plt.tight_layout(); plt.savefig("figures/01_target_imbalance.png", dpi=130); plt.close()

# --- Fig 2: duration leakage demo
fig, axes = plt.subplots(1,2, figsize=(11,4))
sns.boxplot(data=df, x="y", y="duration", palette=PAL, ax=axes[0])
axes[0].set_title("Call duration by outcome (LEAKAGE)")
axes[0].set_ylabel("duration (s)")
# 0-duration outcome
zero = df[df["duration"]==0]["y"].value_counts()
axes[1].text(0.05,0.6,f"Calls with duration = 0s: {df['duration'].eq(0).sum()}\nof those, subscribed: {zero.get('yes',0)}",
             fontsize=11, transform=axes[1].transAxes)
corr_dur = df["duration"].corr(df["target"])
axes[1].text(0.05,0.35,f"corr(duration, subscribe) = {corr_dur:.3f}",fontsize=11, transform=axes[1].transAxes)
axes[1].text(0.05,0.1,"duration only known AFTER the call →\nleaks the outcome → dropped",fontsize=11,
             transform=axes[1].transAxes, color="#B23A3A")
axes[1].axis("off")
plt.tight_layout(); plt.savefig("figures/02_duration_leakage.png", dpi=130); plt.close()
print("corr(duration,target):", round(corr_dur,3), "| zero-dur subscribed:", zero.get('yes',0))

# --- Fig 3: conversion by key categoricals
fig, axes = plt.subplots(2,2, figsize=(13,9))
for ax,(col,t) in zip(axes.ravel(),
        [("job","Job"),("education","Education"),("contact","Contact type"),("poutcome","Previous outcome")]):
    g = conv_by(col)
    ax.barh(g.index, g["mean"], color="#2E5E8C")
    ax.axvline(base, color="#E07A3F", ls="--", label=f"base {base:.1%}")
    ax.set_title(f"Subscribe rate by {t}")
    ax.set_xlabel("subscribe rate"); ax.legend(loc="lower right", fontsize=8)
    ax.invert_yaxis()
plt.tight_layout(); plt.savefig("figures/03_conversion_categorical.png", dpi=130); plt.close()

# --- Fig 4: month seasonality
fig, ax = plt.subplots(figsize=(9,4))
order=["mar","apr","may","jun","jul","aug","sep","oct","nov","dec"]
g = df.groupby("month")["target"].agg(["mean","count"]).reindex([m for m in order if m in df.month.unique()])
ax2=ax.twinx()
ax.bar(g.index, g["count"], color="#cfd8e3", label="volume")
ax2.plot(g.index, g["mean"], color="#E07A3F", marker="o", label="subscribe rate")
ax2.axhline(base, color="#888", ls="--")
ax.set_ylabel("call volume"); ax2.set_ylabel("subscribe rate")
ax.set_title("Seasonality: call volume vs subscribe rate by month")
plt.tight_layout(); plt.savefig("figures/04_month_seasonality.png", dpi=130); plt.close()

# --- Fig 5: numeric correlation heatmap (socio-economic block)
num = ["age","campaign","pdays","previous","emp.var.rate","cons.price.idx","cons.conf.idx","euribor3m","nr.employed","target"]
fig, ax = plt.subplots(figsize=(9,7))
sns.heatmap(df[num].corr(), annot=True, fmt=".2f", cmap="RdBu_r", center=0, ax=ax, cbar_kws={"shrink":.8})
ax.set_title("Correlation: numeric & socio-economic features vs target")
plt.tight_layout(); plt.savefig("figures/05_correlation_heatmap.png", dpi=130); plt.close()

# key numeric insights
print("\n--- conversion by poutcome ---"); print(conv_by("poutcome").round(3))
print("\n--- conversion by contact ---"); print(conv_by("contact").round(3))
print("\n--- top job conversions ---"); print(conv_by("job").round(3))
print("\n--- euribor3m corr with target:", round(df["euribor3m"].corr(df["target"]),3))
print("--- nr.employed corr:", round(df["nr.employed"].corr(df["target"]),3))
print("--- emp.var.rate corr:", round(df["emp.var.rate"].corr(df["target"]),3))
# pdays/previous
print("\nnever previously contacted (pdays=999): {:.1%}".format(df['pdays'].eq(999).mean()))
print("subscribe rate | previously contacted:",
      round(df.loc[df.pdays!=999,"target"].mean(),3),
      "| never:", round(df.loc[df.pdays==999,"target"].mean(),3))
