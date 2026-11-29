# Orchestrated job run

Generated 2026-11-29 21:06 UTC by tools/generate_evidence.py from the live workspace.

Proves one Lakeflow Job runs all stages end to end with each task's result and exit value, and shows what happens when a new FDD lands.

Job `lendy-franchise-credit-cycle` (`resources/lendy.job.yml`). One run executes every stage in order: the Lakeflow pipeline, the extraction judges, model training and scoring, governance, and the Lakebase sync.

## Latest full run `531967885856920`: **SUCCESS** (trigger ONE_TIME, started 2026-11-29 20:54:26 UTC)
| task | result | duration | depends_on |
|---|---|---|---|
| refresh_pipeline | SUCCESS | 92s | - |
| evaluate_extraction | SUCCESS | 125s | refresh_pipeline |
| train_and_score | SUCCESS | 107s | refresh_pipeline |
| apply_governance | SUCCESS | 17s | train_and_score |
| sync_underwriting_queue | SUCCESS | 25s | apply_governance |

`evaluate_extraction` exit value:
```json
{"judge_model": "databricks-gpt-5-4", "mlflow_run_id": "0c10e15a6f95458cb0e1ac583a31f5c5", "filings_judged": 54, "verdicts_recorded": 162, "by_judge": {"counts_match_source": "49 of 54", "nothing_invented": "42 of 54", "right_row_used": "49 of 54"}, "failures": ["Christian Brothers Automotive (text, ACCEPTED_AFTER_RECHECK) - counts_match_source: The applicable guideline requires each non-null outlet count in the response to equal the corresponding value in the Item 20 text for the stated year, using the replacement value when redline text sho", "Christian Brothers Automotive (text, ACCEPTED_AFTER_RECHECK) - nothing_invented: The guideline says every number in the response must be present in the request text, and for redline-style concatenations the replacement value is 
```
`train_and_score` exit value:
```json
{"model": "lendy_catalog.main.franchise_default_model", "model_version": "8", "mlflow_run_id": "05dbfdbed9494deca2e8518f14275cc5", "train_loans": 23381, "test_loans": 13239, "test_chargeoff_rate": 0.1249, "model_test": {"auc": 0.6922, "ks": 0.2759, "top_decile_share_of_chargeoff_dollars": 0.1708, "top_decile_share_of_chargeoff_loans": 0.2285, "top_decile_chargeoff_rate": 0.2855}, "baseline_test": {"auc": 0.6245, "ks": 0.1851, "top_decile_share_of_chargeoff_dollars": 0.1545, "top_decile_share_of_chargeoff_loans": 0.1832, "top_decile_chargeoff_rate": 0.2276}, "band_cutoffs": {"high": 0.1828, "medium": 0.1003}, "loans_scored": 86262, "bands": {"Low": 50398, "Medium": 23767, "High": 12097}, "pending_loans_scored": 3257}
```
`sync_underwriting_queue` exit value:
```json
{"source_rows": 3257, "queue_rows_before": 3244, "queue_rows_after": 3244, "by_risk_band": {"High": 240, "Low": 2137, "Medium": 867}, "by_decision": {"DECLINED": 1, "PENDING_REVIEW": 3243}, "history_rows": 3654, "decisions_copied_back_to_delta": 3244}
```

## A new FDD arrives
Trigger configured on the job: file arrival on `/Volumes/lendy_catalog/main/landing/fdd_manifest/` (UNPAUSED). The catalogue row for a filing lands last, so a run would start only when a drop is complete.

Filings added through the app's upload route (`POST /api/fdd/upload`, exercised against the app running locally with the same code and workspace resources) and their outcome:
| file_name | uploaded_as | pages_parsed | document_names | review_status | outlet_exit_pct |
|---|---|---|---|---|---|
| CRUMBL_upload_20261129202208.pdf | Crumbl | 130 | CRUMBL FRANCHISING, LLC | AUTO_ACCEPTED | 1.2 |
| DICKEY_S_BARBECUE_PIT_upload_20261129202847.pdf | Dickey's Barbecue Pit | 130 | DICKEY'S BARBECUE RESTAURANTS, INC. | AUTO_ACCEPTED | 4.6 |
The same route refused a non-PDF body (HTTP 400) and an invalid brand (400); the app's generic file routes are closed (HTTP 403 for list and upload).

No trigger-started run has been recorded in this workspace yet: the trigger is configured and unpaused, but it had not fired when this file was generated, so this is **not verified**. The runs that processed newly landed filings were started by hand; the incremental table in 01_pipeline_run.md shows that only the new filings were parsed.

## Numbers agree across stages after the run
| gold_loan_features | gold_loan_scores | pending_loans_in_gold | decisions_table_rows |
|---|---|---|---|
| 86262 | 86262 | 3244 | 3244 |
Lakebase queue rows: 3244.

