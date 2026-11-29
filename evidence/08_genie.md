# Genie Agent benchmark

Generated 2026-11-29 18:25 UTC by tools/generate_evidence.py from the live workspace.

Proves the Genie Agent answers the business questions correctly, checked against SQL we trust.

Genie Agent `Lendy franchise credit risk` over `gold_loan_scores`, `gold_franchise_risk_profile`, `gold_portfolio_summary` (definition: `src/genie/space.json`). Each question was asked through the Genie Conversation API and its result compared with the result of the trusted SQL in `src/genie/questions.json`.

**8 of 8 benchmark questions: Genie's result matches the trusted SQL result.**

| # | Question | Verdict |
|---|---|---|
| 1 | What is the overall charge-off rate for resolved franchise loans? | MATCH |
| 2 | Which 10 brands with at least 30 resolved loans have the highest charge-off rate? | MATCH |
| 3 | How many pending loans are in each risk band and what is the total approved amount per band? | MATCH |
| 4 | What is the charge-off rate by region for resolved loans? | MATCH (same values, shown as percent) |
| 5 | Which brands have a High FDD risk tier, and what are the reasons? | MATCH |
| 6 | What is the total charged-off amount by approval fiscal year? | MATCH |
| 7 | How many pending loans are for brands with a High FDD risk tier, and what is their total approved amount? | MATCH |
| 8 | In the test split, what is the charge-off rate for each risk band? | MATCH (same values, shown as percent) |

### 1. What is the overall charge-off rate for resolved franchise loans?
Verdict: **MATCH** (Genie status COMPLETED)

Expected (trusted SQL):
| chargeoff_rate |
|---|
| 0.0987 |

Genie returned:
| chargeoff_rate |
|---|
| 0.09874303762350882 |

Genie SQL: `SELECT try_divide(SUM(`charged_off`),COUNT(`charged_off`)) AS `chargeoff_rate` FROM `lendy_catalog`.`main`.`gold_loan_scores` WHERE `charged_off` IS NOT NULL`

### 2. Which 10 brands with at least 30 resolved loans have the highest charge-off rate?
Verdict: **MATCH** (Genie status COMPLETED)

Expected (trusted SQL):
| brand_name | resolved_loans | charged_off_loans | chargeoff_rate |
|---|---|---|---|
| Experimac | 72 | 49 | 0.6806 |
| Window Genie | 64 | 34 | 0.5313 |
| Dental Fix Rx | 50 | 26 | 0.52 |
| Glass Doctor | 35 | 18 | 0.5143 |
| Embroidme | 31 | 15 | 0.4839 |
| Mr Appliance | 63 | 28 | 0.4444 |

Genie returned:
| brand_name | resolved_loans | charged_off_loans | chargeoff_rate |
|---|---|---|---|
| Experimac | 72 | 49 | 0.6806 |
| Window Genie | 64 | 34 | 0.5313 |
| Dental Fix Rx | 50 | 26 | 0.52 |
| Glass Doctor | 35 | 18 | 0.5143 |
| Embroidme | 31 | 15 | 0.4839 |
| Mr Appliance | 63 | 28 | 0.4444 |

Genie SQL: `WITH ranked_brands AS ( SELECT `brand_name`, `resolved_loans`, `charged_off_loans`, `chargeoff_rate`, RANK() OVER (ORDER BY `chargeoff_rate` DESC, `brand_name` ASC) AS `rnk` FROM `lendy_catalog`.`main`.`gold_franchise_risk_profile` WHERE `resolved_loans` >= 30 AND `chargeoff_rate` IS NOT NULL AND `brand_name` IS NOT NULL ) SELECT `brand_name`, `resolved_loans`, `charged_off_loans`, `chargeoff_rate` FROM ranked_brands`

### 3. How many pending loans are in each risk band and what is the total approved amount per band?
Verdict: **MATCH** (Genie status COMPLETED)

Expected (trusted SQL):
| risk_band | pending_loans | approved_amount |
|---|---|---|
| High | 214 | 9.25789E7 |
| Low | 2257 | 1.6111278E9 |
| Medium | 786 | 4.614685E8 |

Genie returned:
| risk_band | pending_loans | approved_amount |
|---|---|---|
| High | 214 | 9.25789E7 |
| Low | 2257 | 1.6111278E9 |
| Medium | 786 | 4.614685E8 |

Genie SQL: `SELECT `risk_band`, COUNT(*) AS `pending_loans`, SUM(`gross_approval`) AS `approved_amount` FROM `lendy_catalog`.`main`.`gold_loan_scores` WHERE `loan_status` = 'COMMIT' AND `risk_band` IS NOT NULL GROUP BY `risk_band` ORDER BY `risk_band``

### 4. What is the charge-off rate by region for resolved loans?
Verdict: **MATCH (same values, shown as percent)** (Genie status COMPLETED)

Expected (trusted SQL):
| region | chargeoff_rate |
|---|---|
| Midwest | 0.0876 |
| Northeast | 0.101 |
| South | 0.1144 |
| Territories | 0.0909 |
| West | 0.0817 |

Genie returned:
| region | chargeoff_rate_pct |
|---|---|
| Midwest | 8.76235935901807 |
| Northeast | 10.095569070373587 |
| South | 11.44402609110675 |
| Territories | 9.090909090909092 |
| West | 8.169149447381068 |

