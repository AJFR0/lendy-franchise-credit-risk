# Decisions and trade-offs

[YOUR WORDS] Each entry: decision, options considered, why.

1. **Lean pass first, then iterate.** Options: full-scope build vs. a complete connected build at the pass bar with a list of deferred items. Chosen: lean first, because resubmissions are unlimited and feedback is fast.
2. **Public repo on a personal GitHub account.** Options: personal public, work EMU private. Chosen: personal public so the evaluator can read it without extra setup.
3. **Buyer KPIs.** Options: loss only; loss + speed + defensibility; integration/explainability as KPIs. Chosen: charge-off rate and documented reasons for the CRO, time-to-decision and FDD review hours for the Head of Credit; integration and explainability are the technical stakeholder's criteria.
4. **Loan data: real public SBA 7(a) loans.** Options: synthetic with planted findings; real public data; hybrid. Chosen: real outcomes and real brands are more defensible than invented ones; borrower names and addresses are dropped at ingest.
5. **Point-in-time model, FDD as context.** Options: FDD features inside the model; point-in-time model with FDD-derived brand tier beside it; scorecard. Chosen: recent FDDs cannot fairly predict older loans, so the model uses only what was known at approval and FDD facts are shown as forward-looking brand context.
6. **Gradient boosting with SHAP reason codes** over a points scorecard: better ranking, and reasons are stored per loan.
7. **AppKit app** over Python/Streamlit: built-in Lakebase and Genie integration and on-behalf-of-user auth.
8. **FDD files are not redistributed.** The repo commits a download script, a manifest and extracted facts, because the documents are the franchisors' copyrighted filings.
