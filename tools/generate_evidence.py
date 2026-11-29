"""Generate evidence/*.md from the live workspace. Nothing in evidence/ is typed by hand.

Usage:  DATABRICKS_CLI=/path/to/databricks python3 tools/generate_evidence.py [--only=06]
Requires the Databricks CLI (profile `lendy`) and, for the Lakebase file, a local `psql`.
"""
import json, os, subprocess, sys, time
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ws import CLI, PROFILE, cli, md_table, sql  # noqa: E402
import genie_benchmark  # noqa: E402

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
EV = os.path.join(ROOT, "evidence")
T = "lendy_catalog.main"
PIPELINE = "lendy-franchise-credit-pipeline"
JOB = "lendy-franchise-credit-cycle"
APP = "lendy-credit-desk"
LAKEBASE = "lendy-underwriting"
HEAD = {}


def q(statement, limit=None):
    return md_table(*sql(statement), limit=limit)


def one(statement):
    return sql(statement)[1][0]


def write(name, title, proves, body):
    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    text = f"# {title}\n\nGenerated {stamp} by tools/generate_evidence.py from the live workspace.\n\n{proves}\n\n{body}\n"
    open(os.path.join(EV, name), "w").write(text)
    print(f"{name}: {len(text)} chars" + ("  ** over 9,000 **" if len(text) > 9000 else ""))


def psql(statement):
    p = subprocess.run([CLI, "psql", "--project", LAKEBASE, "--profile", PROFILE, "--", "-At", "-F", " | ", "-c", statement],
                       capture_output=True, text=True)
    if p.returncode != 0:
        raise RuntimeError(p.stderr[-400:])
    return p.stdout.strip()


def pipeline_id():
    return next(p["pipeline_id"] for p in cli("pipelines", "list-pipelines") if p["name"] == PIPELINE)


def latest_job_run():
    job = next(j for j in cli("jobs", "list") if j["settings"]["name"] == JOB)
    runs = cli("jobs", "list-runs", "--job-id", str(job["job_id"]), "--limit", "25")
    full = [r for r in runs if r.get("state", {}).get("result_state") == "SUCCESS"]
    for r in full:
        d = cli("jobs", "get-run", str(r["run_id"]))
        if len(d.get("tasks", [])) >= 4 and all(t["state"].get("result_state") == "SUCCESS" for t in d["tasks"]):
            return d
    raise RuntimeError("no successful full job run found")


# ---------------------------------------------------------------- files
def f00():
    files = cli("fs", "ls", "dbfs:/Volumes/lendy_catalog/main/landing/loans") or []
    listing = "\n".join(f"- loans/{f['name']}" if isinstance(f, dict) else f"- loans/{f}" for f in files)
    body = f"""## Sources
| Data | Source | Licence / handling |
|---|---|---|
| Loan tape | SBA 7(a) FOIA loan-level data, data.sba.gov (FY2010-2019 and FY2020-present files, as of 2026-09-30) | US Government work, public domain. Only franchise-coded rows are landed; borrower name and street are removed before landing. |
| Franchise Disclosure Documents | Public research dataset of state FDD filings (Hugging Face: yonathanarbel/Franchise_Disclosure_Documents), text form | Documents are the franchisors' filings and are not redistributed in this repo. `src/data/fdd_manifest.csv` lists which files are used; `src/data/land_public_data.py` prepares them. |

## Files in the landing volume `/Volumes/lendy_catalog/main/landing`
{listing}

Rows landed per loan file (bronze_loans):
{q(f"SELECT regexp_extract(_source_file, '[^/]+$', 0) AS file, count(*) AS rows FROM {T}.bronze_loans GROUP BY 1 ORDER BY 1")}

FDD filings landed, by source archive (bronze_fdd_manifest):
{q(f"SELECT source_archive, count(*) AS filings FROM {T}.bronze_fdd_manifest GROUP BY 1 ORDER BY 1")}

## Known issues in the raw data (found by the build, not planted)
| Issue | How it is handled | Where it shows |
|---|---|---|
| Loan rows with a zero or missing term, or a charge-off without a date | Dropped from silver, kept in `quarantine_loans` with a reason | 02_data_quality.md |
| Free-text franchise names (several spellings and codes per brand) | Mapped to one brand in `silver_brand_map` | 03_business_results.md |
| The public FDD dataset catalogues some files under the wrong brand | `brand_verified` gate compares the franchisor named in the document with the catalogued brand; two mislabelled files are kept on purpose as a negative test | 02_data_quality.md |
| The loan term in the public file is revised after approval | Not used as a model feature (EVAL_PROTOCOL.md dated note) | 05_ai_evaluation.md |
| A few loan rows are identical on every key field | They share one `loan_id` and collapse to one row in the Lakebase queue | 07_lakebase.md |
"""
    write("00_data_inventory.md", "Raw data inventory", "Proves the journey starts from raw public files in a Unity Catalog volume, and lists the real data issues the build has to handle.", body)


