# Role-play run sheet: Lendy franchise credit desk

Session: 20-30 minutes, two AI personas in one room. Business = Chief Risk Officer (funds it). Technical = architect / data lead (lives with it). Scored on demo set-up, tell-show-tell, value communication, reading the room, professionalism. Pass mark 75%.

Rewrite every line in your own words and say it out loud twice before the session. Numbers are from `evidence/HEADLINES.md`; do not improvise new ones.

## Timing (present about 17 minutes, leave the rest for questions)

| Minute | Segment |
|---|---|
| 0-2 | Opening: pains, goal, agenda, "what do you want covered?" then PAUSE |
| 2-4 | Answer up front + the problem and why now (slides 1-2) |
| 4-5 | Today vs tomorrow, how it works (slides 3-4), demo set-up (slide 5) |
| 5-12 | Demo: three stops, tell-show-tell |
| 12-15 | What each leader gets, value case, trust (slides 6-8) |
| 15-17 | Pilot and the ask (slides 10-11). Slide 9 only if the technical persona asks |
| 14:00 | Checkpoint: if not yet on slide 6, skip to the short close |

## Opening (say, then stop talking)

"Thanks both. From what you've shared, Lendy's franchise book charges off more than the rest of small-business lending, your team finds out a brand is in trouble after the loans go bad, and nobody has time to read a 200-page disclosure document per deal. My goal today is to show you how your credit team can see which loans are most likely to fail, and why, before the money goes out. I'll give you the headline numbers, show three screens following one real loan, then the value and a six-week pilot. Before I start: is there anything specific each of you wants to make sure I cover?"

PAUSE. Write down what each says. Name it back later ("you asked about integration, here is where that sits").

## Slides: what to say

**1. Answer up front.** "In our test on public SBA loan data, the 10% of loans the model flagged charged off at 26.4%, against 12.5% for all loans. And 214 pending loans worth $92.6 million were flagged before disbursement. Which means your team's attention goes where the losses are."
Ready answers: public data not yours, so the pilot measures it on your book. The model ranks, people decide.

**2. Problem and why now.** "Nearly one in ten franchise loans in the public data was charged off, over a billion dollars. It concentrates by brand: one brand lost 68% of its loans, and its own disclosure showed 29% of outlets leaving the system in a year. That was public. Since SBA's 2025 rule change, checking the brand is your job again, and early defaults have been rising."
Question to the room: "Does that concentration by brand match what you see?"

**3-4. Today vs tomorrow, one flow.** Two sentences each. "Everything runs as one flow each night. Only the loans that need a person reach a person."

**5. Demo set-up (TELL).** "Three stops, one loan. Watch for three things: the reasons on the loan, the quoted line from the brand's disclosure, and the decision being kept."

## Demo: tell, show, tell (one real loan: Wayback Burgers, Georgia, $350,000)

**Stop 1: Portfolio (about 2 min).**
- TELL: "First, where the book loses money and whether the model can tell risky from safe."
- SHOW: Portfolio screen. Point at charge-off rate 9.9%; "Pending, High risk band" tile; the table "Does the model separate risk?" High 24.2% vs Low 6.6% on later years; brands table.
- TELL: "For you as CRO: the High band charged off at almost four times the Low band, on loans the model had never seen."

**Stop 2: Underwriting queue (about 3 min).**
- TELL: "Now one loan a credit officer would open this morning."
- SHOW: Underwriting queue, Risk band High. Open Wayback Burgers, GA, $350,000. Read: default probability 20.1%; reasons: brand's prior charge-off rate 23.2% against 8.8% for the book, interest rate, start-up business. Then "What the brand's FDD discloses": High tier, 11.9% of outlets exited, no financial performance representation. Choose Restructure, type a note, Save. Point at the history line.
- TELL: "For the Head of Credit: the officer got the reasons and the brand facts in one place, and the decision with its reason is on record. The nightly refresh updates the score and never overwrites that decision."
- Optional (technical persona): Franchise registry screen, the quoted Item 20 row, and the two filings held back.

**Stop 3: Ask Genie (about 2 min).**
- TELL: "Last, a question the risk committee might ask, with no analyst in the loop."
- SHOW: type "Which brands have a High FDD risk tier, and what are the reasons?" Open the SQL.
- TELL: "Anyone on your team can ask, they only see the regions they are entitled to, and the query is there to check."

Never click: full pipeline refresh, redeploy, anything in the workspace UI you have not rehearsed. If the app is slow, switch to the screenshots/recording and say "this is a recording of the same screen".

## After the demo

