# Databricks notebook source
# MAGIC %pip install lightgbm --quiet
# MAGIC dbutils.library.restartPython()

# COMMAND ----------
# Train the franchise default model on what was known at approval, compare with the baseline fixed in
# EVAL_PROTOCOL.md, register it in Unity Catalog, score every loan and store the top reasons per loan.
import json
from datetime import datetime, timezone

import lightgbm as lgb
import mlflow
import numpy as np
import pandas as pd
from mlflow.models import infer_signature
from sklearn.metrics import roc_auc_score

dbutils.widgets.text("catalog", "lendy_catalog")
dbutils.widgets.text("schema", "main")
CAT, SCH = dbutils.widgets.get("catalog"), dbutils.widgets.get("schema")
FQ = f"{CAT}.{SCH}"
MODEL_NAME = f"{FQ}.franchise_default_model"
TRAIN_FY, TEST_FY = (2010, 2016), (2017, 2019)
SMOOTH_K = 10  # pseudo-observations pulling a brand's prior rate toward the portfolio rate

# COMMAND ----------
raw = spark.table(f"{FQ}.gold_loan_features").toPandas()
for c in ["gross_approval", "guaranteed_share", "interest_rate", "gross_chargeoff_amount", "prior_brand_chargeoff_rate"]:
    raw[c] = pd.to_numeric(raw[c], errors="coerce").astype(float)
for c in ["term_months", "jobs_supported", "prior_brand_loans", "prior_brand_chargeoffs", "prior_brand_paid_off", "approval_fy"]:
    raw[c] = pd.to_numeric(raw[c], errors="coerce")
raw["charged_off"] = pd.to_numeric(raw["charged_off"], errors="coerce")

resolved = raw[raw["charged_off"].notna()]
train = resolved[resolved["approval_fy"].between(*TRAIN_FY)].copy()
test = resolved[resolved["approval_fy"].between(*TEST_FY)].copy()
portfolio_rate = float(train["charged_off"].mean())  # from training data only

CATS = ["rate_type", "processing_method", "naics_sector", "business_type", "business_age", "region", "collateral_ind"]
# term_months is deliberately NOT a feature: the public file carries the revised term (see EVAL_PROTOCOL note).
NUMS = ["log_amount", "guaranteed_share", "interest_rate", "jobs_supported",
        "prior_brand_loans", "prior_brand_rate_smoothed"]
FEATURES = NUMS + CATS
LABELS = {
    "log_amount": "Loan amount", "guaranteed_share": "Guaranteed share",
    "interest_rate": "Interest rate", "jobs_supported": "Jobs supported", "prior_brand_loans": "Brand lending history depth",
    "prior_brand_rate_smoothed": "Brand's prior charge-off rate", "rate_type": "Rate type",
    "processing_method": "Processing method", "naics_sector": "Industry sector", "business_type": "Business type",
    "business_age": "Business age", "region": "Region", "collateral_ind": "Collateral",
}
cat_levels = {c: sorted(train[c].fillna("Unknown").astype(str).unique()) for c in CATS}


def featurize(df):
    out = pd.DataFrame(index=df.index)
    out["log_amount"] = np.log1p(df["gross_approval"])
    for c in ["guaranteed_share", "interest_rate", "jobs_supported", "prior_brand_loans"]:
        out[c] = df[c].astype(float)
    resolved_prior = df["prior_brand_chargeoffs"].fillna(0) + df["prior_brand_paid_off"].fillna(0)
    out["prior_brand_rate_smoothed"] = (df["prior_brand_chargeoffs"].fillna(0) + SMOOTH_K * portfolio_rate) / (resolved_prior + SMOOTH_K)
    for c in CATS:
        out[c] = pd.Categorical(df[c].fillna("Unknown").astype(str), categories=cat_levels[c])
    return out[FEATURES]


Xtr, ytr, Xte, yte = featurize(train), train["charged_off"].astype(int), featurize(test), test["charged_off"].astype(int)

# COMMAND ----------
def ks(y, s):
    o = np.argsort(-s); y = np.asarray(y)[o]
    return float(np.max(np.abs(np.cumsum(y) / y.sum() - np.cumsum(1 - y) / (1 - y).sum())))


def top_decile(df, s):
    cut = np.quantile(s, 0.9); top = s >= cut
    return {
        "top_decile_share_of_chargeoff_dollars": float(df.loc[top, "gross_chargeoff_amount"].sum() / df["gross_chargeoff_amount"].sum()),
        "top_decile_share_of_chargeoff_loans": float(df.loc[top, "charged_off"].sum() / df["charged_off"].sum()),
        "top_decile_chargeoff_rate": float(df.loc[top, "charged_off"].mean()),
    }


def evaluate(df, y, s):
    return {"auc": float(roc_auc_score(y, s)), "ks": ks(y, s), **top_decile(df, s)}


mlflow.set_registry_uri("databricks-uc")
mlflow.set_experiment(f"/Users/{spark.sql('select current_user()').first()[0]}/lendy_franchise_default")
params = dict(n_estimators=300, learning_rate=0.03, num_leaves=15, min_child_samples=100, subsample=0.8,
              subsample_freq=1, colsample_bytree=0.8, reg_lambda=5.0, random_state=42, verbose=-1)