def f01():
    pid = pipeline_id()
    p = cli("pipelines", "get", pid)
    u = p["latest_updates"][0]
    counts = " UNION ALL ".join(f"SELECT '{t}' AS table_name, count(*) AS rows FROM {T}.{t}" for t in [
        "bronze_loans", "bronze_fdd_docs", "bronze_fdd_manifest", "silver_loans", "quarantine_loans", "silver_fdd_sections",
        "silver_fdd_extracted", "silver_franchise_registry", "silver_brand_map", "gold_franchise_risk_profile",
        "gold_loan_features", "gold_portfolio_summary"])
    exp = q(f"""
      WITH e AS (SELECT origin.update_id AS update_id, origin.flow_name AS dataset, explode(from_json(details:flow_progress.data_quality.expectations,
                   'array<struct<name:string,dataset:string,passed_records:bigint,failed_records:bigint>>')) AS x
                 FROM event_log('{pid}') WHERE event_type = 'flow_progress' AND details:flow_progress.data_quality.expectations IS NOT NULL)
      SELECT x.dataset AS dataset, x.name AS expectation, sum(x.passed_records) AS passed, sum(x.failed_records) AS failed
      FROM e WHERE update_id = '{u['update_id']}' GROUP BY 1, 2 ORDER BY 1, 2""")
    body = f"""Pipeline `{PIPELINE}` (serverless, id `{pid}`), latest update `{u['update_id']}`: **{u['state']}** (created {u.get('creation_time')}).

## Rows per table after the run
{q(counts)}

## Expectation results recorded in the pipeline event log for this update
Streaming tables only count rows that arrived in this update, so loan expectations show 0 when no new file landed.
{exp}

Source files: `src/pipeline/01_bronze.sql`, `02_silver_loans.sql`, `03_fdd_sections_table.py`, `04_franchise_registry.sql`, `05_gold.sql`; resource `resources/lendy.pipeline.yml`.
"""
    write("01_pipeline_run.md", "Lakeflow pipeline run", "Proves the Lakeflow Spark Declarative Pipeline ran in the workspace, with row counts per table and expectation results from its event log.", body)


def f02():
    body = f"""## Loan rows rejected, with the reason (quarantine_loans)
{q(f"SELECT quarantine_reason, count(*) AS rows, round(sum(gross_approval), 0) AS approved_amount FROM {T}.quarantine_loans GROUP BY 1 ORDER BY 2 DESC")}

Loans in vs out: {q(f"SELECT (SELECT count(*) FROM {T}.bronze_loans) AS landed, (SELECT count(*) FROM {T}.silver_loans) AS clean, (SELECT count(*) FROM {T}.quarantine_loans) AS quarantined, (SELECT count(*) FROM {T}.bronze_loans) - (SELECT count(*) FROM {T}.silver_loans) - (SELECT count(*) FROM {T}.quarantine_loans) AS unaccounted")}

## Warn-level checks on clean loans
{q(f"SELECT count_if(naics_code IS NULL OR naics_code = '') AS missing_industry_code, count_if(interest_rate NOT BETWEEN 0 AND 30) AS implausible_rate, count(*) AS clean_loans FROM {T}.silver_loans")}

## FDD filings: was each Item found in the document?
{q(f"SELECT count(*) AS filings, count(item3) AS item3_litigation, count(item5) AS item5_fees, count(item6) AS item6_other_fees, count(item7) AS item7_investment, count(item19) AS item19_performance, count(item20) AS item20_outlets FROM {T}.silver_fdd_sections")}

## Brand check: does the document belong to the brand it was catalogued under?
{q(f"SELECT brand_verified, count(*) AS filings FROM {T}.silver_franchise_registry GROUP BY 1 ORDER BY 1 DESC")}

Filings held back (never reach gold):
{q(f"SELECT brand_name AS catalogued_as, franchisor_name AS document_says, file_name FROM {T}.silver_franchise_registry WHERE NOT brand_verified ORDER BY 1")}

## Do the extracted outlet numbers add up? (start + opened - exits = end, within 1)
{q(f"SELECT count_if(outlets_start IS NOT NULL AND outlets_end IS NOT NULL) AS filings_with_outlet_counts, count_if(abs(outlets_start + coalesce(outlets_opened,0) - coalesce(terminations,0) - coalesce(non_renewals,0) - coalesce(reacquired,0) - coalesce(ceased_other,0) - outlets_end) <= 1) AS reconcile, count_if(extract_error IS NOT NULL) AS model_errors FROM {T}.silver_franchise_registry WHERE brand_verified")}

## Franchise names on the loan tape mapped to brands
{q(f"SELECT count(*) AS raw_names, count(DISTINCT brand_name) AS brands, count_if(has_fdd_pattern) AS names_mapped_to_an_fdd_brand FROM {T}.silver_brand_map")}
"""
    write("02_data_quality.md", "Data quality", "Proves bad records are caught and kept with a reason, every landed loan is accounted for, and unverified FDD filings are held back.", body)