**6. What each leader gets.** Speak to each by role, one sentence each, in their KPI.
**7. Value.** "With your numbers in place of my assumptions: if franchise charge-offs are $20 million a year and you act on half of what's flagged, that is roughly $1.6 million a year, before the income you give up on flagged loans that would have repaid. Plus about 1,100 analyst hours." Ask: "What is the right charge-off figure to use for Lendy?"
**8. Trust.** Lead with the withdrawn result: "Our first model looked too good, 0.96. We found a field in the public data that is updated after approval, removed it, and report the honest number. I would rather show you 0.69 that holds up."
**10-11. Pilot and ask.** "Six weeks on your own book, success criteria agreed in week one. Can we agree the pilot owner and the data extract this week, and hold the criteria session next Tuesday?" Then stop talking.

## Short close (use if the AI starts wrapping up, or at minute 20 without the ask)

"Before we close: the flagged 10% of loans charged off at twice the average in our test. Your officers get the reasons and the brand facts before funding. The next step is a six-week pilot on your own book with criteria we agree in week one. Can we name the pilot owner and meet next Tuesday?" PAUSE.

## Answer bank (answer first, one number, then the limit)

**Business persona**
- *What does it cost?* "Consumption-based: you pay for compute while pipelines, the model and the app run, with no licence per user. The pilot runs on a small serverless footprint and measures the real monthly cost, which we weigh against the avoided losses." Limit: prototype cost is not production cost.
- *How fast to value?* "Six weeks to a measured answer on your book; the prototype you saw was built in days." Limit: depends on getting the loan extract in week one.
- *What if it disagrees with my credit officers?* "Then that loan is reviewed in the weekly session, the officer's decision stands, and the reason is recorded. Each disagreement tells us whether the model or the policy needs adjusting." Evidence: decision and history in the queue.
- *Can I trust the AI? Is this a regulatory risk?* "The AI reads documents and quotes its source; it does not approve or decline. The score comes from a conventional model with three stated reasons per loan, tested on later years. A person makes the decision." Limit: fair-lending testing and model validation are pilot work, not done yet.
- *Your lift is modest.* "Yes: 15.7% of charged-off dollars in the top 10%, against 13.7% from brand history alone, on public data with few borrower fields. On your book, with borrower financials and credit scores, we expect more, and the pilot measures it. I am not going to promise a number I have not measured."
- *Success criteria?* The four on slide 10.

**Technical persona**
- *Integration with the loan origination system?* "In the pilot, a daily extract in and a table of score, band and reasons out; no change to the system of record. Later, an API endpoint for real-time scoring." Limit: real-time endpoint not built.
- *Data quality?* "Checks in the pipeline: 10 loan rows quarantined with a reason, every landed row accounted for, and two mislabelled filings held back by a brand check." Limit: only the failure cases we tested.
- *Extraction accuracy?* "178 of 182 extracted outlet values appear in the source text, 24 of 26 filings reconcile arithmetically, and a mismatch is flagged not hidden." Limit: automated checks; a human sample check is in the pilot.
- *Leakage / is the model valid?* "Out-of-time test, features known at approval only, and we removed a field that leaked. FDD facts are not model inputs because the filings are newer than the loans."
- *Security?* "Unity Catalog enforces the regional row filter and masks on the governed table; the app and Genie query as the signed-in user; the app's own identity sees zero loans. The Lakebase queue is protected by database grants; regional filtering there would be an app rule." Say which is platform-enforced and which is app-enforced.
- *Operations and drift?* "One bundle, one job, serverless. Model versions are registered; monitoring of score drift and outcomes is pilot work." Limit: no monitoring dashboards yet.
- *Why Lakebase and not just Delta?* "Officers write decisions row by row with low latency; that is transactional work. Scores stay governed in Delta; the queue is the operational copy."

## Claims likely to be probed
| Claim | Evidence | Exact wording to use |
|---|---|---|
| 26.4% vs 12.5% | `05_ai_evaluation.md` | "in our test on public SBA loans approved 2017-2019" |
| $92.6M flagged | `03_business_results.md` | "pending loans in the public file, flagged High by the model" |
| 26 of 28 filings | `02_data_quality.md` | "of the filings we selected; two were deliberately kept as mislabelled test cases" |
| $1.6M a year | deck slide 7 | "illustrative, with two assumptions you can replace" |

## Pre-flight checklist
- App open and warm on Portfolio; SQL warehouse running; Genie asked one question already.
- The demo loan is back to Pending review; filters set to High / Pending review.
- No pipeline or job run since the evidence was generated.
- Deck PDF open; screenshots or a recording of each demo stop ready.
- Timer visible; the short close on a sticky note.
