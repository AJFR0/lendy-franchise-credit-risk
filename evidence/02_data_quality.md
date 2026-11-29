# Data quality

Generated 2026-11-29 18:21 UTC by tools/generate_evidence.py from the live workspace.

Proves bad records are caught and kept with a reason, every landed loan is accounted for, and unverified FDD filings are held back.

## Loan rows rejected, with the reason (quarantine_loans)
| quarantine_reason | rows | approved_amount |
|---|---|---|
| missing_or_zero_term | 7 | 793000.0 |
| chargeoff_without_date | 3 | 1217100.0 |

Loans in vs out: | landed | clean | quarantined | unaccounted |
|---|---|---|---|
| 95987 | 95977 | 10 | 0 |

## Warn-level checks on clean loans
| missing_industry_code | implausible_rate | clean_loans |
|---|---|---|
| 1 | 0 | 95977 |

## FDD filings: was each Item found in the document?
| filings | item3_litigation | item5_fees | item6_other_fees | item7_investment | item19_performance | item20_outlets |
|---|---|---|---|---|---|---|
| 28 | 28 | 28 | 28 | 28 | 28 | 28 |

## Brand check: does the document belong to the brand it was catalogued under?
| brand_verified | filings |
|---|---|
| true | 26 |
| false | 2 |

Filings held back (never reach gold):
| catalogued_as | document_says | file_name |
|---|---|---|
| Orangetheory Fitness | Christian Brothers Automotive Corporation | 2017_OrangeTheory_Unit_7402_Redline_FDD_pdf.txt |
| Servpro | Prime I.V. Hydration & Wellness, Inc. | 2016_SERVPRO_7678_2016_Blackline_FDD_pdf.txt |

## Do the extracted outlet numbers add up? (start + opened - exits = end, within 1)
| filings_with_outlet_counts | reconcile | model_errors |
|---|---|---|
| 26 | 24 | 0 |

## Franchise names on the loan tape mapped to brands
| raw_names | brands | names_mapped_to_an_fdd_brand |
|---|---|---|
| 6513 | 5730 | 61 |