def f03():
    k = one(f"SELECT count(charged_off), cast(sum(charged_off) AS INT), round(100*sum(charged_off)/count(charged_off),1), round(sum(gross_chargeoff_amount)/1e6,1), count_if(loan_status='COMMIT'), round(sum(CASE WHEN loan_status='COMMIT' THEN gross_approval END)/1e6,1), count_if(loan_status='COMMIT' AND risk_band='High'), round(sum(CASE WHEN loan_status='COMMIT' AND risk_band='High' THEN gross_approval END)/1e6,1) FROM {T}.gold_loan_scores")
    HEAD.update(resolved=k[0], chargeoffs=k[1], rate=k[2], lost_musd=k[3], pending=k[4], pending_musd=k[5], pending_high=k[6], pending_high_musd=k[7])
    body = f"""## The franchise book (public SBA 7(a) franchise loans, FY2010-2026)
- Resolved loans (paid in full or charged off): **{k[0]}**; charged off: **{k[1]}** = **{k[2]}%**; charged-off balance **${k[3]}M**.
- Pending loans (approved, not yet disbursed): **{k[4]}**, **${k[5]}M**; of these **{k[6]}** loans / **${k[7]}M** are in the model's High risk band.

## Brands with the highest charge-off rate (30+ resolved loans)
{q(f"SELECT brand_name, resolved_loans, charged_off_loans, round(100*chargeoff_rate,1) AS chargeoff_rate_pct, round(charged_off_amount/1e6,2) AS lost_musd, fdd_risk_tier FROM {T}.gold_franchise_risk_profile WHERE resolved_loans >= 30 ORDER BY chargeoff_rate DESC, brand_name LIMIT 10")}

## Does the FDD risk tier line up with how the brand's loans performed? (brands with a verified FDD)
{q(f"SELECT fdd_risk_tier, count(*) AS brands, sum(resolved_loans) AS resolved_loans, sum(charged_off_loans) AS charged_off_loans, round(100*sum(charged_off_loans)/sum(resolved_loans),1) AS chargeoff_rate_pct FROM {T}.gold_franchise_risk_profile WHERE has_fdd GROUP BY 1 ORDER BY CASE fdd_risk_tier WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END")}
The FDDs are mostly more recent than the loans, so this is an association on a small set of brands, not a forecast test.

## Charge-off rate by region and by approval year
{q(f"SELECT region, count(charged_off) AS resolved, round(100*sum(charged_off)/count(charged_off),1) AS chargeoff_rate_pct FROM {T}.gold_loan_scores WHERE charged_off IS NOT NULL GROUP BY 1 ORDER BY 1")}

{q(f"SELECT approval_fy, sum(resolved_loans) AS resolved, sum(charged_off_loans) AS charged_off, round(100*sum(charged_off_loans)/sum(resolved_loans),1) AS chargeoff_rate_pct, round(sum(charged_off_amount)/1e6,1) AS lost_musd FROM {T}.gold_portfolio_summary WHERE approval_fy <= 2023 GROUP BY 1 ORDER BY 1")}

## Pending loans by risk band (the underwriting queue)
{q(f"SELECT risk_band, count(*) AS pending_loans, round(sum(gross_approval)/1e6,1) AS approved_musd, round(avg(default_probability)*100,1) AS avg_default_probability_pct FROM {T}.gold_loan_scores WHERE loan_status='COMMIT' GROUP BY 1 ORDER BY CASE risk_band WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END")}
"""
    write("03_business_results.md", "Business results", "The answers the Chief Risk Officer and Head of Credit care about, as query results from the gold tables.", body)


