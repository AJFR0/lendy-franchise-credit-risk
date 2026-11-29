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
