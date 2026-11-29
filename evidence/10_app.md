# Databricks App

Generated 2026-11-29 18:14 UTC by tools/generate_evidence.py from the live workspace.

Proves the app is deployed and running with its resources, and maps each screen to a business step and its data.

App `lendy-credit-desk` (AppKit, `src/app/`): status **RUNNING** (App has status: App is running); active deployment **SUCCEEDED**; compute ACTIVE.

## Resources and user scopes
| resource | type | permission |
|---|---|---|
| sql-warehouse | sql_warehouse | {"permission": "CAN_USE"} |
| genie-space | genie_space | {"permission": "CAN_RUN"} |
| postgres | postgres | {"permission": "CAN_CONNECT_AND_CREATE"} |

User API scopes: sql, dashboards.genie. Queries on governed tables are `*.obo.sql` files, so they run as the signed-in user and Unity Catalog policies apply per user.

## Screens and where each reads from
| Screen | Business step | Data |
|---|---|---|
| Portfolio | Chief Risk Officer: where the book charges off, what is pending, does the model separate risk | `gold_loan_scores`, `gold_franchise_risk_profile`, `gold_model_metrics` via the SQL warehouse, as the user |
| Underwriting queue | Head of Credit's team: riskiest pending loans, reasons, record a decision | Lakebase `underwriting.queue` and `queue_history` (`/api/queue...`) |
| Franchise registry | Brand diligence: FDD facts with the quoted evidence, filings held back | `gold_franchise_risk_profile`, `silver_franchise_registry` |
| Ask Genie | Questions in plain language | Genie Agent, as the user |

## Runtime log (startup)
```
2026-11-29T17:16:33Z [APP] $ NODE_ENV=production node --env-file-if-exists=./.env ./dist/server.js
2026-11-29T17:16:33Z [APP] ./.env not found. Continuing without it.
2026-11-29T17:16:35Z [APP] [appkit:lakebase] Lakebase SP pool initialized
2026-11-29T17:16:35Z [APP] [appkit:lakebase] Lakebase OBO pool manager initialized
2026-11-29T17:16:35Z [APP] [appkit:server] Server running on http://0.0.0.0:8000
2026-11-29T17:16:35Z [APP] [appkit:server] Mode: production (static)
```
`[APP]` log lines containing "error": 0.

## What the same screen shows for two personas
The Portfolio KPIs come from `config/queries/portfolio_kpis.obo.sql`. Its result for each persona is in 06_governance.md (all regions vs one region).

## Limits
Route-by-route HTTP checks with a user session are not automated in this file; the app was opened and used in a browser by the author. The decision write path is exercised at the database level in 07_lakebase.md.

