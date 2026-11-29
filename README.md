# Lendy: fewer franchise-loan defaults

**Outcome: Lendy's credit team sees, before funding, which franchise loans are most likely to be charged off and why. In our test on public SBA data, the riskiest 10% of loans charged off at 26.4%, more than twice the 12.5% average, and 214 pending loans worth $92.6M were flagged for review before disbursement.**

- **Customer:** Lendy, a fictional franchise lender (Banking). Executive sponsor: Chief Risk Officer. Domain owner: Head of Credit.
- **Data:** public only. SBA 7(a) loan-level files (95,987 franchise loans, FY2010-2026) and real Franchise Disclosure Documents (FDDs) filed with state regulators. No customer data. Borrower names and street addresses are removed before landing.
- **Every number is in [`evidence/HEADLINES.md`](evidence/HEADLINES.md)** with its scope. Measured figures are from public SBA data, not Lendy's own book.

## The business problem, and why now

- 9.9% of resolved franchise loans in the public data were charged off (4,627 of 46,859, $1.04B). Individual brands run far higher: one brand lost 68% of its resolved loans.
- The signals are published every year in each brand's FDD (outlet closures, terminations, litigation, fees), but an FDD is 200+ pages and is rarely read per deal.
- SBA's SOP 50 10 8 (June 2025) reinstated the Franchise Directory and stricter underwriting, putting brand diligence back on the lender.
- SBA's own risk analysis showed 7(a) early defaults rising from about 0.2% to 1.01% between 2022 and 2024.
- Declines need specific, documented reasons (ECOA / Regulation B), and models in credit decisions must be explainable.

## What it delivers

| Outcome | How it shows up | Proof |
|---|---|---|
| Risky loans are flagged before funding | Default probability, risk band and three reasons on every loan; a ranked underwriting queue | `evidence/04_ai_output.md`, `05_ai_evaluation.md` |
| Brand diligence in minutes | FDD facts extracted into a franchise registry with the quoted source row and a risk tier | `evidence/04_ai_output.md` |
| Decisions are documented | Officers record decision and notes; history kept; refreshes never overwrite them | `evidence/07_lakebase.md` |
| Access is controlled | Regional row filter and masked borrower location, enforced in the app and Genie | `evidence/06_governance.md` |
| Questions answered in plain language | Genie Agent matched trusted SQL on 8 of 8 benchmark questions | `evidence/08_genie.md` |

## Value

| For | KPI | From the data | Illustrative value (assumptions stated) |
|---|---|---|---|
| Chief Risk Officer | Franchise charge-offs | The riskiest 10% of test loans held 15.7% of charged-off dollars (13.7% using brand history alone) | If Lendy charges off $20M a year on franchise loans [assumption] and declines or restructures half of the flagged decile [assumption], about $1.6M a year is avoided, before the income given up on flagged loans that would have repaid |
| Chief Risk Officer | Decisions with documented reasons | Every scored loan carries three reasons; every decision writes a history row | From a minority of declines today [assumption] to all scored decisions |
| Head of Credit | Analyst hours per FDD review | 26 filings parsed and checked automatically in one pipeline run | 3 hours to 15 minutes per review [assumption] x 400 reviews a year [assumption] = about 1,100 hours |
| Head of Credit | Time to decision | Brand facts are ready when the application arrives | 10 to 5 business days [assumption] |

## How it works: one connected journey

Raw public files land in a Unity Catalog volume. A Lakeflow pipeline cleans the loans and has a foundation model read each FDD. A model scores every loan. Scores are governed in Unity Catalog, served to an underwriting queue in Lakebase, and reached by people through a Genie Agent and a Databricks App. One job runs it all (`evidence/09_orchestration.md`).