with mlflow.start_run(run_name="lgbm_point_in_time_v2_no_term") as run:
    model = lgb.LGBMClassifier(**params).fit(Xtr, ytr)
    p_te = model.predict_proba(Xte)[:, 1]
    m_model = evaluate(test, yte, p_te)
    m_base = evaluate(test, yte, Xte["prior_brand_rate_smoothed"].values)
    mlflow.log_params({**params, "train_fy": str(TRAIN_FY), "test_fy": str(TEST_FY), "smooth_k": SMOOTH_K})
    mlflow.log_metrics({f"test_{k}": v for k, v in m_model.items()})
    mlflow.log_metrics({f"baseline_{k}": v for k, v in m_base.items()})
    info = mlflow.lightgbm.log_model(model, name="model", signature=infer_signature(Xtr, model.predict_proba(Xtr)[:, 1]),
                                     registered_model_name=MODEL_NAME)
model_version = str(info.registered_model_version)

# COMMAND ----------
# Score every loan (including pending, undisbursed ones) and keep the three largest risk-increasing contributions.
Xall = featurize(raw)
pd_all = model.predict_proba(Xall)[:, 1]
contrib = model.booster_.predict(Xall, pred_contrib=True)[:, :-1]
p_tr = model.predict_proba(Xtr)[:, 1]
hi_cut, med_cut = float(np.quantile(p_tr, 0.9)), float(np.quantile(p_tr, 0.7))


def describe(feature, row):
    v = row[feature]
    if feature == "log_amount":
        return f"Loan amount ${np.expm1(v):,.0f}"
    if feature == "prior_brand_rate_smoothed":
        return f"Brand's prior charge-off rate {v:.1%} (portfolio {portfolio_rate:.1%})"
    if feature == "guaranteed_share":
        return f"Guaranteed share {v:.0%}"
    if feature == "interest_rate":
        return f"Interest rate {v:.2f}%"
    if feature == "prior_brand_loans":
        return f"Brand lending history: {v:.0f} earlier loans"
    return f"{LABELS[feature]}: {v}"


reasons = []
for i in range(len(Xall)):
    order = np.argsort(-contrib[i])[:3]
    row = Xall.iloc[i]
    reasons.append([describe(FEATURES[j], row) if contrib[i][j] > 0 else None for j in order])

scores = raw[["loan_id", "brand_name", "approval_date", "approval_fy", "region", "project_state", "borrower_city",
              "borrower_zip", "lender_name", "gross_approval", "term_months", "interest_rate", "naics_sector",
              "naics_description", "business_age", "prior_brand_loans", "prior_brand_chargeoff_rate",
              "loan_status", "charged_off", "gross_chargeoff_amount"]].copy()
scores["default_probability"] = np.round(pd_all, 4)
scores["risk_band"] = np.where(pd_all >= hi_cut, "High", np.where(pd_all >= med_cut, "Medium", "Low"))
scores["reason_1"], scores["reason_2"], scores["reason_3"] = [r[0] for r in reasons], [r[1] for r in reasons], [r[2] for r in reasons]
scores["data_split"] = np.where(raw["charged_off"].isna(), "unresolved",
                         np.where(raw["approval_fy"].between(*TRAIN_FY), "train",
                         np.where(raw["approval_fy"].between(*TEST_FY), "test", "resolved_not_used")))
scores["model_version"] = model_version
scores["scored_at"] = datetime.now(timezone.utc).replace(tzinfo=None)
scores.attrs = {}

sdf = spark.createDataFrame(scores)
tier = spark.table(f"{FQ}.gold_franchise_risk_profile").select("brand_name", "fdd_risk_tier", "fdd_risk_reasons")
out = sdf.join(tier, "brand_name", "left")
target = f"{FQ}.gold_loan_scores"
if spark.catalog.tableExists(target):
    out.select(*spark.table(target).columns).write.mode("overwrite").insertInto(target)
else:
    out.write.saveAsTable(target)

metrics_rows = [(k, float(m_model[k]), float(m_base[k])) for k in m_model]
mdf = spark.createDataFrame(metrics_rows, "metric string, model double, baseline double") \
    .selectExpr("*", f"'{model_version}' as model_version", f"{len(train)} as train_loans", f"{len(test)} as test_loans",
                f"{float(yte.mean())} as test_chargeoff_rate", "current_timestamp() as evaluated_at")
mdf.write.mode("overwrite").option("overwriteSchema", "true").saveAsTable(f"{FQ}.gold_model_metrics")

# COMMAND ----------
summary = {
    "model": MODEL_NAME, "model_version": model_version, "mlflow_run_id": run.info.run_id,
    "train_loans": int(len(train)), "test_loans": int(len(test)), "test_chargeoff_rate": round(float(yte.mean()), 4),
    "model_test": {k: round(v, 4) for k, v in m_model.items()},
    "baseline_test": {k: round(v, 4) for k, v in m_base.items()},
    "band_cutoffs": {"high": round(hi_cut, 4), "medium": round(med_cut, 4)},
    "loans_scored": int(len(scores)), "bands": scores["risk_band"].value_counts().to_dict(),
    "pending_loans_scored": int((raw["loan_status"] == "COMMIT").sum()),
}
print(json.dumps(summary, indent=2))
dbutils.notebook.exit(json.dumps(summary))