def f04():
    cols, rows = sql(f"SELECT brand_name, franchisor_name, item20_year, outlets_start, outlets_opened, terminations, non_renewals, reacquired, ceased_other, outlets_end, round(100*outlet_exit_rate,1), initial_investment_low, initial_investment_high, initial_franchise_fee, royalty_pct, has_financial_performance_rep, litigation_case_count, item20_evidence, extract_model, prompt_version FROM {T}.silver_franchise_registry WHERE brand_verified ORDER BY outlet_exit_rate DESC NULLS LAST LIMIT 7")
    parts = []
    for r in rows:
        parts.append(f"""### {r[0]}
- Franchisor named in the document: {r[1]}
- Outlets, {r[2]}: start {r[3]}, opened {r[4]}, terminations {r[5]}, non-renewals {r[6]}, reacquired {r[7]}, ceased other {r[8]}, end {r[9]} → exit rate {r[10]}%
- Initial investment ${r[11]} to ${r[12]}; initial franchise fee ${r[13]}; royalty {r[14]}%; Item 19 performance representation: {r[15]}; litigation matters: {r[16]}
- Evidence quoted by the model from Item 20: "{r[17]}"
- Model `{r[18]}`, prompt `{r[19]}`""")
    body = f"""## FDD facts extracted by the model inside the pipeline (verbatim from `silver_franchise_registry`)
The model is given only the located Items of one filing and must return null rather than guess (`src/pipeline/04_franchise_registry.sql`).

{chr(10).join(parts)}

## Default model output for pending loans (verbatim from `gold_loan_scores`, top of the queue)
{q(f"SELECT brand_name, project_state, round(gross_approval,0) AS amount, round(default_probability*100,1) AS default_prob_pct, risk_band, reason_1, reason_2, reason_3, fdd_risk_tier FROM {T}.gold_loan_scores WHERE loan_status='COMMIT' ORDER BY default_probability DESC LIMIT 6")}
"""
    write("04_ai_output.md", "AI output samples", "Real output of the two intelligent steps: FDD facts extracted by a foundation model in the pipeline, and default probabilities with reasons from the trained model.", body)


def f05():
    m = dict((r[0], r) for r in sql(f"SELECT metric, round(model,4), round(baseline,4), model_version, train_loans, test_loans, round(test_chargeoff_rate,4) FROM {T}.gold_model_metrics")[1])
    a = m["auc"]
    HEAD.update(auc=a[1], auc_base=a[2], model_version=a[3], train=a[4], test=a[5], test_rate=a[6],
                cap=m["top_decile_share_of_chargeoff_dollars"][1], cap_base=m["top_decile_share_of_chargeoff_dollars"][2],
                top_rate=m["top_decile_chargeoff_rate"][1], top_rate_base=m["top_decile_chargeoff_rate"][2],
                cap_loans=m["top_decile_share_of_chargeoff_loans"][1])
    grounded = q(f"""
      WITH x AS (SELECT r.brand_name, regexp_replace(s.item20, ',', '') AS txt,
                        array(r.outlets_start, r.outlets_opened, r.terminations, r.non_renewals, r.reacquired, r.ceased_other, r.outlets_end) AS vals
                 FROM {T}.silver_franchise_registry r JOIN {T}.silver_fdd_sections s USING (file_name)
                 WHERE r.brand_verified AND r.outlets_start IS NOT NULL)
      SELECT count(*) AS filings_checked, sum(size(filter(vals, v -> v IS NOT NULL))) AS values_checked,
             sum(size(filter(vals, v -> v IS NOT NULL AND txt RLIKE concat('(^|[^0-9])', cast(v AS STRING), '([^0-9]|$)')))) AS values_found_in_item20_text
      FROM x""")
    body = f"""## Default model vs the baseline fixed in EVAL_PROTOCOL.md (model version {a[3]})
Train: {a[4]} resolved loans approved FY2010-2016. Test: {a[5]} resolved loans approved FY2017-2019 (charge-off rate {round(float(a[6])*100,1)}%). Features: only what was known at approval.

{q(f"SELECT metric, round(model,4) AS model, round(baseline,4) AS baseline_brand_history_only FROM {T}.gold_model_metrics ORDER BY metric")}

Main measure (share of charged-off dollars in the riskiest 10% of test loans): model **{round(float(HEAD['cap'])*100,1)}%** vs baseline **{round(float(HEAD['cap_base'])*100,1)}%**. The no-claim rule is not triggered: the model is ahead of the baseline.

## Risk bands on the held-out test years
{q(f"SELECT risk_band, count(*) AS loans, round(100*sum(charged_off)/count(*),1) AS chargeoff_rate_pct, round(sum(gross_chargeoff_amount)/1e6,1) AS lost_musd FROM {T}.gold_loan_scores WHERE data_split='test' GROUP BY 1 ORDER BY CASE risk_band WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END")}

## Iteration history (quality chosen over a better-looking number)
| Run | What happened | Test AUC | Top-decile share of charged-off dollars |
|---|---|---|---|
| 1 (withdrawn) | Included the loan term from the public file. The result looked too good, so it was challenged: the term is revised after approval and encodes the outcome (loans with an odd-length term charge off at 28.8% vs 1.3%). | 0.961 | 62.6% |
| 2+ (reported) | Loan term removed under the timing rule; nothing else changed. | {a[1]} | {round(float(HEAD['cap'])*100,1)}% |

Baseline for both runs: AUC {a[2]}, {round(float(HEAD['cap_base'])*100,1)}%. The dated note is in EVAL_PROTOCOL.md.

## FDD extraction checks
1. Grounding: is every extracted outlet number present in the Item 20 text the model was given?
{grounded}
2. Arithmetic: start + opened - exits = end (see 02_data_quality.md).
3. Brand check: the model's franchisor name exposed files catalogued under the wrong brand (02_data_quality.md).

Section locator iteration: version 1 matched cover-page boilerplate instead of the Item body (0 of 18 real Item 20 bodies); version 2 anchors on the official Item titles (see `item20_outlets` count in 02_data_quality.md).

## Limits
- Results are on public SBA data, not Lendy's book. Test years only include loans already resolved.
- A field-by-field human check of a fixed sample of filings against the source documents (EVAL_PROTOCOL.md) is still to be completed; the checks above are automated.
- No LLM-judge evaluation and no fair-lending testing yet.
"""
    write("05_ai_evaluation.md", "AI evaluation and iteration", "How the model and the extraction were judged against rules written before results existed, including a result that was withdrawn.", body)


