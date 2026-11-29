# Lakeflow pipeline run

Generated 2026-11-29 18:21 UTC by tools/generate_evidence.py from the live workspace.

Proves the Lakeflow Spark Declarative Pipeline ran in the workspace, with row counts per table and expectation results from its event log.

Pipeline `lendy-franchise-credit-pipeline` (serverless, id `2f0d60bb-4e14-4ca3-93e5-af0e0f311daa`), latest update `4e0870c8-efbe-438f-b1fd-313cda388ed5`: **COMPLETED** (created 2026-11-29T18:17:30.690Z).

## Rows per table after the run
| table_name | rows |
|---|---|
| bronze_loans | 95987 |
| bronze_fdd_docs | 28 |
| bronze_fdd_manifest | 28 |
| silver_loans | 95977 |
| quarantine_loans | 10 |
| silver_fdd_sections | 28 |
| silver_fdd_extracted | 28 |
| silver_franchise_registry | 28 |
| silver_brand_map | 6513 |
| gold_franchise_risk_profile | 5576 |
| gold_loan_features | 86262 |
| gold_portfolio_summary | 1365 |

## Expectation results recorded in the pipeline event log for this update
Streaming tables only count rows that arrived in this update, so loan expectations show 0 when no new file landed.
| dataset | expectation | passed | failed |
|---|---|---|---|
| lendy_catalog.main.silver_fdd_sections | item20_found | 28 | 0 |
| lendy_catalog.main.silver_fdd_sections | item7_found | 28 | 0 |
| lendy_catalog.main.silver_franchise_registry | document_matches_expected_brand | 26 | 2 |
| lendy_catalog.main.silver_franchise_registry | extraction_succeeded | 28 | 0 |
| lendy_catalog.main.silver_franchise_registry | outlets_reconcile | 26 | 2 |

Source files: `src/pipeline/01_bronze.sql`, `02_silver_loans.sql`, `03_fdd_sections_table.py`, `04_franchise_registry.sql`, `05_gold.sql`; resource `resources/lendy.pipeline.yml`.

