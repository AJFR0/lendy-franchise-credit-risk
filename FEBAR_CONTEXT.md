# FE Bar build context

## Purpose
A working prototype for **Lendy**, a fictional franchise lender (Banking), that reduces defaults on franchise loans.
Executive sponsor: Chief Risk Officer. Domain owner: Head of Credit.
Two intelligent steps: GenAI reads Franchise Disclosure Documents (FDDs) into a governed franchise registry; an explainable ML model scores each loan using borrower and brand signals.

## Non-negotiable rules
- One connected journey from RAW public data: Lakeflow ingest, Unity Catalog governance, Lakebase operational serving, ML + GenAI, a Genie Agent, a Databricks App. Each stage consumes the previous stage's output.
- The evaluator reads text only: at most 30 files, 9,000 characters per file, 90,000 in total. Every stage needs committed text evidence generated from the live workspace. Keep README and each evidence file under 9,000 characters, most important content first.
- Public or synthetic data only. No customer data, customer names or people's names anywhere. Borrower business names from public loan data are dropped or hashed.
- No tokens, passwords or connection strings printed, logged or committed.
- Narrative, decisions and numbers belong to the author, who rewrites drafted narrative in their own words. Decisions go in DECISIONS.md, the work log in BUILD_LOG.md.
- Evaluation rules are written in EVAL_PROTOCOL.md before results exist; later changes are dated notes.

## Engineering conventions
- Workspace: https://fe-sandbox-lendy.cloud.databricks.com, CLI profile `lendy` (`--profile lendy` on every command).
- Everything lives in Unity Catalog under `lendy_catalog.main`. Raw files land in volume `lendy_catalog.main.landing`.
- Deploy with a Declarative Automation Bundle (`databricks.yml`, `resources/*.yml`), one target, serverless compute.
- Pipelines in SQL (Lakeflow Spark Declarative Pipelines) unless Python is clearly better.
- Reruns are idempotent. Notebook tasks end with `dbutils.notebook.exit(json.dumps(summary))`.
- Every number in README or deck comes from `evidence/HEADLINES.md`: `tools/build_docs.py` renders README.md, the deck, the run sheet and the form answers from `evidence/headlines.json`. Edit the templates, not the rendered files.

## Definition of done per task
Code committed, deployed, run in the workspace, verified with a query or API call, and a line added to BUILD_LOG.md.