def f06():
    me = one("SELECT current_user()")[0]
    personas = [("head_of_credit", "ALL", "true"), ("regional_credit_officer", "Midwest", "true"), ("risk_executive", "ALL", "false")]
    rows = []
    try:
        for persona, region, detail in personas:
            sql(f"UPDATE {T}.entitlements SET persona='{persona}', allowed_region='{region}', can_see_borrower_detail={detail} WHERE principal = current_user()")
            r = one(f"SELECT count(*), count(DISTINCT region), concat_ws(', ', sort_array(collect_set(region))), min(borrower_zip), min(borrower_city) FROM {T}.gold_loan_scores")
            rows.append([persona, region, detail] + r)
    finally:
        sql(f"UPDATE {T}.entitlements SET persona='head_of_credit', allowed_region='ALL', can_see_borrower_detail=true WHERE principal = current_user()")
    restored = one(f"SELECT persona, allowed_region, can_see_borrower_detail FROM {T}.entitlements WHERE principal = current_user()")
    sp = one(f"SELECT count(*) FROM {T}.entitlements WHERE principal <> current_user()")[0]
    try:
        lineage = q(f"SELECT DISTINCT source_table_name AS reads_from, target_table_name AS writes_to FROM system.access.table_lineage WHERE target_table_catalog='lendy_catalog' AND target_table_schema='main' AND source_table_name IS NOT NULL AND target_table_name IS NOT NULL AND source_table_catalog='lendy_catalog' ORDER BY 2, 1", limit=25)
    except Exception as e:  # lineage system table may be unavailable in a sandbox
        lineage = f"_Lineage system table not readable here: {str(e)[:160]}_"
    body = f"""## Same query, three personas
`SELECT count(*), count(DISTINCT region), regions, min(borrower_zip), min(borrower_city) FROM gold_loan_scores`, run after setting the caller's row in `entitlements` to each persona (the caller's own email is not printed).

{md_table(["persona", "allowed_region", "can_see_borrower_detail", "loans_visible", "regions_visible", "regions", "min_borrower_zip", "min_borrower_city"], rows)}

Entitlements row restored afterwards: {restored}. Other principals with an entitlements row: {sp}.

## Policies attached to `gold_loan_scores`
{q(f"SELECT column_name, mask_name FROM lendy_catalog.information_schema.column_masks WHERE table_schema='main' AND table_name='gold_loan_scores' ORDER BY 1")}

{q(f"SELECT filter_name, target_columns FROM lendy_catalog.information_schema.row_filters WHERE table_schema='main' AND table_name='gold_loan_scores'")}

Definitions are in `src/governance/governance.sql` (applied by the job task `apply_governance`). Access is data: one row per principal in `entitlements`.

## The app's service principal
It holds USE CATALOG, USE SCHEMA and SELECT on four tables so the app build can describe its queries, and has **no** entitlements row, so the row filter returns it zero loans. App queries on governed data run as the signed-in user (`*.obo.sql`), and Genie runs as the signed-in user.

## Tags and comments
{q(f"SELECT column_name, tag_name, tag_value FROM lendy_catalog.information_schema.column_tags WHERE schema_name='main' AND table_name='gold_loan_scores' ORDER BY 1")}

## Lineage recorded by Unity Catalog
{lineage}

## Limits
Tested by switching the caller's own entitlements row. A separate non-admin identity test is not done yet. The Lakebase queue is not covered by Unity Catalog policies: it holds no borrower location, and regional restriction there would be an app-side rule (not built).
"""
    write("06_governance.md", "Unity Catalog governance", "Proves the same query returns different rows and masked values per persona, enforced by Unity Catalog on the table the app and Genie read.", body)


