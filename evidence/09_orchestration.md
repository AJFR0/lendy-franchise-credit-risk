# Orchestrated job run

Generated 2026-11-30 01:45 UTC by tools/generate_evidence.py from the live workspace.

Proves one Lakeflow Job runs all stages end to end with each task's result and exit value, and shows what happens when a new FDD lands.

Job `lendy-franchise-credit-cycle` (`resources/lendy.job.yml`). One run executes every stage in order: the Lakeflow pipeline, the extraction judges, model training and scoring, governance, and the Lakebase sync.

## Latest full run `388416137499258`: **SUCCESS** (trigger ONE_TIME, started 2026-11-30 01:33:49 UTC)
| task | result | duration | depends_on |
|---|---|---|---|
| refresh_pipeline | SUCCESS | 102s | - |
| evaluate_extraction | SUCCESS | 212s | refresh_pipeline |
| train_and_score | SUCCESS | 94s | refresh_pipeline |
| apply_governance | SUCCESS | 19s | train_and_score |
| sync_underwriting_queue | SUCCESS | 25s | apply_governance |

`evaluate_extraction` exit value:
```json
{"judge_model": "databricks-gpt-5-4", "mlflow_run_id": "8d65aa6df876400f8174b47e48f1052d", "filings_judged": 136, "verdicts_recorded": 408, "by_judge": {"counts_match_source": "125 of 136", "nothing_invented": "94 of 136", "right_row_used": "122 of 136"}, "failures": ["American Family Care (pdf, AUTO_ACCEPTED) - nothing_invented: The guideline says every number in the response must be present in the request text, and the response must not contain estimates or computed values. The numeric fields in the response are all present ", "Best Western (pdf, AUTO_ACCEPTED) - nothing_invented: The guideline requires that every number in the response must be present in the request text, and that no values be estimated or computed. The numeric fields in the response use values that 
```
`train_and_score` exit value:
```json
{"model": "lendy_catalog.main.franchise_default_model", "model_version": "11", "mlflow_run_id": "822c970b0dfc4b0e8a14385dc4ecae4b", "train_loans": 23381, "test_loans": 13239, "test_chargeoff_rate": 0.1249, "model_test": {"auc": 0.6897, "ks": 0.2792, "top_decile_share_of_chargeoff_dollars": 0.1615, "top_decile_share_of_chargeoff_loans": 0.2128, "top_decile_chargeoff_rate": 0.2659}, "baseline_test": {"auc": 0.6267, "ks": 0.1904, "top_decile_share_of_chargeoff_dollars": 0.1551, "top_decile_share_of_chargeoff_loans": 0.1826, "top_decile_chargeoff_rate": 0.2281}, "band_cutoffs": {"high": 0.1838, "medium": 0.1}, "loans_scored": 86262, "bands": {"Low": 48966, "Medium": 24188, "High": 13108}, "pending_loans_scored": 3257}
```
`sync_underwriting_queue` exit value:
```json
{"source_rows": 3257, "queue_rows_before": 3244, "queue_rows_after": 3244, "by_risk_band": {"High": 319, "Low": 2031, "Medium": 894}, "by_decision": {"DECLINED": 1, "PENDING_REVIEW": 3243}, "history_rows": 3902, "decisions_copied_back_to_delta": 3244}
```

## A new FDD arrives
Trigger configured on the job: file arrival on `/Volumes/lendy_catalog/main/landing/fdd_manifest/` (UNPAUSED). The catalogue row for a filing lands last, so a run would start only when a drop is complete.

Filings added through the app's upload route (`POST /api/fdd/upload`, exercised against the app running locally with the same code and workspace resources) and their outcome:
| file_name | uploaded_as | pages_parsed | document_names | review_status | outlet_exit_pct |
|---|---|---|---|---|---|
| CRUMBL_upload_20261129202208.pdf | Crumbl | 130 | CRUMBL FRANCHISING, LLC | AUTO_ACCEPTED | 1.2 |
| DICKEY_S_BARBECUE_PIT_upload_20261129202847.pdf | Dickey's Barbecue Pit | 130 | DICKEY'S BARBECUE RESTAURANTS, INC. | AUTO_ACCEPTED | 4.6 |
The same route refused a non-PDF body (HTTP 400) and an invalid brand (400); the app's generic file routes are closed (HTTP 403 for list, upload, delete and any download other than a filed PDF, checked on the deployed app).

No trigger-started run has been recorded in this workspace yet: the trigger is configured and unpaused, but it had not fired when this file was generated, so this is **not verified**. The runs that processed newly landed filings were started by hand; the incremental table in 01_pipeline_run.md shows that only the new filings were parsed.

## Numbers agree across stages after the run
| gold_loan_features | gold_loan_scores | pending_loans_in_gold | decisions_table_rows |
|---|---|---|---|
| 86262 | 86262 | 3244 | 3244 |
Lakebase queue rows: 3244.

