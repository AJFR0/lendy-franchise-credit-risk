# Lendy: fewer franchise-loan defaults

**Outcome: Lendy's credit team sees, before funding, which franchise loans are most likely to be charged off, why, and what the franchise brand itself has disclosed. In our test on public data, the riskiest 10% of loans charged off at 26.6% against 12.5% for all loans, and 320 pending loans worth $146.3M were flagged for review before disbursement.**

- **Customer:** Lendy, a fictional franchise lender (Banking). Executive sponsor: Chief Risk Officer. Domain owner: Head of Credit.
- **Data:** public only. SBA 7(a) loan-level files (95,987 franchise loans, FY2010-2026) and real Franchise Disclosure Documents (FDDs): 113 PDFs filed with a state regulator and 28 text filings from a public research dataset. No customer data. Borrower names and addresses are removed before landing.
- **Every number here is in [`evidence/HEADLINES.md`](evidence/HEADLINES.md)** with its scope; this file is rendered from those values by `tools/build_docs.py`. Measured figures are from public data, not Lendy's own book.

## The business problem, and why now

- 9.9% of resolved franchise loans in the public data were charged off (4,627 of 46,859, $1.04B). Losses concentrate by brand: the worst lost 68.1% of its resolved loans.
- The warning is published. **Dickey's Barbecue Pit**: 30.2% of its resolved loans were charged off ($14.6M), and its own filed FDD shows 22.2% of franchised outlets leaving in 2024 (459 down to 377). An FDD runs 300+ pages, so it is rarely read per deal.
- SBA's SOP 50 10 8 (June 2025) reinstated the Franchise Directory and stricter underwriting, putting brand diligence back on the lender; SBA reported 7(a) early defaults rising from about 0.2% to 1.01% between 2022 and 2024.
- Declines need specific, documented reasons (ECOA / Regulation B), and models in credit decisions must be explainable.

## What it delivers

| Outcome | How it shows up | Proof |
|---|---|---|
| Risky loans flagged before funding | Default probability, risk band and three reasons on every loan; a ranked queue | `evidence/03`, `04`, `05` |
| Brand diligence in minutes | FDD facts in a franchise registry, each with its quoted source row, a confidence score and a risk tier | `evidence/04` |
| Decisions documented | Officers record approve / restructure / decline with a note; history kept; refreshes never overwrite; decisions flow back to Unity Catalog | `evidence/07` |
| Complete and controlled data | Loads reconciled to source totals; regional row filter and masked borrower location in the app and Genie | `evidence/02`, `06` |
| Questions in plain language | Genie Agent matched trusted SQL on 11 of 11 benchmark questions | `evidence/08` |

## Value

| For | KPI | From the data | Illustrative value (assumptions stated) |
|---|---|---|---|
| Chief Risk Officer | Franchise charge-offs | The flagged 10% of test loans held 16.2% of charged-off dollars (15.5% using brand history alone) | With $20M a year of franchise charge-offs [assumption] and half of flagged loans declined or restructured [assumption]: about $1.6M a year, before income given up on flagged loans that would have repaid |
| Chief Risk Officer | Decisions with documented reasons | Three reasons on every scored loan; a history row per decision | From a minority of declines [assumption] to all scored decisions |
| Head of Credit | Analyst hours per FDD review | 141 filings read and checked in the pipeline | 3 hours to 15 minutes [assumption] x 400 reviews a year [assumption]: about 1,100 hours |
| Head of Credit | Time to decision | Brand facts ready when the application arrives | 10 to 5 business days [assumption] |

## How it works: one connected journey

Raw files land in a Unity Catalog volume. A Lakeflow pipeline cleans and reconciles the loans and reads each FDD. A model scores every loan. Scores are governed in Unity Catalog, served to an underwriting queue in Lakebase, and reached through a Genie Agent and a Databricks App. One job runs it all (`evidence/09`).

