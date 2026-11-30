# Data quality and completeness

Generated 2026-11-30 01:39 UTC by tools/generate_evidence.py from the live workspace.

Proves the load is reconciled to source control totals, bad records are kept with a reason, and FDD filings that fail a check are held out of gold.

## Completeness: does what landed match what the source said it sent? (gold_load_reconciliation)
| file_name | expected_rows | landed_rows | clean_rows | quarantined_rows | expected_usd | landed_usd | status |
|---|---|---|---|---|---|---|---|
| 7a_fy2010_2019.csv | 47444 | 47444 | 47435 | 9 | 30595990200 | 30595990200 | RECONCILED |
| 7a_fy2020_present.csv | 48543 | 48543 | 48542 | 1 | 38778948900 | 38778948900 | RECONCILED |

## Loan rows rejected, with the reason (quarantine_loans)
| quarantine_reason | rows | approved_usd |
|---|---|---|
| missing_or_zero_term | 7 | 793000 |
| chargeoff_without_date | 3 | 1217100 |

Warn-level checks on clean loans: | missing_industry_code | implausible_rate | clean_loans |
|---|---|---|
| 1 | 0 | 95977 |

## FDD filings: parsed, and was each Item found?
| source_format | filings | pages_parsed | tables_found | parse_errors | item5 | item6 | item7 | item19 | item20 |
|---|---|---|---|---|---|---|---|---|---|
| pdf | 113 | 14690 | 7609 | 3 | 111 | 111 | 110 | 110 | 110 |
| text | 28 |  |  | 0 | 28 | 28 | 28 | 28 | 28 |

## What happened to each catalogued filing (silver_franchise_registry.review_status)
| source_format | review_status | filings |
|---|---|---|
| pdf | ACCEPTED_AFTER_RECHECK | 16 |
| pdf | AUTO_ACCEPTED | 87 |
| pdf | NEEDS_REVIEW | 10 |
| text | ACCEPTED_AFTER_RECHECK | 11 |
| text | AUTO_ACCEPTED | 13 |
| text | HELD_BACK | 2 |
| text | NEEDS_REVIEW | 2 |

Two independent readers read Item 20 of every filing: `ai_extract` and a frontier model from another family. AUTO_ACCEPTED = both agree on every outlet count and the counts add up. ACCEPTED_AFTER_RECHECK = they differ and the reading that adds up is used, or they agree on the totals and differ only in how exits are split. NEEDS_REVIEW = no reading can be trusted. HELD_BACK = the document does not belong to the catalogued brand. Only accepted filings reach gold.

Filings that need a person (14 in all; up to 6 listed):
| catalogued_as | fmt | review_status | why |
|---|---|---|---|
| Orangetheory Fitness | text | HELD_BACK | document names Christian Brothers Automotive Corporation, catalogued as Orangetheory Fitness; first reading does not add |
| Servpro | text | HELD_BACK | document names Prime I.V. Hydration & Wellness, Inc., catalogued as Servpro; two readers agree and the counts add up |
| Culver's | pdf | NEEDS_REVIEW | neither reading adds up |
| Domino's Pizza | text | NEEDS_REVIEW | neither reading adds up |
| Firehouse Subs | text | NEEDS_REVIEW | neither reading adds up |
| JETSET Pilates | pdf | NEEDS_REVIEW | neither reading adds up |

## Franchise names on the loan tape mapped to brands
| raw_names | brands | names_mapped_to_a_catalogued_brand |
|---|---|---|
| 6513 | 5714 | 229 |

