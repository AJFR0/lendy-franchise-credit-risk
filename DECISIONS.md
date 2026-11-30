# Decisions and trade-offs

Each entry: the decision, the options considered, and why.

1. **Lean pass first, then iterate.** Options: full-scope build vs. a complete connected build at the pass bar with a list of deferred items. Chosen: lean first, because resubmissions are unlimited and feedback is fast.
2. **Public repo on a personal GitHub account.** Options: personal public, work EMU private. Chosen: personal public so the evaluator can read it without extra setup.
3. **Buyer KPIs.** Options: loss only; loss + speed + defensibility; integration/explainability as KPIs. Chosen: charge-off rate and documented reasons for the CRO, time-to-decision and FDD review hours for the Head of Credit; integration and explainability are the technical stakeholder's criteria.
4. **Loan data: real public SBA 7(a) loans.** Options: synthetic with planted findings; real public data; hybrid. Chosen: real outcomes and real brands are more defensible than invented ones; borrower names and addresses are dropped at ingest.
5. **Point-in-time model, FDD as context.** Options: FDD features inside the model; point-in-time model with FDD-derived brand tier beside it; scorecard. Chosen: recent FDDs cannot fairly predict older loans, so the model uses only what was known at approval and FDD facts are shown as forward-looking brand context.
6. **Gradient boosting with SHAP reason codes** over a points scorecard: better ranking, and reasons are stored per loan.
7. **AppKit app** over Python/Streamlit: built-in Lakebase and Genie integration and on-behalf-of-user auth.
8. **FDD files are not redistributed.** The repo commits a download script, a manifest and extracted facts, because the documents are the franchisors' copyrighted filings.
9. **AI extracts, people decide.** The foundation model reads the FDD and returns facts with a quoted row; it does not rate the brand or the loan. The risk tier is a transparent rule on those facts, and the funding decision is recorded by a credit officer.
10. **Quality gate over coverage.** Filings whose document does not match the catalogued brand are held back rather than used, even though that removes brands from the registry.
11. **Withdrew a result that looked too good.** The first model run (AUC 0.96) used a field that is revised after approval. It was removed and the lower, defensible result is the one reported.
12. **Upsert job instead of a synced table for Lakebase.** A synced table is read-only in Postgres; the queue needs human-owned columns that survive every refresh, so a job task upserts only the machine-owned columns.
13. **Policies on the consumption table only.** The row filter and masks sit on `gold_loan_scores`, not on tables the pipeline or model read, so results never depend on who ran the pipeline.
14. **App runs governed queries as the signed-in user.** The app's own identity has no entitlements row and sees zero loans.
15. **Platform-native document AI first.** `ai_parse_document` reads filed PDFs and `ai_extract` returns typed facts with a confidence score and a citation per field. Considered: one `ai_query` call to a frontier model for everything (the first build). Chosen because the native functions need no prompt or endpoint to maintain and give confidence and citations for a review queue.
16. **Two readers, and a person where they disagree.** On marked-up text filings the native extractor added up less often than a frontier model, and the judges later found errors arithmetic alone cannot see (swapped categories). So a frontier model from another family reads Item 20 of every filing as a second reader: both agree and add up, auto-accepted; they differ, the reading that adds up is used and flagged; neither adds up, a person looks. It costs one small extra call per filing, once.
17. **Two arrival paths, one registry.** Real PDFs from a state registry and pre-extracted text from a research dataset feed the same tables. Streaming tables mean each filing is parsed and extracted once; a new FDD costs one parse.
18. **A new filing should start the job by itself.** A file-arrival trigger is configured on the catalogue folder, and the catalogue row lands last so a run would start only when a drop is complete. In this sandbox the trigger had not fired when the evidence was generated, so arrival runs were started by hand; that part is not verified.
19. **Reconcile before use.** Each loan file arrives with control totals; the pipeline compares rows and dollars landed, loaded and quarantined, and gives one verdict per file.
20. **Tolerance proportional to system size.** A 20,000-outlet franchisor's own Item 20 row can be off by a handful of outlets. The arithmetic check allows 1 outlet or 0.25% of the system, and says so in the review reasons.
21. **Judges from another model family, not tuned to pass.** MLflow LLM judges score the extraction; failures are published with the judge's reason.
22. **Decisions flow back to Unity Catalog** without the officer's identity, so Genie can answer "what did we decline?" under the same row filter.
23. **Raw files stay closed, with one read.** The app can add a filing and show one filed PDF by name beside the facts read from it; it cannot list, change or read anything else in the volume. The pipeline holds back a document that does not name the brand it was uploaded under.
24. **Not built, on purpose:** a real-time scoring endpoint (batch scoring matches a daily credit committee; the pilot adds one if the origination system needs it) and FDD facts as model inputs (the filings are newer than the resolved loans).
