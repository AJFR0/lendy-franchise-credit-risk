# Orchestrated job run

Generated 2026-11-29 18:25 UTC by tools/generate_evidence.py from the live workspace.

Proves one Lakeflow Job runs all stages end to end, with each task's result and exit value.

Job `lendy-franchise-credit-cycle` (`resources/lendy.job.yml`), run `382877068202536`, result **SUCCESS**, trigger ONE_TIME, started 2026-11-29 18:17 UTC.

One run executes every stage in order: the Lakeflow pipeline, model training and scoring, governance, and the Lakebase sync.

| task | result | duration | depends_on |
|---|---|---|---|
| refresh_pipeline | SUCCESS | 62s | - |
| train_and_score | SUCCESS | 102s | refresh_pipeline |
| apply_governance | SUCCESS | 17s | train_and_score |
| sync_underwriting_queue | SUCCESS | 22s | apply_governance |

### `train_and_score` exit value
```json
{"model": "lendy_catalog.main.franchise_default_model", "model_version": "4", "mlflow_run_id": "2743ef1768e84d9cae6dec434747ab96", "train_loans": 23381, "test_loans": 13239, "test_chargeoff_rate": 0.1249, "model_test": {"auc": 0.6864, "ks": 0.2852, "top_decile_share_of_chargeoff_dollars": 0.157, "top_decile_share_of_chargeoff_loans": 0.211, "top_decile_chargeoff_rate": 0.2636}, "baseline_test": {"auc": 0.6055, "ks": 0.1605, "top_decile_share_of_chargeoff_dollars": 0.1367, "top_decile_share_of_chargeoff_loans": 0.1638, "top_decile_chargeoff_rate": 0.2041}, "band_cutoffs": {"high": 0.1818, "medium": 0.1001}, "loans_scored": 86262, "bands": {"Low": 51485, "Medium": 23585, "High": 11192}, "pending_loans_scored": 3257}
```
### `sync_underwriting_queue` exit value
```json
{"source_rows": 3257, "queue_rows_before": 3244, "queue_rows_after": 3244, "by_risk_band": {"High": 213, "Low": 2247, "Medium": 784}, "by_decision": {"DECLINED": 1, "PENDING_REVIEW": 3243}, "history_rows": 3246}
```

## Numbers agree across stages after the run
| gold_loan_features | gold_loan_scores | pending_distinct_loans_in_gold |
|---|---|---|
| 86262 | 86262 | 3244 |
Lakebase queue rows: 3244.

