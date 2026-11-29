# Build log

| When (UTC) | What | Result |
|---|---|---|
| 2026-11-29 | Planned the build with an AI coding agent (Isaac / Claude Code): read the FE Bar FAQ, field guide and prompt pack; chose a three-checkpoint flow instead of running the 17 prompts verbatim | Plan approved |
| 2026-11-29 | Workspace recon (read-only): `lendy_catalog.main` empty, one serverless SQL warehouse, no pipelines, apps or Lakebase projects, foundation model endpoints available | Clean starting point |
| 2026-11-29 | Landed public data: 95,987 franchise-coded SBA 7(a) loans (2 files) + FDD text filings + manifest into the UC volume | Volume populated |
| 2026-11-29 | Pipeline v1: bronze (Auto Loader) → silver loans with expectations and quarantine | 10 real rows quarantined (7 zero/missing term, 3 charge-offs without a date) |
| 2026-11-29 | First pipeline run failed: a `.gitkeep` placeholder in the pipeline folder is not a valid source file | Removed; rerun green |
| 2026-11-29 | FDD section locator v1 (first line-start "ITEM 20") matched cover-page boilerplate, not the Item body: 0 of 18 real bodies | Rewrote to anchor on the official Item titles and the distance to the next Item: 16 of 18 bodies found |
| 2026-11-29 | UDF failed in the pipeline: workers could not import a helper module | Moved the logic inside the UDF |
| 2026-11-29 | Extraction results looked wrong (a 2017 filing reporting 2021 outlets). Checked the source text: the model was right, the dataset was wrong. All 11 Minnesota files were catalogued under the wrong brand (the "Orangetheory" file is another franchisor's FDD) | Re-selected filings by document content, added a `brand_verified` gate (franchisor named in the document must match the catalogued brand), kept 2 mislabeled files as a real negative test: 26 of 28 verified, 2 flagged |
| 2026-11-29 | Model run 1: test AUC 0.961, top-decile capture 62.6% vs baseline 13.7%. Too good for a default model at approval, so the result was challenged instead of reported | Found the leak: the public file's loan term is revised after approval (odd-length terms charge off at 28.8% vs 1.3%). Removed `term_months`, recorded a dated note in EVAL_PROTOCOL.md, retrained |
| 2026-11-29 | Governance task failed: the workspace enforces a governed tag policy and rejected a free-text sensitivity value | Used the governed value `PII.Geo` |
| 2026-11-29 | Lakebase project `lendy-underwriting` + sync task: 3,257 pending loans scored, 3,244 queue rows (13 source rows share a loan key with another row and collapse into one) | Queue live; duplicate-key rows listed as a known limit |
| 2026-11-29 | Genie Agent created from a reproducible definition; 8 benchmark questions with trusted SQL | 6 exact matches, 2 returned the same rates as percentages (instructions tell Genie to show percentages); comparison updated to recognise that and label it |
| 2026-11-29 | App (AppKit): four screens, governed queries run as the signed-in user, decisions written to Lakebase | First deploy failed: the build describes each query as the app's service principal, which had no catalog access. Granted it minimal access; with no entitlements row the row filter returns it zero loans |
| 2026-11-29 | Evidence pack generated from the live workspace by `tools/generate_evidence.py` (SQL results, pipeline event log, job run outputs, Genie Conversation API, Lakebase) | 12 files, each under 9,000 characters |
| 2026-11-29 | Reason text showed "nan" for a blank business age | Now "not recorded"; final full job run and evidence regenerated |
| 2026-11-29 | Deck written from HEADLINES.md and rendered to PDF; each page checked as an image | 12 slides, no overflow |
