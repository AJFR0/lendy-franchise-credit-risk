# Genie Agent benchmark

Generated 2026-11-30 01:50 UTC by tools/generate_evidence.py from the live workspace.

Proves the Genie Agent answers the business questions correctly, checked against SQL we trust.

Genie Agent `Lendy franchise credit risk` over five governed gold tables (definition: `src/genie/space.json`, built by `tools/build_genie_space.py`). Each question was asked through the Genie Conversation API and its result compared with the result of the trusted SQL in `src/genie/questions.json`.

**11 of 11 benchmark questions: Genie's result matches the trusted SQL result.**

| # | Question | Verdict |
|---|---|---|
| 1 | What is the overall charge-off rate for resolved franchise loans? | MATCH (same values, shown as percent) |
| 2 | Which 10 brands with at least 30 resolved loans have the highest charge-off rate? | MATCH |
| 3 | How many pending loans are in each risk band and what is the total approved amount per band? | MATCH |
| 4 | What is the charge-off rate by region for resolved loans? | MATCH (same values, shown as percent) |
| 5 | Which brands have a High FDD risk tier, and what are the reasons? | MATCH |
| 6 | What is the total charged-off amount by approval fiscal year? | MATCH |
| 7 | How many pending loans are for brands with a High FDD risk tier, and what is their total approved amount? | MATCH |
| 8 | In the test split, what is the charge-off rate for each risk band? | MATCH (same values, shown as percent) |
| 9 | How many pending High-risk loans have a decision recorded, by decision? | MATCH |
| 10 | Did every loan file reconcile with its control totals? | MATCH |
| 11 | Which 5 brands lost the largest share of franchised outlets in their latest disclosure document? | MATCH (extra columns, rates shown as percent) |

### 1. What is the overall charge-off rate for resolved franchise loans?
Verdict: **MATCH (same values, shown as percent)** (Genie status COMPLETED)

Expected (trusted SQL):
| chargeoff_rate |
|---|
| 0.0987 |

Genie returned:
| chargeoff_rate_pct |
|---|
| 9.874303762350882 |

Genie SQL: `SELECT 100 * (try_divide(SUM(`charged_off`),COUNT(`charged_off`))) AS `chargeoff_rate_pct` FROM `lendy_catalog`.`main`.`gold_loan_scores` WHERE `charged_off` IS NOT NULL`

### 2. Which 10 brands with at least 30 resolved loans have the highest charge-off rate?
Verdict: **MATCH** (Genie status COMPLETED)

Expected (trusted SQL):
| brand_name | resolved_loans | charged_off_loans | chargeoff_rate |
|---|---|---|---|
| Experimac | 72 | 49 | 0.6806 |
| Window Genie | 64 | 34 | 0.5313 |
| Dental Fix Rx | 50 | 26 | 0.52 |
| Glass Doctor | 35 | 18 | 0.5143 |
| EmbroidMe | 31 | 15 | 0.4839 |
| Mr. Appliance | 63 | 28 | 0.4444 |

Genie returned:
| brand_name | resolved_loans | charged_off_loans | chargeoff_rate |
|---|---|---|---|
| Experimac | 72 | 49 | 0.6806 |
| Window Genie | 64 | 34 | 0.5313 |
| Dental Fix Rx | 50 | 26 | 0.52 |
| Glass Doctor | 35 | 18 | 0.5143 |
| EmbroidMe | 31 | 15 | 0.4839 |
| Mr. Appliance | 63 | 28 | 0.4444 |

Genie SQL: `SELECT `brand_name`, `resolved_loans`, `charged_off_loans`, `chargeoff_rate` FROM `lendy_catalog`.`main`.`gold_franchise_risk_profile` WHERE `resolved_loans` >= 30 AND `chargeoff_rate` IS NOT NULL AND `brand_name` IS NOT NULL ORDER BY `chargeoff_rate` DESC, `brand_name` ASC LIMIT 10`

### 3. How many pending loans are in each risk band and what is the total approved amount per band?
Verdict: **MATCH** (Genie status COMPLETED)

Expected (trusted SQL):
| risk_band | pending_loans | approved_amount |
|---|---|---|
| High | 320 | 1.463496E8 |
| Low | 2040 | 1.4885846E9 |
| Medium | 897 | 5.30241E8 |

Genie returned:
| risk_band | pending_loans | approved_amount |
|---|---|---|
| High | 320 | 1.463496E8 |
| Low | 2040 | 1.4885846E9 |
| Medium | 897 | 5.30241E8 |

Genie SQL: `SELECT `risk_band`, COUNT(*) AS `pending_loans`, SUM(`gross_approval`) AS `approved_amount` FROM `lendy_catalog`

_(shortened to fit the evaluator's size budget; `python3 tools/genie_benchmark.py` prints every question with expected and actual results)_
