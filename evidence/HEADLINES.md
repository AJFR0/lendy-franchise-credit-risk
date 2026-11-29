# Headline figures

Generated 2026-11-29 21:17 UTC by tools/generate_evidence.py from the live workspace.

The only numbers used in the README and deck, each with what it is a share of and whether it is measured. Evidence = file number in evidence/. All measured figures are from public data, not Lendy's own book.

| Exact wording | Share of / scope | Status | Evidence |
|---|---|---|---|
| 9.9% of resolved franchise loans were charged off (4627 of 46859), $1043.2M | All resolved franchise-coded loans in the public SBA 7(a) files, FY2010-2026 | Measured | 03 |
| Loans in the riskiest 10% charged off at 28.5%, vs 12.5% for all test loans | 13239 resolved loans approved FY2017-2019 (held out) | Measured | 05 |
| The riskiest 10% of test loans held 17.1% of charged-off dollars, vs 15.4% ranking by brand history alone | Same test set | Measured | 05 |
| Model AUC 0.6922 vs baseline 0.6245 | Same test set | Measured | 05 |
| 241 pending loans worth $98.9M are in the High risk band (of 3257 pending, $2165.2M) | Loans approved but not yet disbursed in the public file | Measured | 03 |
| 16 pending loans worth $3.5M are for brands whose FDD puts them in the High disclosure-risk tier | Same pending loans | Measured | 03 |
| 56 FDD filings catalogued (28 real PDFs parsed by ai_parse_document: 3640 pages, 1887 tables); 52 accepted (15 after a second reading), 2 need review, 2 held back | Filings landed for the build | Measured | 02 |
| Independent LLM judges (databricks-gpt-5-4) on the extraction: counts_match_source 49/54 · nothing_invented 42/54 · right_row_used 49/54; on the 28 real PDFs, outlet counts match the source for 27 of 28 | Filings judged, one verdict per filing per judge | Measured | 05 |
| Loan files reconciled to source control totals: all | Loan files landed | Measured | 02 |
| Genie matched trusted SQL on 11 of 11 benchmark questions | Benchmark questions in src/genie/questions.json | Measured | 08 |
| Value figures in the deck (avoided losses, analyst hours) | Scenario assumptions stated next to each figure | Illustrative, not measured | deck/ |
