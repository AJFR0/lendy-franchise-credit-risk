# Lakeflow pipeline run

Generated 2026-11-30 01:39 UTC by tools/generate_evidence.py from the live workspace.

Proves the Lakeflow pipeline ran in the workspace: row counts per table, incremental processing per update, and expectation results from its event log.

Pipeline `lendy-franchise-credit-pipeline` (Lakeflow Spark Declarative Pipelines, serverless, id `2f0d60bb-4e14-4ca3-93e5-af0e0f311daa`). Latest update `2983ac8b-2c99-45dc-818c-7d864b4191f5`: **COMPLETED**.

## Rows per table after the run
| table_name | rows |
|---|---|
| bronze_loans | 95987 |
| bronze_loan_control | 2 |
| bronze_fdd_pdfs | 113 |
| bronze_fdd_docs | 28 |
| bronze_fdd_manifest | 141 |
| silver_loans | 95977 |
| quarantine_loans | 10 |
| silver_fdd_parsed | 113 |
| silver_fdd_text | 141 |
| silver_fdd_items | 141 |
| silver_fdd_facts | 141 |
| silver_fdd_second_reading | 138 |
| silver_franchise_registry | 141 |
| silver_brand_map | 6513 |
| gold_franchise_risk_profile | 5561 |
| gold_loan_features | 86262 |
| gold_portfolio_summary | 1365 |
| gold_load_reconciliation | 2 |
| gold_data_health | 1 |

## Incremental: each update only processes what is new (last five updates, from the event log)
Auto Loader and streaming tables mean a loan file or an FDD is ingested, parsed and extracted once. An update with no new files writes 0 rows; a new FDD costs one parse.
| update_started | update_id | loan_rows_ingested | pdfs_parsed | filings_extracted | second_readings |
|---|---|---|---|---|---|
| 11-30 01:34 | 2983ac | 0 | 0 | 0 | 0 |
| 11-30 01:33 | 6e3c18 | 0 | 0 | 0 | 0 |
| 11-30 01:14 | f19774 | 0 | 32 | 32 | 31 |
| 11-30 00:49 | 9a28c0 | 0 | 53 | 53 | 51 |
| 11-29 20:59 | 4c6f08 | 0 | 0 | 0 | 0 |

## Expectation results for the latest update (from the event log)
Streaming tables count only rows that arrived in this update.
| dataset | expectation | passed | failed |
|---|---|---|---|
| gold_load_reconciliation | all_files_reconciled | 2 | 0 |
| silver_franchise_registry | document_matches_expected_brand | 139 | 2 |
| silver_franchise_registry | extraction_succeeded | 141 | 0 |
| silver_franchise_registry | outlet_counts_usable | 129 | 12 |

Source: `src/pipeline/01_bronze.sql`, `02_silver_loans.sql`, `03_fdd_parse.sql`, `03b_fdd_items.py`, `04a_fdd_extract.sql`, `04b_franchise_registry.sql`, `05_gold.sql`, `06_reconciliation.sql`; resource `resources/lendy.pipeline.yml`.

