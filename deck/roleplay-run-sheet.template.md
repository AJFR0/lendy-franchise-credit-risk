# Role-play run sheet: Lendy franchise credit desk

Session: 20-30 minutes, two AI personas in one room. Business = Chief Risk Officer (funds it). Technical = architect / data lead (lives with it). Scored on demo set-up, tell-show-tell, value communication, reading the room, professionalism. Pass mark 75%.

Rewrite every line in your own words and say it out loud twice before the session. Numbers are rendered from `evidence/headlines.json`; do not improvise new ones.

## Timing (present about 17 minutes, leave the rest for questions)

| Minute | Segment |
|---|---|
| 0-2 | Opening: pains, goal, agenda, "what do you want covered?" then PAUSE |
| 2-4 | Answer up front, then the problem and why now (slides 2-3) |
| 4-5 | Today vs tomorrow, how it works, demo set-up (slides 4-6) |
| 5-12 | Demo: four stops, tell-show-tell |
| 12-15 | What each leader gets, value case, trust (slides 7-9) |
| 15-17 | Pilot and the ask (slides 11-12). Slide 10 only if the technical persona asks |
| 14:00 | Checkpoint: if not yet on slide 7, go to the short close |

## Opening (say, then stop talking)

"Thanks both. From what you've shared, Lendy's franchise book charges off more than the rest of small-business lending, your team learns a brand is in trouble after the loans go bad, and nobody has time to read a 300-page disclosure document per deal. My goal today is to show how your credit team can see which loans are most likely to fail, why, and what the brand itself has disclosed, before the money goes out. I'll give you the headline numbers, show four screens following one real loan, then the value and a six-week pilot. Before I start: is there anything each of you wants to make sure I cover?"

PAUSE. Write down what each says. Name it back later ("you asked about integration; here is where that sits").

## Slides: what to say

**2. Answer up front.** "In our test on public SBA loans, the 10% of loans the model flagged charged off at [[top_rate_pct]]%, against [[test_rate_pct]]% for all loans. [[pending_high]] pending loans worth $[[pending_high_musd]] million were flagged before disbursement. Which means your team's attention goes where the losses are."
Ready: public data, not yours, so the pilot measures it on your book. The model ranks; people decide.

**3. Problem and why now.** "About one in ten franchise loans in the public data was charged off, over a billion dollars, and it concentrates by brand. Take [[ex_brand]]: [[ex_rate]]% of its loans were charged off, and its own filed disclosure shows [[ex_exit_pct]]% of its franchised outlets leaving in [[ex_year]]. That was public. Since SBA's 2025 rule change, checking the brand is your job again."
Question to the room: "Does that concentration by brand match what you see?"

**4-5. Today vs tomorrow, one flow.** Two sentences each. "One job runs it all. Only the loans that need a person reach a person."

**6. Demo set-up (TELL).** "Four stops, one loan. Watch for three things: the reasons on the loan, the quoted line from the brand's disclosure, and the decision being kept."

## Demo: tell, show, tell (one real pending loan: [[demo_brand]], [[demo_state]], $[[demo_amount_fmt]])

**Stop 1: Portfolio (about 90 seconds).**
- TELL: "First, where the book loses money and whether the model can tell risky from safe."
- SHOW: charge-off rate [[rate]]%; the "Pending in High risk band" tile; risk bands on held-out years: High [[band_high]]% vs Low [[band_low]]%; the brands table; the "Can these numbers be trusted today?" card ([[loan_files_reconciled]] of [[loan_files]] files reconciled).
- TELL: "For you as CRO: the High band charged off at almost four times the Low band, on loans the model had never seen, and every load is reconciled before anyone looks at it."

**Stop 2: Underwriting queue (about 3 minutes).**
- TELL: "Now one loan a credit officer would open this morning."
- SHOW: Underwriting queue. Set "Brand disclosure" to High, then click "All bands": [[pending_fdd_high]] pending loans worth $[[pending_fdd_high_musd]]M whose brand's own filing is High risk (the [[ex_pending]] [[ex_brand]] loans from slide 3 are in this list; "Find a brand" finds any brand). Open [[demo_brand]], [[demo_state]], $[[demo_amount_fmt]]. Read: default probability [[demo_pd]]%, band [[demo_band]]; reasons: "[[demo_reason_1]]", "[[demo_reason_2]]". Then the disclosure block: [[demo_fdd_reasons]]; outlets start and end; the quoted Item 20 row; "read from the filed PDF by ai_parse_document". Choose Restructure, type a note, Save. Point at the history line.
- TELL: "For the Head of Credit: the reasons and the brand's own disclosure are on one screen, and the decision with its reason is on record. Tonight's refresh updates the score and never overwrites that decision."

**Stop 3: Franchise registry (about 90 seconds).**
- TELL: "Where did that disclosure fact come from? This is every filing's path from a PDF to a checked fact."
- SHOW: the five boxes: [[fdd_total]] landed, [[fdd_pdf]] parsed from PDF ([[pdf_pages_fmt]] pages), read twice, [[fdd_accepted]] accepted, [[fdd_review_plus_held]] need a person. Open [[ex_brand]]: the outlet movement, the quoted row, how it was checked. Scroll to "Filings that need a person" and "Add a filing".
- TELL: "A new filing is uploaded here, lands in governed storage, and only that filing is parsed. If the document is not the brand it claims to be, it is held back."

**Stop 4: Ask Genie (about 90 seconds).**
- TELL: "Last, a question the risk committee might ask, with no analyst in the loop."
- SHOW: ask "Which brands have a High FDD risk tier, and what are the reasons?" Open "SQL Query".
- TELL: "Anyone on your team can ask, they only see the regions they are entitled to, and the query is there to check."