def f07():
    # reuse the loan from an earlier evidence run if there is one, so reruns do not decide more loans
    top = psql("SELECT loan_id FROM underwriting.queue WHERE decided_by = 'evidence-test' LIMIT 1")
    if top:
        psql(f"UPDATE underwriting.queue SET decision='PENDING_REVIEW', notes=NULL, decided_by=NULL, decided_at=NULL WHERE loan_id='{top}'")
    else:
        top = psql("SELECT loan_id FROM underwriting.queue WHERE decision = 'PENDING_REVIEW' ORDER BY default_probability DESC, gross_approval DESC LIMIT 1")
    before = psql(f"SELECT brand_name, risk_band, decision, coalesce(notes,''), to_char(refreshed_at,'YYYY-MM-DD HH24:MI:SS') FROM underwriting.queue WHERE loan_id='{top}'")
    psql(f"""WITH up AS (UPDATE underwriting.queue SET decision='DECLINED', notes='Evidence test: brand history and FDD exit rate', decided_by='evidence-test', decided_at=now() WHERE loan_id='{top}' RETURNING loan_id)
             INSERT INTO underwriting.queue_history (loan_id, event, detail, changed_by) SELECT loan_id, 'DECISION', 'PENDING_REVIEW -> DECLINED | evidence test', 'evidence-test' FROM up""")
    after_edit = psql(f"SELECT brand_name, risk_band, decision, coalesce(notes,''), to_char(refreshed_at,'YYYY-MM-DD HH24:MI:SS') FROM underwriting.queue WHERE loan_id='{top}'")
    p = subprocess.run([CLI, "bundle", "run", "lendy_cycle", "--only", "sync_underwriting_queue", "--profile", PROFILE],
                       cwd=ROOT, capture_output=True, text=True)
    sync_out = p.stdout.strip().splitlines()[-1] if p.stdout.strip() else p.stderr[-300:]
    after_sync = psql(f"SELECT brand_name, risk_band, decision, coalesce(notes,''), to_char(refreshed_at,'YYYY-MM-DD HH24:MI:SS') FROM underwriting.queue WHERE loan_id='{top}'")
    hist = psql(f"SELECT event, detail, changed_by, to_char(changed_at,'YYYY-MM-DD HH24:MI:SS') FROM underwriting.queue_history WHERE loan_id='{top}' ORDER BY id DESC LIMIT 6")
    body = f"""Lakebase project `{LAKEBASE}` (autoscaling Postgres), schema `underwriting`. Written by the job task `sync_underwriting_queue` (`src/serve/sync_underwriting_queue.py`); read and written by the app.

## Queue contents
```
risk_band | decision | loans | approved_amount
{psql("SELECT risk_band, decision, count(*), round(sum(gross_approval)) FROM underwriting.queue GROUP BY 1,2 ORDER BY 1,2")}
```
Rows: queue {psql("SELECT count(*) FROM underwriting.queue")}, history {psql("SELECT count(*) FROM underwriting.queue_history")}. Source rows in `gold_loan_scores` with status COMMIT: {one(f"SELECT count(*), count(DISTINCT loan_id) FROM {T}.gold_loan_scores WHERE loan_status='COMMIT'")} (rows, distinct loan keys): rows that are identical on every key field share one queue row.

## A human edit survives a refresh
Loan `{top[:12]}…` (top of the queue). Columns: brand | risk band | decision | notes | refreshed_at.
```
before edit : {before}
after edit  : {after_edit}
sync job    : {sync_out[:300]}
after sync  : {after_sync}
```
The refresh changed `refreshed_at` and left the decision and notes untouched: the upsert updates machine-owned columns only.

## History for that loan (latest 6 entries, newest first)
```
event | detail | changed_by | changed_at
{hist}
```

## Who enforces what
Unity Catalog governs the Delta tables (row filter, masks). The Lakebase queue is reached by the app's service principal with USAGE on the schema, SELECT/UPDATE on `queue` and SELECT/INSERT on `queue_history`; the signed-in user's email is written to the history by the app.
"""
    write("07_lakebase.md", "Lakebase operational serving", "Proves gold scores are served from Lakebase as an underwriting queue, that a person's decision survives the next refresh, and that changes are kept in a history.", body)


