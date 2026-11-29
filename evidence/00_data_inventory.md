# Raw data inventory

Generated 2026-11-29 18:10 UTC by tools/generate_evidence.py from the live workspace.

Proves the journey starts from raw public files in a Unity Catalog volume, and lists the real data issues the build has to handle.

## Sources
| Data | Source | Licence / handling |
|---|---|---|
| Loan tape | SBA 7(a) FOIA loan-level data, data.sba.gov (FY2010-2019 and FY2020-present files, as of 2026-09-30) | US Government work, public domain. Only franchise-coded rows are landed; borrower name and street are removed before landing. |
| Franchise Disclosure Documents | Public research dataset of state FDD filings (Hugging Face: yonathanarbel/Franchise_Disclosure_Documents), text form | Documents are the franchisors' filings and are not redistributed in this repo. `src/data/fdd_manifest.csv` lists which files are used; `src/data/land_public_data.py` prepares them. |

## Files in the landing volume `/Volumes/lendy_catalog/main/landing`
- loans/7a_fy2010_2019.csv
- loans/7a_fy2020_present.csv

Rows landed per loan file (bronze_loans):
| file | rows |
|---|---|
| 7a_fy2010_2019.csv | 47444 |
| 7a_fy2020_present.csv | 48543 |

FDD filings landed, by source archive (bronze_fdd_manifest):
| source_archive | filings |
|---|---|
| Illinois.zip | 7 |
| Minnesota.zip | 21 |

## Known issues in the raw data (found by the build, not planted)
| Issue | How it is handled | Where it shows |
|---|---|---|
| Loan rows with a zero or missing term, or a charge-off without a date | Dropped from silver, kept in `quarantine_loans` with a reason | 02_data_quality.md |
| Free-text franchise names (several spellings and codes per brand) | Mapped to one brand in `silver_brand_map` | 03_business_results.md |
| The public FDD dataset catalogues some files under the wrong brand | `brand_verified` gate compares the franchisor named in the document with the catalogued brand; two mislabelled files are kept on purpose as a negative test | 02_data_quality.md |
| The loan term in the public file is revised after approval | Not used as a model feature (EVAL_PROTOCOL.md dated note) | 05_ai_evaluation.md |
| A few loan rows are identical on every key field | They share one `loan_id` and collapse to one row in the Lakebase queue | 07_lakebase.md |