Genie SQL: `SELECT `region`, 100 * (try_divide(SUM(`charged_off`),COUNT(`charged_off`))) AS `chargeoff_rate_pct` FROM `lendy_catalog`.`main`.`gold_loan_scores` WHERE `charged_off` IS NOT NULL AND `region` IS NOT NULL GROUP BY `region` ORDER BY `region``

### 5. Which brands have a High FDD risk tier, and what are the reasons?
Verdict: **MATCH** (Genie status COMPLETED)

Expected (trusted SQL):
| brand_name | fdd_risk_reasons |
|---|---|
| 360 Painting | 27.7% of franchised outlets exited in 2019 |
| Experimac | 29.4% of franchised outlets exited in 2016; no financial performance representation (Item 19) |
| H&R Block | outlet count shrank 6.3%; 7.7% outlet exit rate; 11 litigation matters disclosed; no financial performance representation (Item 19) |
| Pillar To Post | 10.5% of franchised outlets exited in 2022; 5 litigation matters disclosed; no financial performance representation (Item 19) |
| Snap Fitness | outlet count shrank 8.0%; 8.8% outlet exit rate; 4 litigation matters disclosed |
| Vision Source | 10.5% of franchised outlets exited in 2022; no financial performance representation (Item 19) |

Genie returned:
| brand_name | fdd_risk_reasons |
|---|---|
| 360 Painting | 27.7% of franchised outlets exited in 2019 |
| Experimac | 29.4% of franchised outlets exited in 2016; no financial performance representation (Item 19) |
| H&R Block | outlet count shrank 6.3%; 7.7% outlet exit rate; 11 litigation matters disclosed; no financial performance representation (Item 19) |
| Pillar To Post | 10.5% of franchised outlets exited in 2022; 5 litigation matters disclosed; no financial performance representation (Item 19) |
| Snap Fitness | outlet count shrank 8.0%; 8.8% outlet exit rate; 4 litigation matters disclosed |
| Vision Source | 10.5% of franchised outlets exited in 2022; no financial performance representation (Item 19) |

Genie SQL: `SELECT `brand_name`, `fdd_risk_reasons` FROM `lendy_catalog`.`main`.`gold_franchise_risk_profile` WHERE `fdd_risk_tier` = 'High' AND `brand_name` IS NOT NULL AND `fdd_risk_reasons` IS NOT NULL ORDER BY `brand_name` ASC`

### 6. What is the total charged-off amount by approval fiscal year?
Verdict: **MATCH** (Genie status COMPLETED)

Expected (trusted SQL):
| approval_fy | charged_off_amount |
|---|---|
| 2010 | 2.5986329E7 |
| 2011 | 4.0452528E7 |
| 2012 | 3.8876322E7 |
| 2013 | 4.1258874E7 |
| 2014 | 8.0623898E7 |
| 2015 | 1.22294495E8 |

Genie returned:
| approval_fy | total_charged_off_amount |
|---|---|
| 2010 | 2.5986329E7 |
| 2011 | 4.0452528E7 |
| 2012 | 3.8876322E7 |
| 2013 | 4.1258874E7 |
| 2014 | 8.0623898E7 |
| 2015 | 1.22294495E8 |

Genie SQL: `SELECT `approval_fy`, SUM(`charged_off_amount`) AS `total_charged_off_amount` FROM `lendy_catalog`.`main`.`gold_portfolio_summary` WHERE `approval_fy` IS NOT NULL GROUP BY `approval_fy` ORDER BY `approval_fy``

### 7. How many pending loans are for brands with a High FDD risk tier, and what is their total approved amount?
Verdict: **MATCH** (Genie status COMPLETED)

Expected (trusted SQL):
| pending_loans | approved_amount |
|---|---|
| 6 | 2062500.0 |

Genie returned:
| pending_loans | approved_amount |
|---|---|
| 6 | 2062500.0 |

Genie SQL: `SELECT COUNT(*) AS `pending_loans`, ROUND(SUM(`gross_approval`), 0) AS `approved_amount` FROM `lendy_catalog`.`main`.`gold_loan_scores` WHERE `loan_status` = 'COMMIT' AND `fdd_risk_tier` = 'High'`

### 8. In the test split, what is the charge-off rate for each risk band?
Verdict: **MATCH (same values, shown as percent)** (Genie status COMPLETED)

Expected (trusted SQL):
| risk_band | chargeoff_rate |
|---|---|
| High | 0.2424 |
| Low | 0.0661 |
| Medium | 0.1632 |

Genie returned:
| risk_band | chargeoff_rate_pct |
|---|---|
| High | 24.242424242424242 |
| Low | 6.612879988474283 |
| Medium | 16.316292403248926 |

Genie SQL: `SELECT `risk_band`, try_divide(100 * SUM(`charged_off`),COUNT(`charged_off`)) AS `chargeoff_rate_pct` FROM `lendy_catalog`.`main`.`gold_loan_scores` WHERE `data_split` = 'test' AND `charged_off` IS NOT NULL AND `risk_band` IS NOT NULL GROUP BY `risk_band` ORDER BY `risk_band``
