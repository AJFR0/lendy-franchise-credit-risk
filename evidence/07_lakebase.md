# Lakebase operational serving

Generated 2026-11-30 01:42 UTC by tools/generate_evidence.py from the live workspace.

Proves gold scores are served from Lakebase as an underwriting queue, a person's decision survives the next refresh, changes are kept in a history, and decisions flow back to Unity Catalog.

Lakebase project `lendy-underwriting` (autoscaling Postgres), schema `underwriting`. Written by the job task `sync_underwriting_queue` (`src/serve/sync_underwriting_queue.py`); read and written by the app.

## Queue contents
```
risk_band | decision | loans | approved_amount
High | DECLINED | 1 | 295000
High | PENDING_REVIEW | 318 | 145904600
Low | PENDING_REVIEW | 2031 | 1482416200
Medium | PENDING_REVIEW | 894 | 530011000
```
Rows: queue 3244, history 3903. Source rows in `gold_loan_scores` with status COMMIT: ['3257', '3244'] (rows, distinct loan keys): rows identical on every key field share one queue row.

## A person's decision survives a refresh
Loan `d93f5a58c509…`. Columns: brand | risk band | decision | notes | refreshed_at.
```
before edit : Subway | High | PENDING_REVIEW |  | 2026-11-30 01:37:44
after edit  : Subway | High | DECLINED | Evidence test: brand history and FDD exit rate | 2026-11-30 01:37:44
sync job    : {"source_rows": 3257, "queue_rows_before": 3244, "queue_rows_after": 3244, "by_risk_band": {"High": 319, "Low": 2031, "Medium": 894}, "by_decision": {"DECLINED": 1, "PENDING_REVIEW": 3243}, "history_rows": 3903, "decisions_copied_back_to_delta": 3244}
after sync  : Subway | High | DECLINED | Evidence test: brand history and FDD exit rate | 2026-11-30 01:41:38
```
The refresh moved `refreshed_at` and left the decision and notes untouched: the upsert updates machine-owned columns only.

History for that loan (newest first):
```
event | detail | changed_by | changed_at
DECISION | PENDING_REVIEW -> DECLINED | evidence test | evidence-test | 2026-11-30 01:41:10
DECISION | PENDING_REVIEW -> DECLINED | evidence test | evidence-test | 2026-11-29 21:02:26
DECISION | PENDING_REVIEW -> DECLINED | evidence test | evidence-test | 2026-11-29 20:47:49
DECISION | PENDING_REVIEW -> DECLINED | evidence test | evidence-test | 2026-11-29 18:22:19
DECISION | PENDING_REVIEW -> DECLINED | evidence test | evidence-test | 2026-11-29 18:11:03
```

## Decisions flow back to Unity Catalog (gold_underwriting_decisions)
The same task copies the queue with its decisions back to a governed Delta table, so decisions can be analysed and asked about in Genie. The officer's identity stays in Lakebase.
| risk_band | decision | loans | approved_musd |
|---|---|---|---|
| High | DECLINED | 1 | 0.3 |
| High | PENDING_REVIEW | 318 | 145.9 |
| Low | PENDING_REVIEW | 2031 | 1482.4 |
| Medium | PENDING_REVIEW | 894 | 530.0 |

