# Raw data inventory

Generated 2026-11-30 01:39 UTC by tools/generate_evidence.py from the live workspace.

Proves the journey starts from raw public files in a Unity Catalog volume, and lists the real data problems the build has to handle.

## Sources (public only)
| Data | Source | Handling |
|---|---|---|
| Loan tape | SBA 7(a) FOIA loan-level files, data.sba.gov (FY2010-2019 and FY2020-present, as of 2026-09-30). US Government work, public domain. | Only franchise-coded rows are landed. Borrower name and street are removed before landing. A control file with the row count and dollar total per loan file lands with them. |
| FDD filings as PDF | Minnesota Department of Commerce CARDS registry: the Franchise Disclosure Documents franchisors file with the state, downloaded one at a time at a slow rate. | Parsed by `ai_parse_document`. The PDFs are not redistributed in this repo; `src/data/fdd_sources/` holds the download script and the source URL of every file. |
| FDD filings as text | Public research dataset of state FDD filings, already extracted to text (Hugging Face: yonathanarbel/Franchise_Disclosure_Documents). | Used as the second arrival path. Not redistributed; `src/data/fdd_manifest.csv` lists the files. |

## Files in the landing volume `/Volumes/lendy_catalog/main/landing`
| Folder | Files | What |
|---|---|---|
| loans/ | 2 | SBA loan CSVs |
| control/ | 1 | control totals for the loan files |
| fdd_pdf/ | 113 | FDD filings as PDF |
| fdd/ | 28 | FDD filings as text |
| fdd_manifest/ | 8 | catalogue rows: which brand each filing is filed under |

Rows landed per loan file (bronze_loans):
| file | rows |
|---|---|
| 7a_fy2010_2019.csv | 47444 |
| 7a_fy2020_present.csv | 48543 |

FDD filings catalogued, by source (bronze_fdd_manifest):
| source | filings |
|---|---|
| Minnesota CARDS registry | 111 |
| Minnesota.zip | 21 |
| Illinois.zip | 7 |
| Uploaded in the credit desk | 2 |

## Real problems in the raw data (found by the build, not planted)
| Issue | How it is handled | Evidence |
|---|---|---|
| Loan rows with a zero or missing term, or a charge-off without a date | Dropped from silver, kept in `quarantine_loans` with a reason | 02_data_quality.md |
| Free-text franchise names (several spellings and codes per brand) | Mapped to one brand in `silver_brand_map` | 02_data_quality.md |
| The public text dataset files some FDDs under the wrong brand | A brand check compares the franchisor named in the document with the catalogued brand; two mislabelled files are kept on purpose as a negative test | 02_data_quality.md |
| Marked-up (redline) filings run old and new numbers together | Checks catch it; only those filings are re-read by a frontier model | 05_ai_evaluation.md |
| The loan term in the public file is revised after approval | Not used as a model feature | 05_ai_evaluation.md |
| A few loan rows are identical on every key field | They share one `loan_id` and collapse to one row in the Lakebase queue | 07_lakebase.md |

