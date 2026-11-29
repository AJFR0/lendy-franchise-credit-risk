<div class="accent-bar"></div>

# Fund fewer franchise loans that fail

<div class="title-sub">See the risk, the reasons and what the brand itself discloses, before the money goes out.</div>
<div class="title-meta">Lendy franchise credit desk &nbsp;·&nbsp; for the Chief Risk Officer and the Head of Credit<br>Prototype results on public SBA 7(a) loans and state-filed Franchise Disclosure Documents, not Lendy's own book.</div>

---

## The answer up front

<div class="kpis">
<div class="kpi hot"><div class="num">[[top_rate_pct]]%</div><div class="lbl">charge-off rate in the riskiest 10% of loans, against [[test_rate_pct]]% for all test loans</div></div>
<div class="kpi"><div class="num">$[[pending_high_musd]]M</div><div class="lbl">in [[pending_high]] pending loans flagged High risk for review before disbursement</div></div>
<div class="kpi"><div class="num">[[fdd_accepted]] of [[fdd_total]]</div><div class="lbl">disclosure filings read by two AI models and accepted; the rest go to a person</div></div>
<div class="kpi"><div class="num">100%</div><div class="lbl">of scored loans carry three written reasons; every decision writes a history entry</div></div>
</div>

<p class="lead">Your credit officers see which pending loans are most likely to fail, why, and what the franchise brand itself has disclosed, while there is still time to decline, reprice or restructure.</p>

<div class="ask"><strong>The ask:</strong> a 6-week pilot on Lendy's own franchise book, with success criteria agreed in week one.</div>

---

## Franchise loans fail in patterns you can see in advance

<div class="cols">
<div class="col">
<ul>
<li><strong>[[rate]]%</strong> of resolved franchise loans in the public data were charged off: [[chargeoffs_fmt]] loans, <strong>$[[lost_bn]]B</strong>.</li>
<li>Losses concentrate by brand. The worst brand lost <strong>[[worst_rate]]%</strong> of its resolved loans.</li>
<li>The warning is published every year in each brand's Franchise Disclosure Document. It runs 300+ pages, so it is rarely read deal by deal.</li>
</ul>
<p class="sub">Why now</p>
<ul>
<li>SBA's 2025 rules (SOP 50 10 8) reinstated the Franchise Directory and stricter underwriting: brand diligence is the lender's job again.</li>
<li>SBA reported 7(a) early defaults rising from about 0.2% to 1.01% between 2022 and 2024.</li>
<li>Every decline needs specific, documented reasons.</li>
</ul>
</div>
<div class="col">
<div class="card dark">
<h3>One brand, two public sources</h3>
<p><strong>[[ex_brand]]</strong></p>
<div class="big">[[ex_rate]]%</div>
<p>of its resolved loans were charged off: [[ex_chargeoffs]] of [[ex_resolved]], $[[ex_lost_musd]]M lost.</p>
<div class="big">[[ex_exit_pct]]%</div>
<p>of its franchised outlets left the system in [[ex_year]], by its own filed disclosure: [[ex_outlets_start_fmt]] outlets down to [[ex_outlets_end_fmt]].</p>
<p>[[ex_pending]] more loans to this brand are approved and waiting to fund today.</p>
</div>
</div>
</div>

---

## Today versus tomorrow

| Today | Tomorrow |
|---|---|
| Disclosure documents read by hand, rarely | Every filing read on arrival into a franchise registry, each fact shown with the row it came from |
| Brand risk judged from memory | Brand risk tier from disclosed outlet exits, litigation and fees, next to Lendy's own loss history |
| One generic small-business score | A franchise default probability with three reasons on every loan |
| Decline reasons written afterwards | Decision, owner, note and history captured in the queue as the work is done |
| "Is the data complete?" answered by hope | Every load reconciled to the source's own totals before anyone uses it |

---

## How it works: one flow from a raw file to a decision

