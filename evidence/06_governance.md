# Unity Catalog governance

Generated 2026-11-29 18:22 UTC by tools/generate_evidence.py from the live workspace.

Proves the same query returns different rows and masked values per persona, enforced by Unity Catalog on the table the app and Genie read.

## Same query, three personas
`SELECT count(*), count(DISTINCT region), regions, min(borrower_zip), min(borrower_city) FROM gold_loan_scores`, run after setting the caller's row in `entitlements` to each persona (the caller's own email is not printed).

| persona | allowed_region | can_see_borrower_detail | loans_visible | regions_visible | regions | min_borrower_zip | min_borrower_city |
|---|---|---|---|---|---|---|---|
| head_of_credit | ALL | true | 86262 | 5 | Midwest, Northeast, South, Territories, West | 00603 | Abbeville |
| regional_credit_officer | Midwest | true | 20140 | 1 | Midwest | 04062 | Aberdeen |
| risk_executive | ALL | false | 86262 | 5 | Midwest, Northeast, South, Territories, West | RESTRICTED | RESTRICTED |

Entitlements row restored afterwards: ['head_of_credit', 'ALL', 'true']. Other principals with an entitlements row: 0.

## Policies attached to `gold_loan_scores`
| column_name | mask_name |
|---|---|
| borrower_city | lendy_catalog.main.f_mask_borrower |
| borrower_zip | lendy_catalog.main.f_mask_borrower |

| filter_name | target_columns |
|---|---|
| lendy_catalog.main.f_region_filter | region |

Definitions are in `src/governance/governance.sql` (applied by the job task `apply_governance`). Access is data: one row per principal in `entitlements`.

## The app's service principal
It holds USE CATALOG, USE SCHEMA and SELECT on four tables so the app build can describe its queries, and has **no** entitlements row, so the row filter returns it zero loans. App queries on governed data run as the signed-in user (`*.obo.sql`), and Genie runs as the signed-in user.

## Tags and comments
| column_name | tag_name | tag_value |
|---|---|---|
| borrower_city | sensitivity | PII.Geo |
| borrower_zip | sensitivity | PII.Geo |

## Lineage recorded by Unity Catalog
| reads_from | writes_to |
|---|---|
| silver_brand_map | gold_franchise_risk_profile |
| silver_franchise_registry | gold_franchise_risk_profile |
| silver_loans | gold_franchise_risk_profile |
| silver_brand_map | gold_loan_features |
| silver_loans | gold_loan_features |
| gold_franchise_risk_profile | gold_loan_scores |
| silver_loans | gold_portfolio_summary |
| bronze_loans | quarantine_loans |
| bronze_fdd_manifest | silver_brand_map |
| silver_loans | silver_brand_map |
| silver_fdd_sections | silver_fdd_extracted |
| bronze_fdd_docs | silver_fdd_sections |
| bronze_fdd_manifest | silver_franchise_registry |
| silver_fdd_extracted | silver_franchise_registry |
| bronze_loans | silver_loans |

## Limits
Tested by switching the caller's own entitlements row. A separate non-admin identity test is not done yet. The Lakebase queue is not covered by Unity Catalog policies: it holds no borrower location, and regional restriction there would be an app-side rule (not built).