| Stage | What it does here | Where |
|---|---|---|
| Lakeflow | Auto Loader ingests loan CSVs and FDD text; expectations drop bad rows into a quarantine table with a reason; gold tables | `src/pipeline/`, `resources/lendy.pipeline.yml` |
| GenAI (in the pipeline) | `ai_query` with a JSON schema extracts outlet counts, investment, fees, litigation from located FDD Items; a brand check holds back mislabelled filings | `src/pipeline/03_fdd_sections_table.py`, `04_franchise_registry.sql` |
| ML | LightGBM default model on point-in-time features, MLflow, registered in Unity Catalog, top-3 SHAP reasons per loan | `src/ai/train_and_score.py` |
| Unity Catalog | Entitlements table, row filter, column masks, comments, tags, lineage | `src/governance/governance.sql` |
| Lakebase | Underwriting queue upserted from gold; human-owned columns preserved; history table | `src/serve/sync_underwriting_queue.py` |
| Genie Agent | Three governed gold tables, instructions, example SQL, eight benchmarks | `src/genie/` |
| Databricks App | Portfolio, underwriting queue with decisions, franchise registry, Ask Genie; governed queries run as the signed-in user | `src/app/` |

## Decisions and trade-offs

Full list in [`DECISIONS.md`](DECISIONS.md). The ones that shaped the build:

1. **Real public data over synthetic.** Real defaults and real brands are more defensible; the price is real data problems, which became part of the story.
2. **Point-in-time model, FDD as context.** A recent FDD cannot fairly predict older loans, so FDD facts drive a transparent brand tier shown beside the score instead of feeding the model.
3. **Gradient boosting with stored reasons over a scorecard.** Better ranking, and the reasons are on every row for the adverse-action record.
4. **AI extracts, people decide.** The model returns facts with a quoted row; the tier is a rule; the funding decision is a person's.
5. **Quality gate over coverage.** Filings that do not match their catalogued brand are held back.
6. **Upsert job over a synced table for Lakebase**, because the queue needs human-owned columns that survive refreshes.
7. **Policies on the consumption table only**, so pipeline results never depend on who ran it.
8. **App queries run as the signed-in user**; the app's own identity sees zero loans.
9. **Lean first.** Deferred: source-to-landed control totals, LLM judges on the extraction, a real-time scoring endpoint, a non-admin identity test, fair-lending tests.

## How AI tools were used

- **Tools:** Isaac (Claude Code) as pair engineer with Databricks agent skills for pipelines, bundles, Lakebase, Genie and Apps; the Databricks CLI; foundation models through `ai_query`.
- **Workflow:** plan first, three decision checkpoints where I chose the KPIs, the data, the model design and the app stack; then small steps, each deployed and verified with a query before the next. Evaluation rules were written to `EVAL_PROTOCOL.md` before any result existed. Everything attempted is in [`BUILD_LOG.md`](BUILD_LOG.md).
- **Practices that kept the AI honest:** evidence is generated from live queries by `tools/generate_evidence.py`, never typed; every headline number has a scope and a status; the model may answer null; unverified results are not reported.
- **Iteration 1, a result we withdrew:** the first model scored AUC 0.961 and put 62.6% of charged-off dollars in the top decile. That is implausible at approval time, so it was challenged. The public file's loan term is revised after approval (odd-length terms charge off at 28.8% versus 1.3%). The field was removed; the reported result is AUC 0.686 and 15.7%, against a baseline of 0.606 and 13.7%.
- **Iteration 2, the AI caught bad source data:** extracted outlet numbers looked wrong for well-known brands. The model was right and the catalogue was wrong: eleven files in the public FDD dataset were filed under another brand's name. Filings were re-selected by content and a brand check was added to the pipeline: 26 of 28 verified, 2 held back.
- **Iteration 3:** the first FDD section locator matched cover-page boilerplate (0 of 18 Item 20 bodies); anchoring on the official Item titles found Item 20 in all 28 filings of the final set.

## Limits

Results are from public SBA data on resolved loans only; recent years are still maturing. FDDs are mostly newer than the loans, so the brand tier is context, not a tested forecast. Value figures are illustrative. A human field-by-field check of the extraction and fair-lending testing are pilot work.

## Run it

```
python3 src/data/land_public_data.py --sba-dir <sba csvs> --fdd-dir <fdd txt> --manifest src/data/fdd_manifest.csv --out <dir>
databricks fs cp -r <dir> dbfs:/Volumes/lendy_catalog/main/landing --overwrite --profile lendy
databricks bundle deploy --profile lendy && databricks bundle run lendy_cycle --profile lendy
(cd src/app && databricks apps deploy --profile lendy)
python3 tools/generate_evidence.py && python3 tools/make_submission_folder.py
```