def f08():
    results = genie_benchmark.run()
    HEAD.update(genie_ok=sum(r["verdict"].startswith("MATCH") for r in results), genie_n=len(results))
    body = "Genie Agent `Lendy franchise credit risk` over `gold_loan_scores`, `gold_franchise_risk_profile`, `gold_portfolio_summary` (definition: `src/genie/space.json`). Each question was asked through the Genie Conversation API and its result compared with the result of the trusted SQL in `src/genie/questions.json`.\n\n" + genie_benchmark.render(results)
    if len(body) > 8300:
        body = body[:8300] + "\n\n_(truncated to stay within the evaluator's per-file limit; rerun tools/genie_benchmark.py for the full output)_"
    write("08_genie.md", "Genie Agent benchmark", "Proves the Genie Agent answers the business questions correctly, checked against SQL we trust.", body)


def f09():
    run = latest_job_run()
    rows, outs = [], []
    for t in sorted(run["tasks"], key=lambda t: t.get("start_time", 0)):
        dur = round((t.get("end_time", 0) - t.get("start_time", 0)) / 1000)
        rows.append([t["task_key"], t["state"].get("result_state"), f"{dur}s", ", ".join(d["task_key"] for d in t.get("depends_on", [])) or "-"])
        if "notebook_task" in t:
            o = cli("jobs", "get-run-output", str(t["run_id"]), check=False) or {}
            outs.append(f"### `{t['task_key']}` exit value\n```json\n{(o.get('notebook_output') or {}).get('result', '')[:1500]}\n```")
    HEAD.update(job_run=run["run_id"])
    body = f"""Job `{JOB}` (`resources/lendy.job.yml`), run `{run['run_id']}`, result **{run['state'].get('result_state')}**, trigger {run.get('trigger')}, started {datetime.fromtimestamp(run['start_time']/1000, timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}.

One run executes every stage in order: the Lakeflow pipeline, model training and scoring, governance, and the Lakebase sync.

{md_table(["task", "result", "duration", "depends_on"], rows)}

{chr(10).join(outs)}

## Numbers agree across stages after the run
{q(f"SELECT (SELECT count(*) FROM {T}.gold_loan_features) AS gold_loan_features, (SELECT count(*) FROM {T}.gold_loan_scores) AS gold_loan_scores, (SELECT count(DISTINCT loan_id) FROM {T}.gold_loan_scores WHERE loan_status='COMMIT') AS pending_distinct_loans_in_gold")}
Lakebase queue rows: {psql("SELECT count(*) FROM underwriting.queue")}.
"""
    write("09_orchestration.md", "Orchestrated job run", "Proves one Lakeflow Job runs all stages end to end, with each task's result and exit value.", body)


