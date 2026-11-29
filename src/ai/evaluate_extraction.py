# Databricks notebook source
# MAGIC %pip install -U "mlflow[databricks]>=3.4" --quiet
# MAGIC dbutils.library.restartPython()

# COMMAND ----------
# Judge the FDD extraction with MLflow GenAI evaluation. The judge is a different model family from both readers
# (ai_extract and the Claude second reader). Judges are not tuned to pass: every failure is written out with its reason.
import json
import os

os.environ["MLFLOW_GENAI_EVAL_MAX_WORKERS"] = "4"  # too many parallel judge calls time out

import mlflow
from mlflow.genai.scorers import Guidelines

dbutils.widgets.text("catalog", "lendy_catalog")
dbutils.widgets.text("schema", "main")
dbutils.widgets.text("judge_endpoint", "databricks-gpt-5-4")
dbutils.widgets.text("pipeline_design", "v2: two independent readers on Item 20")
FQ = f"{dbutils.widgets.get('catalog')}.{dbutils.widgets.get('schema')}"
JUDGE = dbutils.widgets.get("judge_endpoint")
FIELDS = ["item20_year", "outlets_start", "outlets_opened", "terminations", "non_renewals", "reacquired", "ceased_other", "outlets_end"]

rows = spark.sql(f"""
  SELECT r.file_name, r.brand_name, r.source_format, r.review_status, r.used_recheck, r.item20_evidence,
         {", ".join("r." + f for f in FIELDS)}, left(i.item20, 45000) AS item20_text
  FROM {FQ}.silver_franchise_registry r JOIN {FQ}.silver_fdd_items i USING (file_name)
  WHERE r.review_status <> 'HELD_BACK' AND i.item20 IS NOT NULL
  ORDER BY r.file_name""").collect()

data = [{
    "inputs": {"task": ("From this FDD Item 20, report the systemwide TOTAL row for FRANCHISED outlets for the most recent year as seven counts: "
                        "outlets_start, outlets_opened, terminations, non_renewals, reacquired, ceased_other, outlets_end, plus the year. "
                        "The 'evidence' field is a verbatim quote of the source row; it is a quote, not a count."),
               "item20_text": r["item20_text"]},
    "outputs": {"response": json.dumps({**{f: r[f] for f in FIELDS}, "evidence": r["item20_evidence"]})},
} for r in rows]

REDLINE = (" Some filings are marked (redline) versions where an old value is immediately followed by its replacement "
           "(for example 172193 meaning 172 replaced by 193); the replacement is the correct value.")
scorers = [
    Guidelines(name="counts_match_source", model=f"databricks:/{JUDGE}", guidelines=(
        "Each non-null outlet count in the response (outlets_start, outlets_opened, terminations, non_renewals, reacquired, "
        "ceased_other, outlets_end) must equal the corresponding value in the Item 20 text of the request for the stated year." + REDLINE)),
    Guidelines(name="right_row_used", model=f"databricks:/{JUDGE}", guidelines=(
        "The counts in the response must come from the systemwide TOTAL for FRANCHISED outlets for the most recent year shown "
        "in the request: not company-owned outlets, not a single state, and not an earlier year." + REDLINE)),
    Guidelines(name="nothing_invented", model=f"databricks:/{JUDGE}", guidelines=(
        "Every number in the response must be present in the request text. A null is acceptable when the request does not "
        "state the value. The response must not contain estimates or values computed by the responder." + REDLINE)),
]

mlflow.set_experiment(f"/Users/{spark.sql('select current_user()').first()[0]}/lendy_fdd_extraction_eval")
with mlflow.start_run(run_name="fdd_extraction_judges") as run:
    results = mlflow.genai.evaluate(data=data, scorers=scorers)

# COMMAND ----------
# Per-filing verdicts and reasons from the evaluation traces.
def get(obj, key, default=None):
    return obj.get(key, default) if isinstance(obj, dict) else getattr(obj, key, default)


traces = mlflow.search_traces(run_id=results.run_id, max_results=500)
by_text = {r["item20_text"]: r for r in rows}
out = []
for _, t in traces.iterrows():
    req = t.get("request")
    req = json.loads(req) if isinstance(req, str) else req
    src = by_text.get((req or {}).get("item20_text"))
    if src is None:
        continue
    for a in t.get("assessments") or []:
        fb = get(a, "feedback") or {}
        name = get(a, "assessment_name") or get(a, "name")
        value = get(fb, "value", get(a, "value"))
        if name is None or value is None:
            continue
        out.append((src["file_name"], src["brand_name"], src["source_format"], src["review_status"], bool(src["used_recheck"]),
                    name, str(value).lower() in ("yes", "true", "pass"), str(get(a, "rationale") or "")[:1500]))

df = spark.createDataFrame(out, "file_name string, brand_name string, source_format string, review_status string, used_recheck boolean, judge string, passed boolean, rationale string") \
    .selectExpr("*", f"'{JUDGE}' AS judge_model", f"'{results.run_id}' AS mlflow_run_id", "current_timestamp() AS evaluated_at")
df.write.mode("overwrite").option("overwriteSchema", "true").saveAsTable(f"{FQ}.gold_extraction_eval")

# keep one row per run and judge, so a change in the pipeline can be compared with the run before it
spark.sql(f"""
  INSERT INTO {FQ}.gold_extraction_eval_history
  SELECT mlflow_run_id, max(evaluated_at), '{dbutils.widgets.get("pipeline_design")}', judge, count(*), count_if(passed), max(judge_model)
  FROM {FQ}.gold_extraction_eval GROUP BY mlflow_run_id, judge""")

# COMMAND ----------
agg = spark.sql(f"SELECT judge, count(*) AS filings, count_if(passed) AS passed FROM {FQ}.gold_extraction_eval GROUP BY judge ORDER BY judge").collect()
fails = spark.sql(f"SELECT brand_name, source_format, review_status, judge, left(rationale, 200) AS why FROM {FQ}.gold_extraction_eval WHERE NOT passed ORDER BY brand_name, judge").collect()
summary = {
    "judge_model": JUDGE, "mlflow_run_id": results.run_id, "filings_judged": len(rows), "verdicts_recorded": len(out),
    "by_judge": {a["judge"]: f"{a['passed']} of {a['filings']}" for a in agg},
    "failures": [f"{f['brand_name']} ({f['source_format']}, {f['review_status']}) - {f['judge']}: {f['why']}" for f in fails][:12],
}
print(json.dumps(summary, indent=2))
dbutils.notebook.exit(json.dumps(summary))
