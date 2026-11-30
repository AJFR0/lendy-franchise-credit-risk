# Evaluation protocol

Written 2026-11-29, before any model or extraction results were produced. Later changes are dated notes appended below; original results stay.

## Default model
- **Target:** loan charged off (`CHGOFF`) vs paid in full (`PIF`). Loans that are cancelled, undisbursed (`COMMIT`), exempt, or still open with no outcome are excluded from training and testing.
- **Timing rule:** features use only what was known at approval: loan terms, lender, NAICS, state, business type/age, and the brand's and industry's charge-off history computed only from loans approved, and outcomes observed, before the loan's approval date (with a 24-month outcome lag). No field recorded after approval (paid-in-full date, charge-off date/amount, status) is a feature.
- **FDD signals are not model features.** The FDDs available are recent filings and the outcome loans are older; using them would be look-ahead. FDD facts feed the franchise registry and a brand risk tier shown next to the score as forward-looking context.
- **Split:** out-of-time. Train on earlier approval years, test on the latest years with matured outcomes. Exact cut-off years fixed after profiling volumes, before training, and recorded here as a dated note.
- **Baseline:** rank loans by the brand's prior charge-off rate alone (falls back to industry rate for new brands).
- **Main measure:** share of charged-off dollars captured in the top-risk 10% of test loans (top-decile capture), with AUC and KS reported. 
- **No-claim rule:** if the model's top-decile capture on the test set is not higher than the baseline's, the README and deck say so and claim no model lift.
- **Explainability:** per-loan SHAP contributions; top three stored as reason codes on every scored row.

## FDD extraction
- **Check:** a fixed sample of documents × fields is verified by hand against the source text (value present and correct / wrong / missing). Accuracy = correct ÷ checked. The sample list is fixed before reading the model output.
- **Rule:** the extractor may return null; an invented value counts as wrong. Extracted facts carry the model name and prompt version.

## Reporting
Headline numbers are written to `evidence/HEADLINES.md` with what each is a share of, when measured, and whether measured or illustrative. Results on public SBA data are described as "in our test on public data", not as Lendy's results.

## Dated notes
- **2026-11-29 (before training):** after profiling volumes by approval year, the split is fixed as train = loans approved FY2010-FY2016, test = FY2017-FY2019, both restricted to resolved loans (paid in full or charged off). FY2020+ is not used for testing because most loans there have no outcome yet. Known limit: in the test years 66-81% of loans are resolved, so loans still open are missing from the measure.
- **2026-11-29 (before training):** risk bands are cut on the training-score distribution: High = top 10%, Medium = next 20%, Low = rest.
- **2026-11-29 (after run 1, model version 1):** run 1 reported test AUC 0.961 and 62.6% of charged-off dollars in the top decile (baseline 13.7%). That result is **withdrawn, not reported as a finding**. Cause: `TermInMonths` in the public file is the term as later revised, not the term at approval. Loans whose term is not a multiple of 12 months charge off at 28.8% versus 1.3% for the rest (training years), so the field encodes the outcome and breaks the timing rule above. Change: `term_months` removed from the features; nothing else changed (same split, same baseline, same measures). Run 2 results replace run 1 everywhere. Loan amount and interest rate are kept; the file may also carry revised amounts, which is stated as a limit.
- **2026-11-29 (extraction, before the second evaluation run):** the document AI changed from one `ai_query` call to `ai_parse_document` + `ai_extract` with a second reader, and the extraction is now also scored by MLflow LLM judges from a different model family (three guidelines: counts match the source, the right row was used, nothing invented). Rule kept from above: an invented value counts as wrong, and judges are not adjusted to raise a pass rate. One judge's task statement was corrected after its own rationales showed it was failing answers for containing the seven requested counts; the guideline text was not relaxed. Judge results per run are kept in `gold_extraction_eval_history`.
- **2026-11-29 (after 85 more filings were catalogued, model version 9 onward):** cataloguing more brands merged three duplicate spellings of brands already on the loan tape, which changed the brand-history features of about 560 loans. Split, baseline and measures are unchanged. The retrained model's test results moved: top-decile charge-off rate 28.5% to 26.6%, charged-off dollars captured 17.1% to 16.2% (baseline 15.5%), AUC 0.692 to 0.690. The corrected data and the lower numbers are the ones reported. The top tenth holds 1,324 loans, so its rate carries about two points of sampling error either way: read it as roughly twice the average.
- **2026-11-29 (still open):** the fixed-sample human check of extracted fields against the source documents described above has not been done. The automated checks and judges do not replace it; it is listed as pilot work.
