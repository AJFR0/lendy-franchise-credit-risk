# Databricks notebook source
# MAGIC %pip install "psycopg[binary]>=3.1" "databricks-sdk>=0.81.0" --quiet
# MAGIC dbutils.library.restartPython()

# COMMAND ----------
# Operational serving: upsert pending (approved, not yet disbursed) loans with their score and reasons into the
# Lakebase underwriting queue. Machine-owned columns are refreshed; human-owned columns (decision, assignee,
# notes) are never overwritten. Every new or re-banded loan gets a history row.
import json

import psycopg
from databricks.sdk import WorkspaceClient

dbutils.widgets.text("catalog", "lendy_catalog")
dbutils.widgets.text("schema", "main")
dbutils.widgets.text("lakebase_endpoint", "projects/lendy-underwriting/branches/production/endpoints/primary")
FQ = f"{dbutils.widgets.get('catalog')}.{dbutils.widgets.get('schema')}"
ENDPOINT = dbutils.widgets.get("lakebase_endpoint")

w = WorkspaceClient()
host = w.postgres.get_endpoint(name=ENDPOINT).status.hosts.host
user = w.current_user.me().user_name


def connect():
    # short-lived OAuth credential per connection; nothing is stored
    cred = w.postgres.generate_database_credential(endpoint=ENDPOINT)
    return psycopg.connect(host=host, dbname="databricks_postgres", user=user, password=cred.token, sslmode="require")


DDL = """
CREATE SCHEMA IF NOT EXISTS underwriting;
CREATE TABLE IF NOT EXISTS underwriting.queue (
  loan_id text PRIMARY KEY,
  -- machine-owned: refreshed from gold_loan_scores on every run
  brand_name text, region text, project_state text, approval_date date, gross_approval numeric,
  default_probability numeric, risk_band text, reason_1 text, reason_2 text, reason_3 text,
  fdd_risk_tier text, fdd_risk_reasons text, model_version text, refreshed_at timestamptz,
  -- human-owned: written only by credit officers through the app
  decision text NOT NULL DEFAULT 'PENDING_REVIEW'
    CHECK (decision IN ('PENDING_REVIEW','APPROVED_TO_FUND','DECLINED','RESTRUCTURE')),
  assigned_to text, notes text, decided_by text, decided_at timestamptz
);
CREATE TABLE IF NOT EXISTS underwriting.queue_history (
  id bigserial PRIMARY KEY, loan_id text NOT NULL, event text NOT NULL, detail text,
  changed_by text NOT NULL, changed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS queue_band_idx ON underwriting.queue (risk_band, default_probability DESC);
CREATE INDEX IF NOT EXISTS history_loan_idx ON underwriting.queue_history (loan_id, changed_at);
"""

UPSERT = """
WITH prev AS (SELECT risk_band FROM underwriting.queue WHERE loan_id = %(loan_id)s),
up AS (
  INSERT INTO underwriting.queue AS q (loan_id, brand_name, region, project_state, approval_date, gross_approval,
      default_probability, risk_band, reason_1, reason_2, reason_3, fdd_risk_tier, fdd_risk_reasons, model_version, refreshed_at)
  VALUES (%(loan_id)s, %(brand_name)s, %(region)s, %(project_state)s, %(approval_date)s, %(gross_approval)s,
      %(default_probability)s, %(risk_band)s, %(reason_1)s, %(reason_2)s, %(reason_3)s, %(fdd_risk_tier)s,
      %(fdd_risk_reasons)s, %(model_version)s, now())
  ON CONFLICT (loan_id) DO UPDATE SET
      brand_name = EXCLUDED.brand_name, region = EXCLUDED.region, project_state = EXCLUDED.project_state,
      approval_date = EXCLUDED.approval_date, gross_approval = EXCLUDED.gross_approval,
      default_probability = EXCLUDED.default_probability, risk_band = EXCLUDED.risk_band,
      reason_1 = EXCLUDED.reason_1, reason_2 = EXCLUDED.reason_2, reason_3 = EXCLUDED.reason_3,
      fdd_risk_tier = EXCLUDED.fdd_risk_tier, fdd_risk_reasons = EXCLUDED.fdd_risk_reasons,
      model_version = EXCLUDED.model_version, refreshed_at = now()
  RETURNING loan_id, risk_band, (xmax = 0) AS inserted
)
INSERT INTO underwriting.queue_history (loan_id, event, detail, changed_by)
SELECT up.loan_id,
       CASE WHEN up.inserted THEN 'QUEUED' ELSE 'RE_BANDED' END,
       CASE WHEN up.inserted THEN 'risk band ' || up.risk_band
            ELSE 'risk band ' || (SELECT risk_band FROM prev) || ' -> ' || up.risk_band END,
       'pipeline'
FROM up WHERE up.inserted OR up.risk_band IS DISTINCT FROM (SELECT risk_band FROM prev);
"""

