# Fund fewer franchise loans that fail

**Lendy franchise credit desk: see the risk and the reasons before the money goes out**

Prepared for the Chief Risk Officer and the Head of Credit. Prototype results are from public SBA 7(a) data, not Lendy's own book.

---

## 1. The answer up front

| | |
|---|---|
| **26.4%** | charge-off rate in the riskiest 10% of loans the model flagged, against **12.5%** for all test loans |
| **$92.6M** | in 214 pending loans flagged High risk for review **before** disbursement |
| **26 of 28** | franchise disclosure documents read and verified automatically; 2 mislabelled filings caught and held back |
| **Every decision** | carries three written reasons and a history entry |

**The ask:** a 6-week pilot on Lendy's own franchise book, with success criteria agreed in week one.

---

## 2. Franchise loans fail in patterns we can see in advance

- In public SBA data, **9.9%** of resolved franchise loans were charged off: 4,627 loans, **$1.04B**.
- It is concentrated by brand. One brand lost **68%** of its resolved loans; the brand's own disclosure showed **29%** of its franchised outlets leaving the system in a year.
- That disclosure is public. It is also 200+ pages, so it is rarely read deal by deal.

**Why now**
- SBA's 2025 rules (SOP 50 10 8) reinstated the Franchise Directory and stricter underwriting: brand diligence is the lender's job again.
- SBA reported 7(a) early defaults rising from about 0.2% to 1.01% between 2022 and 2024.
- Every decline needs specific, documented reasons.

---

## 3. Today versus tomorrow

| Today | Tomorrow |
|---|---|
| Disclosure documents read by hand, rarely | Every filing read on arrival into a franchise registry, with the quoted source row |
| Brand risk judged from memory | Brand risk tier from disclosed closures, litigation and fees, next to Lendy's own loss history |
| One generic small-business score | A franchise default probability with three reasons on every loan |
| Decline reasons written afterwards | Decision, owner, notes and history captured in the queue as the work is done |

---

## 4. How it works: one flow from raw files to a decision

1. **Land** the loan tape and the disclosure documents as raw files.
2. **Clean** them; rows that fail a check are set aside with the reason, not lost.
3. **Read** each disclosure with AI and keep only filings that match their brand.
4. **Score** every loan using only what was known at approval.
5. **Govern** who sees which region and which borrower details.
6. **Serve** the riskiest pending loans to credit officers, who decide.
7. **Ask** questions in plain language, or use the credit desk app.

One scheduled job runs all of it. Only the loans that need a person reach a person.

---

## 5. What you are about to see

Three stops, following one pending loan from raw file to decision:

1. **Portfolio:** where the book loses money, and whether the model separates risk.
2. **Underwriting queue:** the loan, its three reasons, what the brand's disclosure says, and the decision being recorded.
3. **Ask Genie:** a question the risk committee would ask, answered with the query shown.

Watch for: the reasons on the loan, the quoted line from the disclosure, and the decision surviving the next data refresh.

---

## 6. What each leader gets

| Chief Risk Officer | Head of Credit |
|---|---|
| **Lower franchise charge-offs:** the flagged decile charged off at 26.4% vs 12.5% | **Faster brand diligence:** disclosure facts ready when the application arrives |
| **Defensible decisions:** reasons and history on every scored loan | **A ranked queue:** 214 High-risk pending loans first, 2,247 Low-risk loans not slowing the team |
| **Controlled access:** regional officers see their region; borrower location masked for those who do not need it | **Evidence on the screen:** each brand fact shows the row it came from |
| **A model the committee can question:** tested on later years, compared with a simple baseline | **Officers stay in charge:** the model ranks and explains; a person decides |

---

## 7. The value case, with every assumption shown

| Value driver | From the test | Assumption (replace with Lendy's) | Illustrative annual value |
|---|---|---|---|
| Avoided charge-offs | The flagged 10% of loans held 15.7% of charged-off dollars | $20M a year in franchise charge-offs; half of flagged loans declined or restructured | about **$1.6M**, before income given up on flagged loans that would have repaid |
| Analyst time | 26 filings read and checked in one run | 400 brand reviews a year; 3 hours down to 15 minutes each | about **1,100 hours** |
| Time to decision | Brand facts available on arrival | 10 business days down to 5 | Fewer deals lost to faster lenders |
| Exam readiness | Reasons and history stored for every decision | From a minority of declines documented today | All scored decisions |

Measured numbers come from public data. The dollar and hour figures are illustrative until the pilot measures them on Lendy's book.

---

## 8. Why you can trust it

- **Tested the way it will be used:** trained on loans approved 2010-2016, tested on 2017-2019, using only what was known at approval.
- **Compared with a simple baseline:** AUC 0.686 vs 0.606 for brand history alone.
- **We threw away a better-looking result.** A first version scored 0.96 because one field in the public file is revised after approval. We removed it and report the honest number.
- **AI reads, people decide.** The AI extracts facts and quotes its source; it does not approve or decline.
- **Bad inputs are caught:** 10 loan rows quarantined with a reason; 2 mislabelled filings held back.
- **Not yet done:** a human field-by-field check of the extraction on Lendy's brands, and fair-lending testing. Both are in the pilot.

---

## 9. The platform on one page (for the architect)

| Need | How | 
|---|---|
| Ingest | Lakeflow Spark Declarative Pipelines, Auto Loader from a Unity Catalog volume, expectations and a quarantine table |
| Document AI | `ai_query` with a JSON schema inside the pipeline; model name and prompt version stored per row |
| Model | LightGBM, MLflow tracking, registered in Unity Catalog, batch scored, SHAP reasons per loan |
| Governance | Unity Catalog row filter and column masks driven by an entitlements table; lineage; tags |
| Operations | Lakebase Postgres queue; upsert keeps human-owned columns; history table |
| Access | Genie Agent and a Databricks App, both running queries as the signed-in user |
| Run and deploy | One bundle, one job, serverless compute |

Integration: the loan origination system supplies a file or table of applications and receives the score, band and reasons back; no change to the system of record in the pilot.

---

## 10. A bounded pilot

| Weeks | What happens | What we need from Lendy |
|---|---|---|
| 1 | Agree success criteria; load 3 years of franchise loans and current disclosures | A loan extract, a named credit lead, a data owner |
| 2-3 | Retrain on Lendy's book; credit officers verify extracted facts for the top 25 brands | 2 hours a week from two officers |
| 4-5 | Run alongside today's process on live applications; review every disagreement weekly | Weekly 30-minute review |
| 6 | Readout to the risk committee: measured results against the criteria | Decision on next step |

**Proposed success criteria:** (1) flagged decile charge-off rate at least 1.5x the book average on Lendy's history; (2) extracted facts at least 95% correct on the officers' sample; (3) brand review time under 30 minutes; (4) reasons recorded on 100% of pilot decisions.

---

## 11. Next step

- **Chief Risk Officer:** a measured answer, on your own book, to "which franchise loans should we not have funded, and could we have known?"
- **Head of Credit:** your officers' time on the loans that need judgement, with the brand facts already on the page.

**Can we agree the pilot owner and the data extract this week, and hold the week-one criteria session next Tuesday?**
