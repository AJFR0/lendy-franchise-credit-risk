# Databricks App

Generated 2026-11-30 02:02 UTC by tools/generate_evidence.py from the live workspace.

Proves the app is deployed and running with its resources, and maps each screen to a business step and its data.

App `lendy-credit-desk` (AppKit: React + Node, `src/app/`): status **RUNNING** (App has status: App is running); active deployment **SUCCEEDED**.

## Resources and user scopes
| resource | type | permission |
|---|---|---|
| sql-warehouse | sql_warehouse | CAN_USE |
| genie-space | genie_space | CAN_RUN |
| postgres | postgres | CAN_CONNECT_AND_CREATE |
| landing-volume | uc_securable | WRITE_VOLUME |

User API scopes: sql, dashboards.genie. Queries on governed tables are `*.obo.sql` files: they run as the signed-in user, so Unity Catalog policies apply per user.

## Screens, the business step each serves, and where each reads from
| Screen | For | What they do | Data |
|---|---|---|---|
| Portfolio | Chief Risk Officer | See where the book loses money, what is pending, whether the model separates risk, and whether today's data passed its checks | `gold_loan_scores`, `gold_franchise_risk_profile`, `gold_model_metrics`, `gold_data_health` via the SQL warehouse, as the user |
| Underwriting queue | Credit officers | Filter by risk band, brand disclosure tier, status or brand; open a loan, read the three reasons and the brand's disclosure facts; record approve / restructure / decline with a note, or reopen it | Lakebase `underwriting.queue` and `queue_history` (`/api/queue...`) |
| Franchise registry | Head of Credit, analysts | See every filing's path from landed to checked fact; open any filing to see how it was read (parser output, both readers side by side, the passage cited for each fact); resolve filings that need a person; upload a new FDD | `silver_franchise_registry`, `gold_franchise_risk_profile`; upload writes to the landing volume (`/api/fdd/upload`) |
| Ask Genie | Both | Ask in plain language; the SQL is shown under each answer | Genie Agent, as the user |

## Design choices
Finding stated in each page lead; every number has its unit, period and source; one meaning per colour (risk red, caution amber, good green) through theme tokens; loading, empty and error states on every data view; keyboard-reachable rows.

## Runtime log (startup)
```
2026-11-30T01:53:29Z [APP] $ NODE_ENV=production node --env-file-if-exists=./.env ./dist/server.js
2026-11-30T01:53:29Z [APP] ./.env not found. Continuing without it.
2026-11-30T01:53:31Z [APP] [appkit:lakebase] Lakebase SP pool initialized
2026-11-30T01:53:31Z [APP] [appkit:lakebase] Lakebase OBO pool manager initialized
2026-11-30T01:53:31Z [APP] [appkit:server] Server running on http://0.0.0.0:8000
2026-11-30T01:53:31Z [APP] [appkit:server] Mode: production (static)
```
`[APP]` log lines containing "error" since the current deployment started: 0.

## Checked by hand on the deployed app (2026-11-29, signed in as a workspace user)
All four screens load live data. Queue: the disclosure filter and brand search return the matching loans with count and amount; a decision was saved and reopened on a test loan through the app's service principal, with the user's email in the history. Registry: facts and checks per filing, and the filing page (parsed tables, both readers, cited passages). Genie: a benchmark question answered with its SQL shown.

## Limits
Checked by hand, not automated. The upload route was exercised on the same code running locally (09_orchestration.md), not on the deployed app.