# COMMAND ----------
rows = [r.asDict() for r in spark.sql(f"""
  SELECT loan_id, brand_name, region, project_state, approval_date, gross_approval, default_probability, risk_band,
         reason_1, reason_2, reason_3, fdd_risk_tier, fdd_risk_reasons, model_version
  FROM {FQ}.gold_loan_scores WHERE loan_status = 'COMMIT'""").collect()]

with connect() as conn:
    with conn.cursor() as cur:
        cur.execute(DDL)
        before = cur.execute("SELECT count(*) FROM underwriting.queue").fetchone()[0]
        cur.executemany(UPSERT, rows)
        after = cur.execute("SELECT count(*) FROM underwriting.queue").fetchone()[0]
        bands = dict(cur.execute("SELECT risk_band, count(*) FROM underwriting.queue GROUP BY 1").fetchall())
        decisions = dict(cur.execute("SELECT decision, count(*) FROM underwriting.queue GROUP BY 1").fetchall())
        history = cur.execute("SELECT count(*) FROM underwriting.queue_history").fetchone()[0]
    conn.commit()

# COMMAND ----------
# Close the loop: bring officers' decisions back to Unity Catalog so they can be analysed and asked about in Genie.
# The officer's identity stays in Lakebase; the Delta copy carries the decision, not who made it.
from pyspark.sql import types as T

with connect() as conn:
    with conn.cursor() as cur:
        decided = cur.execute("""
            SELECT loan_id, brand_name, region, project_state, gross_approval::float8, default_probability::float8, risk_band,
                   fdd_risk_tier, decision, notes, decided_at
            FROM underwriting.queue""").fetchall()
schema = T.StructType([
    T.StructField("loan_id", T.StringType()), T.StructField("brand_name", T.StringType()), T.StructField("region", T.StringType()),
    T.StructField("project_state", T.StringType()), T.StructField("gross_approval", T.DoubleType()),
    T.StructField("default_probability", T.DoubleType()), T.StructField("risk_band", T.StringType()),
    T.StructField("fdd_risk_tier", T.StringType()), T.StructField("decision", T.StringType()),
    T.StructField("notes", T.StringType()), T.StructField("decided_at", T.TimestampType())])
ddf = spark.createDataFrame([tuple(r) for r in decided], schema)
target = f"{FQ}.gold_underwriting_decisions"
if spark.catalog.tableExists(target):
    ddf.select(*spark.table(target).columns).write.mode("overwrite").insertInto(target)
else:
    ddf.write.saveAsTable(target)
    spark.sql(f"COMMENT ON TABLE {target} IS 'Underwriting queue with credit officers decisions, copied back from Lakebase after each sync. One row per pending loan. decision: PENDING_REVIEW, APPROVED_TO_FUND, DECLINED or RESTRUCTURE.'")
spark.sql(f"ALTER TABLE {target} SET ROW FILTER {FQ}.f_region_filter ON (region)")
decisions_back = spark.table(target).count()

summary = {"source_rows": len(rows), "queue_rows_before": before, "queue_rows_after": after,
           "by_risk_band": bands, "by_decision": decisions, "history_rows": history,
           "decisions_copied_back_to_delta": decisions_back}
print(json.dumps(summary, indent=2))
dbutils.notebook.exit(json.dumps(summary))