| Stage | What it does here | Where |
|---|---|---|
| Lakeflow | Auto Loader ingests loan CSVs, FDD PDFs and text; expectations; quarantine with a reason; reconciliation to control totals (2 of 2 files, 10 rows quarantined); streaming tables so each filing is processed once | `src/pipeline/` |
| GenAI, in the pipeline | `ai_parse_document` on PDFs (14,690 pages, 7,609 tables); `ai_extract` with confidence and citations; an independent second reader; a brand check. 127 of 141 filings accepted, 12 need a person, 2 held back | `src/pipeline/03*`, `04*` |
| ML | LightGBM default model on point-in-time features, MLflow, Unity Catalog registry, SHAP reasons; MLflow LLM judges on the extraction | `src/ai/` |
| Unity Catalog | Entitlements table, row filter, column masks, tags, lineage; the app's own identity sees zero loans | `src/governance/` |
| Lakebase | Queue upserted from gold; human-owned columns preserved; history; decisions copied back to Delta | `src/serve/` |
| Genie Agent | Five governed gold tables, instructions, example SQL, eleven benchmarks | `src/genie/` |
| Databricks App | Portfolio, underwriting queue, franchise registry with FDD upload and a filing page (filed PDF, parsed tables, both readers), Ask Genie; governed queries run as the signed-in user | `src/app/` |

## Decisions and trade-offs

Full list in [`DECISIONS.md`](DECISIONS.md). The ones that shaped the build:

1. **Real public data over synthetic.** More defensible; its real problems became part of the story.
2. **Point-in-time model, FDD as context.** A recent FDD cannot fairly predict older loans, so FDD facts drive a transparent brand tier beside the score.
3. **Platform-native document AI, two readers.** `ai_parse_document` and `ai_extract` first; a frontier model from another family reads the outlet table again; auto-accept only when both agree.
4. **AI extracts, people decide.** Facts with a quoted row and a confidence score; the tier is a rule; the decision is a person's.
5. **Upsert job over a synced table for Lakebase**, so human-owned columns survive refreshes.
6. **Policies on the consumption tables only; app queries run as the signed-in user.**
7. **Not built on purpose:** a real-time scoring endpoint and FDD facts as model inputs. Also not done: a non-admin identity test and fair-lending tests.

## How AI tools were used

- **Tools:** Isaac (Claude Code) as pair engineer with Databricks agent skills; the Databricks CLI; AI Functions and foundation models; MLflow GenAI evaluation.
- **Workflow:** plan first; checkpoints where I chose the KPIs, data, model design and app stack; evaluation rules written to `EVAL_PROTOCOL.md` before results; small steps, each deployed and checked by a query. Everything tried is in [`BUILD_LOG.md`](BUILD_LOG.md).
- **Keeping the AI honest:** evidence, this README and the deck are generated from live queries; every headline has a scope; unverified things are labelled (the file-arrival trigger is configured but did not fire in the sandbox).
- **Iteration 1, a result withdrawn:** the first model scored AUC 0.961. Implausible, so it was challenged: the public file's loan term is revised after approval. Removed; the reported result is AUC 0.6897 against 0.6267.
- **Iteration 2, the AI caught bad source data:** extracted outlet numbers looked wrong for known brands. The model was right: eleven text files were catalogued under the wrong brand. A brand check now holds such filings back.
- **Iteration 3, judges changed the design:** MLflow judges from another model family found errors arithmetic could not see (swapped categories) in accepted filings. A second reader was added for every filing; counts matching the source rose from 41 of 51 to 125 of 136 (103 of 110 on the real PDFs). One judge was itself wrong because of my task wording; I fixed the wording, not the guideline.

## Limits

Public data, resolved loans only; recent years are still maturing. The model's lift over brand history alone is modest on public fields. FDD facts are context, not a tested forecast. Marked-up (redline) filings remain the weak spot, and LLM-judge verdicts move by a filing or two between runs. Value figures are illustrative.

## Run it

```
python3 src/data/land_public_data.py --sba-dir <csvs> --fdd-dir <txt> --manifest src/data/fdd_manifest.csv --pdf-dir <pdfs> --pdf-manifest src/data/fdd_pdf_manifest.csv --out <dir>
databricks fs cp -r <dir> dbfs:/Volumes/lendy_catalog/main/landing --overwrite --profile lendy
databricks bundle deploy --profile lendy && databricks bundle run lendy_cycle --profile lendy
(cd src/app && databricks apps deploy --profile lendy)
python3 tools/generate_evidence.py && python3 tools/build_docs.py && python3 tools/make_submission_folder.py
```
