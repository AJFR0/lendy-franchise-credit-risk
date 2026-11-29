# Use case: fewer franchise-loan defaults at Lendy

Status: draft for author review. Sections marked [YOUR WORDS] are to be rewritten by the author. [ASSUMPTION] = illustrative figure to be replaced with the customer's own. [CHECK] = to be verified before it goes in the deck.

## 1. One-line outcome
[YOUR WORDS] Lendy's credit team sees, for every franchise loan application, a default probability with its reasons and the brand's disclosed health, so the riskiest applications are declined, repriced or restructured before funding, cutting franchise charge-offs by a target of 15-20% [ASSUMPTION] and FDD review time from hours to minutes.

## 2. The problem, in the customer's words
[YOUR WORDS]
- "Our franchise book charges off more than the rest of the small-business portfolio and we find out which brands are in trouble after the loans go bad."
- "Each brand publishes a 200+ page Franchise Disclosure Document every year. Nobody has time to read them, so store closures, litigation and franchisee turnover never reach the credit memo."
- "When we decline, we need the reasons in writing. Today they live in an analyst's head."
- Quantified pain: figure to be taken from the build's own run on public SBA 7(a) data (franchise charge-off rate and dollars), recorded in `evidence/HEADLINES.md`.

## 3. Why now
- Franchise lending rules tightened: SBA reinstated franchise eligibility review / the Franchise Directory in its 2025 SOP update, putting brand-level diligence back on the lender [CHECK].
- Small-business credit losses have risen with higher rates since 2023; 7(a) charge-offs are up and lenders are being asked to explain underwriting quality [CHECK].
- Adverse-action rules (ECOA / Regulation B) require specific reasons for a decline, and model risk guidance expects documented, explainable models [CHECK].
- Peers and fintech lenders already use automated document extraction and scoring to decide in days, not weeks [CHECK].

## 4. Personas
| | Chief Risk Officer (executive sponsor) | Head of Credit (domain owner) |
|---|---|---|
| Reports upward | Portfolio loss rate and risk appetite to the board risk committee; exam readiness | Decision turnaround, approval quality, team capacity |
| KPI owned | Franchise charge-off rate / net credit losses; share of decisions with documented reasons | Time-to-decision; analyst hours per FDD review; override rate |
| What they need | Evidence the model is explainable, governed and auditable | A ranked queue, reasons per loan, brand facts with the source page |

Technical stakeholder (architect / data lead) criteria: ease of integration with the loan origination system, explainability, security, operability.

## 5. Today versus tomorrow
| Today | Tomorrow |
|---|---|
| FDDs read by hand, rarely, per deal | Every FDD parsed into a governed franchise registry on arrival |
| Brand risk judged from memory | Brand risk tier from disclosed outlet turnover, litigation, fees and the lender's own loss history |
| Score = generic small-business scorecard | Franchise-specific default probability with top reasons on every application |
| Decline reasons written after the fact | Reasons, decision, owner and notes captured in the underwriting queue with history |

## 6. Value hypothesis
Every number has its assumption next to it; replace with Lendy's own.
| Value driver | Baseline | Expected change | Assumption | Illustrative value |
|---|---|---|---|---|
| Avoided charge-offs | Franchise charge-off rate from public data (see HEADLINES) | Decline/restructure the top-risk decile | Model captures the share of charge-offs measured on held-out vintages; 50% of flagged loans acted on [ASSUMPTION] | Computed after the model run |
| Analyst time on FDDs | 3 hours per FDD review [ASSUMPTION] | 15 minutes to verify extracted facts [ASSUMPTION] | 400 brand reviews per year [ASSUMPTION] | ~1,100 hours/year |
| Time-to-decision | 10 business days [ASSUMPTION] | 5 days [ASSUMPTION] | Brand diligence is the long pole | Faster funding, fewer lost deals |
| Defensibility | Reasons documented on a minority of declines [ASSUMPTION] | 100% of scored decisions carry reason codes | Enforced by the workflow | Exam readiness |

## 7. The data
- Loan tape: public SBA 7(a) loan-level data (US Government work, public domain): approval date, amount, term, rate, NAICS, state, lender, franchise name/code, status (paid in full / charged off), charge-off amount. Borrower name and street address are dropped at ingest.
- Franchise Disclosure Documents: real, publicly filed FDDs (text of state filings from a public research dataset). Not redistributed in this repo; a download script and manifest are committed instead.
- Mess to handle: free-text franchise names, status codes with stray spaces, missing franchise codes, cancelled/undisbursed loans, duplicate FDD filings for one brand.

## 8. How the six stages serve the Head of Credit
- Lakeflow: lands the loan tape and FDD files incrementally, cleans them, quarantines bad rows with a reason.
- Unity Catalog: one governed home; borrower identifiers masked, regional row filter, lineage from raw file to score.
- ML + GenAI: FDD facts extracted into the franchise registry; default probability with reason codes per loan.
- Lakebase: the underwriting queue where officers record decision, owner and notes; refreshes never overwrite them.
- Genie Agent: "Which brands drive our charge-offs?" answered in plain language over governed gold tables.
- App: portfolio view for the CRO, queue and loan detail for the credit team, franchise registry, Ask Genie.

## 9. Not in scope
Real-time scoring API into the origination system, pricing optimisation, borrower financial spreading, model monitoring dashboards, production fair-lending testing (noted as pilot work).