<div class="flow">
<div class="step"><div class="n">1 · Land</div><div class="t">Raw files</div><div class="d">Loan tape and FDD filings arrive in a governed volume</div><div class="p">Unity Catalog volume</div></div>
<div class="step"><div class="n">2 · Check</div><div class="t">Clean and reconcile</div><div class="d">Bad rows set aside with the reason; totals matched to the source</div><div class="p">Lakeflow pipeline</div></div>
<div class="step ai"><div class="n">3 · Read</div><div class="t">Read each FDD</div><div class="d">Parse the PDF; two models read it; accept only when they agree</div><div class="p">ai_parse_document · ai_extract</div></div>
<div class="step ai"><div class="n">4 · Score</div><div class="t">Score each loan</div><div class="d">Default probability with three reasons, from what was known at approval</div><div class="p">MLflow · Unity Catalog</div></div>
<div class="step"><div class="n">5 · Govern</div><div class="t">Control access</div><div class="d">Regions filtered, borrower location masked, lineage kept</div><div class="p">Unity Catalog</div></div>
<div class="step"><div class="n">6 · Decide</div><div class="t">Officers decide</div><div class="d">Riskiest pending loans first; decisions and history are kept</div><div class="p">Lakebase · Databricks App</div></div>
<div class="step"><div class="n">7 · Ask</div><div class="t">Ask in plain words</div><div class="d">Questions answered with the query shown</div><div class="p">Genie Agent</div></div>
</div>

<p class="lead">One job runs all of it. When a new FDD lands, only that filing is parsed and read; everything downstream refreshes. Only the loans that need a person reach a person.</p>

---

## What you are about to see

<div class="cols">
<div class="col"><div class="card"><h3>1 · Portfolio</h3><p>Where the book loses money, whether the model separates risk, and whether today's data passed its checks.</p></div></div>
<div class="col"><div class="card"><h3>2 · Underwriting queue</h3><p>One pending loan: its three reasons, what the brand's disclosure says, and the decision being recorded.</p></div></div>
<div class="col"><div class="card"><h3>3 · Franchise registry</h3><p>A filed PDF becoming a checked fact, and what happens to a filing that fails a check.</p></div></div>
<div class="col"><div class="card"><h3>4 · Ask Genie</h3><p>A question the risk committee would ask, answered with the query shown.</p></div></div>
</div>

<p class="lead"><strong>Watch for three things:</strong> the reasons on the loan, the quoted line from the brand's disclosure, and the decision surviving the next data refresh.</p>

---

## What each leader gets

<div class="cols">
<div class="col"><div class="card">
<h3>Chief Risk Officer</h3>
<ul>
<li><strong>Lower franchise charge-offs:</strong> the flagged tenth of loans charged off at [[top_rate_pct]]% against [[test_rate_pct]]%.</li>
<li><strong>Defensible decisions:</strong> reasons and history on every scored loan.</li>
<li><strong>Controlled access:</strong> regional officers see their region; borrower location is masked for those who do not need it.</li>
<li><strong>A model the committee can question:</strong> tested on later years, against a simple baseline, with its limits written down.</li>
</ul>
</div></div>
<div class="col"><div class="card">
<h3>Head of Credit</h3>
<ul>
<li><strong>Brand diligence in minutes:</strong> disclosure facts are ready when the application arrives.</li>
<li><strong>A ranked queue:</strong> [[pending_high]] High-risk pending loans first; [[pending_low_fmt]] Low-risk loans do not slow the team.</li>
<li><strong>Evidence on the screen:</strong> each brand fact shows the row it came from.</li>
<li><strong>Officers stay in charge:</strong> the model ranks and explains; a person decides and the decision is kept.</li>
</ul>
</div></div>
</div>

---

## The value case, with every assumption shown