Never click: pipeline refresh, redeploy, or anything in the workspace UI you have not rehearsed. Do not upload a file live (parsing takes minutes); show an uploaded filing already in the registry. If the app is slow, switch to screenshots and say so.

## After the demo

**7. What each leader gets.** One sentence each, in their KPI.
**8. Value.** "With your numbers in place of my assumptions: if franchise charge-offs are $20 million a year and you act on half of what is flagged, that is roughly $[[avoided_musd]] million a year, before the income you give up on flagged loans that would have repaid. Plus about 1,100 analyst hours." Ask: "What is the right charge-off figure for Lendy?"
**9. Trust.** Lead with the withdrawn result: "Our first model looked too good, 0.96. We found a field in the public data that is updated after approval, removed it, and report the honest number. And when independent AI judges found mistakes our own checks missed, we changed the design: two models now read every filing, and a person sees the ones where they disagree."
**11-12. Pilot and ask.** "Six weeks on your own book, success criteria agreed in week one. Can we agree the pilot owner and the data extract this week, and hold the criteria session next Tuesday?" Then stop talking.

## Short close (if the AI starts wrapping up, or at minute 20 without the ask)

"Before we close: the flagged 10% of loans charged off at more than twice the average in our test. Your officers get the reasons and the brand's own disclosure before funding. The next step is a six-week pilot on your own book with criteria we agree in week one. Can we name the pilot owner and meet next Tuesday?" PAUSE.

## Answer bank (answer first, one number, then the limit)

**Business persona**
- *What does it cost?* "Consumption-based: you pay for compute while the pipeline, model and app run, with no licence per user. Reading a document is paid once, when it lands. The pilot measures the real monthly cost against the avoided losses." Limit: prototype cost is not production cost.
- *How fast to value?* "Six weeks to a measured answer on your book." Limit: depends on the loan extract in week one.
- *What if it disagrees with my credit officers?* "The officer's decision stands and the reason is recorded; every disagreement is reviewed weekly and tells us whether the model or the policy needs adjusting." Evidence: decision and history in the queue.
- *Can I trust AI reading legal documents?* "It extracts facts and quotes the row; it never approves or declines. Two different models read each filing and must agree; [[fdd_review_plus_held]] of [[fdd_total]] filings went to a person instead. On the [[fdd_pdf]] real PDFs an independent judge found the outlet counts matched the source in [[pdf_counts_ok]]." Limit: a human sample check on your brands is pilot work.
- *Your lift is modest.* "Yes: [[cap_pct]]% of charged-off dollars in the top 10%, against [[cap_base_pct]]% from brand history alone, on public data with few borrower fields. With your borrower financials we expect more, and the pilot measures it. I will not promise a number I have not measured."
- *Regulatory risk?* "A conventional model with three stated reasons per loan, tested on later years, with a person making the decision." Limit: fair-lending testing and model validation are pilot work.

**Technical persona**
- *Integration with the loan origination system?* "In the pilot, a daily extract in and a table of score, band and reasons out; no change to the system of record." Limit: no real-time endpoint yet; batch matches a daily credit committee.
- *Why platform AI functions rather than your own prompts?* "`ai_parse_document` and `ai_extract` are SQL functions in the pipeline: no endpoint or prompt to maintain, and they return confidence and citations. We measured them, found marked-up filings were the weak spot, and added a second reader rather than hide it."
- *Data quality?* "[[loan_files_reconciled]] of [[loan_files]] loan files reconciled to the source's row and dollar totals, [[quarantined]] rows quarantined with a reason, [[fdd_held]] filings held back for naming the wrong brand." Limit: only the failure cases tested.
- *Is the model valid? Leakage?* "Out-of-time test, features known at approval only, and we removed a field that leaked. FDD facts are not model inputs because the filings are newer than the loans."
- *Security?* "Unity Catalog enforces the regional row filter and masks; the app and Genie query as the signed-in user; the app's own identity sees zero loans. The Lakebase queue is protected by database grants; upload is write-only." Say which is platform-enforced and which is app-enforced. Limit: tested by switching my own entitlement, not yet with a separate non-admin identity.
- *What starts the pipeline?* "One job. A file-arrival trigger is configured on the landing folder; in the sandbox it had not fired when I captured evidence, so I started those runs by hand. Either way, only the new filing is parsed."
- *Operations and drift?* "One bundle, one job, serverless; model versions registered; judges run every cycle. Drift dashboards are pilot work."
- *Why Lakebase and not just Delta?* "Officers write decisions row by row with low latency: transactional work. Scores stay governed in Delta, and decisions are copied back there for analysis."

## Claims likely to be probed
| Claim | Evidence | Exact wording to use |
|---|---|---|
| [[top_rate_pct]]% vs [[test_rate_pct]]% | `05_ai_evaluation.md` | "in our test on public SBA loans approved 2017-2019" |
| $[[pending_high_musd]]M flagged | `03_business_results.md` | "pending loans in the public file, flagged High by the model" |
| [[fdd_accepted]] of [[fdd_total]] filings | `02_data_quality.md` | "of the filings we loaded; two were kept on purpose as mislabelled test cases" |
| $[[avoided_musd]]M a year | deck slide 8 | "illustrative, with two assumptions you can replace" |
| New filing triggers the job | `09_orchestration.md` | "the trigger is configured; I have not seen it fire in the sandbox" |

## Pre-flight checklist
- App open and warm on Portfolio; SQL warehouse running; Genie asked one question already.
- The demo loan is at Pending review (after a rehearsal, open it and click "Reopen for review").
- No pipeline or job run since the evidence was generated.
- Deck PDF open; screenshots of each demo stop ready.
- Timer visible; the short close on a sticky note.
