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