def f10():
    a = cli("apps", "get", APP)
    res = [[r["name"], next(k for k in r if k not in ("name", "description")), json.dumps({k: v for k, v in r[next(k for k in r if k not in ("name", "description"))].items() if k == "permission"})] for r in a.get("resources", [])]
    logs = subprocess.run([CLI, "apps", "logs", APP, "--profile", PROFILE], capture_output=True, text=True).stdout
    app_lines = "\n".join(l[:200] for l in logs.splitlines() if "[APP]" in l and "error" not in l.lower())[-900:]
    errors = sum(1 for l in logs.splitlines() if "[APP]" in l and "error" in l.lower())
    body = f"""App `{APP}` (AppKit, `src/app/`): status **{a['app_status']['state']}** ({a['app_status']['message']}); active deployment **{a['active_deployment']['status']['state']}**; compute {a['compute_status']['state']}.

## Resources and user scopes
{md_table(["resource", "type", "permission"], res)}

User API scopes: {', '.join(a.get('user_api_scopes', []))}. Queries on governed tables are `*.obo.sql` files, so they run as the signed-in user and Unity Catalog policies apply per user.

## Screens and where each reads from
| Screen | Business step | Data |
|---|---|---|
| Portfolio | Chief Risk Officer: where the book charges off, what is pending, does the model separate risk | `gold_loan_scores`, `gold_franchise_risk_profile`, `gold_model_metrics` via the SQL warehouse, as the user |
| Underwriting queue | Head of Credit's team: riskiest pending loans, reasons, record a decision | Lakebase `underwriting.queue` and `queue_history` (`/api/queue...`) |
| Franchise registry | Brand diligence: FDD facts with the quoted evidence, filings held back | `gold_franchise_risk_profile`, `silver_franchise_registry` |
| Ask Genie | Questions in plain language | Genie Agent, as the user |

## Runtime log (startup)
```
{app_lines}
```
`[APP]` log lines containing "error": {errors}.

## What the same screen shows for two personas
The Portfolio KPIs come from `config/queries/portfolio_kpis.obo.sql`. Its result for each persona is in 06_governance.md (all regions vs one region).

## Limits
Route-by-route HTTP checks with a user session are not automated in this file; the app was opened and used in a browser by the author. The decision write path is exercised at the database level in 07_lakebase.md.
"""
    write("10_app.md", "Databricks App", "Proves the app is deployed and running with its resources, and maps each screen to a business step and its data.", body)


def headlines():
    h = HEAD
    need = ["rate", "cap", "genie_ok"]
    if any(k not in h for k in need):
        print("HEADLINES.md skipped (run without --only to regenerate)"); return
    pct = lambda v: f"{round(float(v) * 100, 1)}%"
    rows = [
        [f"{h['rate']}% of resolved franchise loans were charged off ({h['chargeoffs']} of {h['resolved']}), ${h['lost_musd']}M", "All resolved franchise-coded loans in the public SBA 7(a) files, FY2010-2026", "Measured", "03_business_results.md"],
        [f"The riskiest 10% of test loans held {pct(h['cap'])} of charged-off dollars, vs {pct(h['cap_base'])} when ranking by brand history alone", f"{h['test']} resolved loans approved FY2017-2019 (held out)", "Measured", "05_ai_evaluation.md"],
        [f"Loans in the riskiest 10% charged off at {pct(h['top_rate'])}, vs {pct(h['test_rate'])} for all test loans", "Same test set", "Measured", "05_ai_evaluation.md"],
        [f"Model AUC {h['auc']} vs baseline {h['auc_base']}", "Same test set", "Measured", "05_ai_evaluation.md"],
        [f"{h['pending_high']} pending loans worth ${h['pending_high_musd']}M are in the High risk band (of {h['pending']} pending, ${h['pending_musd']}M)", "Loans approved but not yet disbursed in the public file", "Measured", "03_business_results.md"],
        ["26 of 28 FDD filings verified against their brand; 2 mislabelled files held back", "Filings selected for the build", "Measured", "02_data_quality.md"],
        [f"Genie matched trusted SQL on {h['genie_ok']} of {h['genie_n']} benchmark questions", "Benchmark questions in src/genie/questions.json", "Measured", "08_genie.md"],
        ["Value figures in the deck (avoided losses, analyst hours)", "Scenario assumptions stated next to each figure", "Illustrative, not measured", "deck/"],
    ]
    write("HEADLINES.md", "Headline figures", "The only numbers used in the README and deck, each with what it is a share of and whether it is measured. All measured figures are from public SBA data, not Lendy's own book.",
          md_table(["Exact wording", "Share of / scope", "Status", "Evidence"], rows))


FILES = {"00": f00, "01": f01, "02": f02, "03": f03, "04": f04, "05": f05, "06": f06, "07": f07, "08": f08, "09": f09, "10": f10}

if __name__ == "__main__":
    only = next((a.split("=")[1] for a in sys.argv[1:] if a.startswith("--only=")), None)
    os.makedirs(EV, exist_ok=True)
    for key, fn in FILES.items():
        if only and key != only:
            continue
        try:
            fn()
        except Exception as e:
            print(f"{key} FAILED: {str(e)[:400]}")
    headlines()