| Value driver | From the test | Assumption (replace with Lendy's) | Illustrative annual value |
|---|---|---|---|
| Avoided charge-offs | The flagged 10% of loans held [[cap_pct]]% of charged-off dollars | $20M a year in franchise charge-offs; half of flagged loans declined or restructured | about **$[[avoided_musd]]M**, before income given up on flagged loans that would have repaid |
| Analyst time | [[fdd_total]] filings read and checked in one run | 400 brand reviews a year; 3 hours down to 15 minutes each | about **1,100 hours** |
| Time to decision | Brand facts available on arrival | 10 business days down to 5 | Fewer deals lost to faster lenders |
| Exam readiness | Reasons and history stored for every decision | From a minority of declines documented today | All scored decisions |

<p class="note">Measured numbers come from public data. Dollar and hour figures are illustrative until the pilot measures them on Lendy's book. The model's lift over brand history alone is modest on public data ([[cap_pct]]% vs [[cap_base_pct]]%): public files carry few borrower fields, and the pilot adds Lendy's.</p>

---

## Why you can trust it

<div class="cols">
<div class="col">
<ul>
<li><strong>Complete before used:</strong> [[loan_files_reconciled]] of [[loan_files]] loan files reconciled to the source's own row and dollar totals; [[quarantined]] bad rows set aside with a reason.</li>
<li><strong>Tested the way it will be used:</strong> trained on loans approved 2010-2016, tested on 2017-2019, using only what was known at approval. AUC [[auc]] against [[auc_base]] for brand history alone.</li>
<li><strong>We withdrew a better-looking result.</strong> A first version scored 0.96 because one field in the public file is revised after approval. We removed it and report the honest number.</li>
</ul>
</div>
<div class="col">
<ul>
<li><strong>AI reads, people decide.</strong> The AI extracts facts with a confidence score and quotes its source. It never approves or declines.</li>
<li><strong>Two readers must agree.</strong> Two different AI models read each filing's outlet table. [[fdd_auto]] agreed outright; [[fdd_recheck]] differed and were settled by arithmetic; [[fdd_review]] go to a person; [[fdd_held]] were filed under the wrong brand and held back.</li>
<li><strong>Independent judges:</strong> [[judges]] (a different model family, not tuned to pass).</li>
<li><strong>Not yet done:</strong> a human field-by-field check on Lendy's brands and fair-lending testing. Both are in the pilot.</li>
</ul>
</div>
</div>

---

## The platform on one page (for the architect)

<p class="dense"></p>

| Need | How |
|---|---|
| Ingest | Lakeflow Spark Declarative Pipelines; Auto Loader from a Unity Catalog volume; expectations, quarantine table, reconciliation to control totals |
| Document AI | `ai_parse_document` on filed PDFs ([[fdd_pdf]] filings, [[pdf_pages_fmt]] pages, [[pdf_tables_fmt]] tables); `ai_extract` with confidence and citations; an independent second reader from another model family; auto-accept only when both agree |
| Model | LightGBM, MLflow tracking, registered in Unity Catalog, batch scored, SHAP reasons per loan; MLflow LLM judges on the extraction |
| Governance | Unity Catalog row filter and column masks driven by an entitlements table; lineage; tags; the app's own identity sees zero loans |
| Operations | Lakebase Postgres queue; upsert keeps human-owned columns; history; decisions copied back to Delta |
| Access | Genie Agent ([[genie_ok]] of [[genie_n]] benchmark questions matched trusted SQL) and a Databricks App, both as the signed-in user |
| Run | One bundle, one job, serverless; a file-arrival trigger is configured on the landing folder |
| Integrate | The loan origination system supplies applications as a file or table and receives score, band and reasons back; no change to the system of record in the pilot |

---

## A bounded pilot

| Weeks | What happens | What we need from Lendy |
|---|---|---|
| 1 | Agree success criteria; load 3 years of franchise loans and current disclosures | A loan extract, a named credit lead, a data owner |
| 2-3 | Retrain on Lendy's book; officers verify extracted facts for the top 25 brands | 2 hours a week from two officers |
| 4-5 | Run alongside today's process on live applications; review every disagreement weekly | A weekly 30-minute review |
| 6 | Readout to the risk committee: measured results against the criteria | A decision on the next step |

**Proposed success criteria:** (1) the flagged tenth of loans charges off at 1.5x the book average or more on Lendy's history; (2) extracted facts at least 95% correct on the officers' sample; (3) brand review under 30 minutes; (4) reasons recorded on 100% of pilot decisions.

---

## Next step

<div class="cols">
<div class="col"><div class="card"><h3>Chief Risk Officer</h3><p>A measured answer, on your own book, to "which franchise loans should we not have funded, and could we have known?"</p></div></div>
<div class="col"><div class="card"><h3>Head of Credit</h3><p>Your officers' time on the loans that need judgement, with the brand's own disclosure already on the page.</p></div></div>
</div>

<div class="ask"><strong>Can we agree the pilot owner and the data extract this week, and hold the week-one criteria session next Tuesday?</strong></div>
