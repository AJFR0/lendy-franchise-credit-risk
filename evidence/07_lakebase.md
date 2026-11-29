# Lakebase operational serving

Generated 2026-11-29 18:23 UTC by tools/generate_evidence.py from the live workspace.

Proves gold scores are served from Lakebase as an underwriting queue, that a person's decision survives the next refresh, and that changes are kept in a history.

Lakebase project `lendy-underwriting` (autoscaling Postgres), schema `underwriting`. Written by the job task `sync_underwriting_queue` (`src/serve/sync_underwriting_queue.py`); read and written by the app.

## Queue contents
```
risk_band | decision | loans | approved_amount
High | DECLINED | 1 | 295000
High | PENDING_REVIEW | 212 | 92133900
Low | PENDING_REVIEW | 2247 | 1604929400
Medium | PENDING_REVIEW | 784 | 461268500
```
Rows: queue 3244, history 3247. Source rows in `gold_loan_scores` with status COMMIT: ['3257', '3244'] (rows, distinct loan keys): rows that are identical on every key field share one queue row.

## A human edit survives a refresh
Loan `d93f5a58c509…` (top of the queue). Columns: brand | risk band | decision | notes | refreshed_at.
```
before edit : Subway | High | PENDING_REVIEW |  | 2026-11-29 18:20:50
after edit  : Subway | High | DECLINED | Evidence test: brand history and FDD exit rate | 2026-11-29 18:20:50
sync job    : {"source_rows": 3257, "queue_rows_before": 3244, "queue_rows_after": 3244, "by_risk_band": {"High": 213, "Low": 2247, "Medium": 784}, "by_decision": {"DECLINED": 1, "PENDING_REVIEW": 3243}, "history_rows": 3247}
after sync  : Subway | High | DECLINED | Evidence test: brand history and FDD exit rate | 2026-11-29 18:22:45
```
The refresh changed `refreshed_at` and left the decision and notes untouched: the upsert updates machine-owned columns only.

## History for that loan (latest 6 entries, newest first)
```
event | detail | changed_by | changed_at
DECISION | PENDING_REVIEW -> DECLINED | evidence test | evidence-test | 2026-11-29 18:22:19
DECISION | PENDING_REVIEW -> DECLINED | evidence test | evidence-test | 2026-11-29 18:11:03
DECISION | PENDING_REVIEW -> DECLINED | evidence test | evidence-test | 2026-11-29 18:03:19
QUEUED | risk band High | pipeline | 2026-11-29 17:01:43
```

## Who enforces what
Unity Catalog governs the Delta tables (row filter, masks). The Lakebase queue is reached by the app's service principal with USAGE on the schema, SELECT/UPDATE on `queue` and SELECT/INSERT on `queue_history`; the signed-in user's email is written to the history by the app.

