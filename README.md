# Predicting Term-Deposit Subscriptions — Bank Telemarketing

Individual data-mining project. A full pipeline that ranks bank clients by their
likelihood of subscribing to a term deposit, so an outbound call campaign can be
prioritised. Built only on information available **before** a call is placed.

> **Report:** see `report/Bank_Marketing_Report.docx` (export to PDF for submission).

## Objective
Most contacted clients (≈89%) decline, so calling capacity is wasted. The goal is a
classifier that scores each client pre-call, turning the call list into a ranked
priority queue that lifts conversions per call.

## Dataset
- **Bank Marketing**, UCI Machine Learning Repository (#222).
- URL: https://archive.ics.uci.edu/dataset/222/bank+marketing
- 41,188 records · 20 inputs · binary target `y` (subscribed yes/no).
- Licence: CC BY 4.0.
- **Citation:** Moro, S., Rita, P., & Cortez, P. (2014). *Bank Marketing* [Dataset].
  UCI Machine Learning Repository. https://doi.org/10.24432/C5K306

The file `data/bank-additional-full.csv` (semicolon-separated) is included for
convenience; `data/bank-additional-names.txt` is the official data dictionary.

## Pipeline
1. **Preprocess** — drop 12 duplicates; **drop `duration`** (post-call leakage);
   convert `pdays==999` to a `prev_contacted` flag; keep `unknown` as a category;
   one-hot + standardise inside a leak-free `ColumnTransformer`; stratified 80/20 split.
2. **EDA** — target imbalance, the duration-leakage demonstration, conversion by
   category, macro-economic correlations.
3. **Model** — Logistic Regression, Random Forest, Gradient Boosting, each compared
   under **class-weighting vs SMOTE** (SMOTE implemented from scratch, applied per CV
   fold to avoid leakage); selection by 5-fold stratified ROC-AUC.
4. **Evaluate** — test-set ROC-AUC / PR-AUC / F1, an operating threshold tuned on
   training out-of-fold predictions, confusion matrix, and cumulative-gains / lift.

## Headline results (held-out test set)
| Metric | Value |
|---|---|
| Best model | Gradient Boosting (class-weighted) |
| ROC-AUC | 0.814 |
| Top-decile lift | 4.6× |
| Subscribers captured in top 20% of ranked list | 66% |
| Recall / Precision / F1 (yes-class @ thr 0.65) | 0.60 / 0.47 / 0.53 |

Class-weighting matched or beat SMOTE for every model. The strongest features
(macro indicators, cellular contact, prior-contact flag) independently confirm the EDA.

## Reproduce
```bash
bash run.sh
# or:
pip install -r requirements.txt
python src/eda.py
python src/model.py
```

## Structure
```
data/      raw CSV + data dictionary
src/       eda.py, model.py
figures/   generated charts (01–10)
report/    Word report + metrics.json
```
