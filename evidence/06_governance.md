# Unity Catalog governance

Generated 2026-11-30 01:41 UTC by tools/generate_evidence.py from the live workspace.

Proves the same query returns different rows and masked values per persona, and states which identity and which control applies on every surface.

## Same query, three personas
`SELECT count(*), regions, min(borrower_zip), min(borrower_city) FROM gold_loan_scores` and `SELECT count(*) FROM gold_underwriting_decisions`, run after setting the caller's row in `entitlements` to each persona (the caller's email is not printed).

| persona | allowed_region | sees_borrower_detail | loans_visible | regions | min_borrower_zip | min_borrower_city | queue_decisions_visible |
|---|---|---|---|---|---|---|---|
| head_of_credit | ALL | true | 86262 | Midwest, Northeast, South, Territories, West | 00603 | Abbeville | 3244 |
| regional_credit_officer | Midwest | true | 20140 | Midwest | 04062 | Aberdeen | 656 |
| risk_executive | ALL | false | 86262 | Midwest, Northeast, South, Territories, West | RESTRICTED | RESTRICTED | 3244 |

Entitlements row restored afterwards: ['head_of_credit', 'ALL', 'true'].

## Policies attached (information_schema)
| table_name | column_name | mask_name |
|---|---|---|
| gold_loan_scores | borrower_city | lendy_catalog.main.f_mask_borrower |
| gold_loan_scores | borrower_zip | lendy_catalog.main.f_mask_borrower |

| table_name | filter_name | target_columns |
|---|---|---|
| gold_loan_scores | lendy_catalog.main.f_region_filter | region |
| gold_underwriting_decisions | lendy_catalog.main.f_region_filter | region |

Definitions: `src/governance/governance.sql` (job task `apply_governance`). Access is data: one row per principal in `entitlements`; changing access is a row change, not a code change.

## Where each rule is enforced
| Surface | Identity | Enforced by |
|---|---|---|
| App screens on governed tables (`*.obo.sql`) | The signed-in user | Unity Catalog row filter and masks |
| Genie Agent | The signed-in user | Unity Catalog row filter and masks |
| App build and its own identity | App service principal: USE CATALOG, USE SCHEMA, SELECT on the tables its queries describe, no entitlements row | Row filter returns it zero loans |
| Underwriting queue (Lakebase) | App service principal: USAGE on the schema, SELECT/UPDATE on `queue`, SELECT/INSERT on `queue_history` | Postgres grants; the user's email is written to the history |
| FDD upload and view | App service principal with READ and WRITE VOLUME on the landing volume; the app's file policy allows its own upload route and the download of one filed PDF by name | Unity Catalog volume grants plus app policy |

## Tags
| column_name | tag_name | tag_value |
|---|---|---|
| borrower_city | sensitivity | PII.Geo |
| borrower_zip | sensitivity | PII.Geo |

## Lineage recorded by Unity Catalog (gold and registry tables)
| reads_from | writes_to |
|---|---|
| gold_load_reconciliation | gold_data_health |
| quarantine_loans | gold_data_health |
| silver_fdd_text | gold_data_health |
| silver_franchise_registry | gold_data_health |
| silver_loans | gold_data_health |
| gold_extraction_eval | gold_extraction_eval_history |
| silver_brand_map | gold_franchise_risk_profile |
| silver_franchise_registry | gold_franchise_risk_profile |
| silver_loans | gold_franchise_risk_profile |
| bronze_loan_control | gold_load_reconciliation |
| bronze_loans | gold_load_reconciliation |
| quarantine_loans | gold_load_reconciliation |
| silver_loans | gold_load_reconciliation |
| silver_brand_map | gold_loan_features |
| silver_loans | gold_loan_features |
| gold_franchise_risk_profile | gold_loan_scores |
| silver_loans | gold_portfolio_summary |
| silver_fdd_items | silver_fdd_facts |
| bronze_fdd_manifest | silver_franchise_registry |
| silver_fdd_extracted | silver_franchise_registry |
| silver_fdd_facts | silver_franchise_registry |
| silver_fdd_recheck | silver_franchise_registry |

## Limits
Tested by switching the caller's own entitlements row; a separate non-admin identity test is not done yet. Regional filtering of the Lakebase queue itself would be an app-side rule (not built); the Delta copy of decisions is row-filtered.

