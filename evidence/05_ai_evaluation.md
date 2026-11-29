# AI evaluation and iteration

Generated 2026-11-29 18:21 UTC by tools/generate_evidence.py from the live workspace.

How the model and the extraction were judged against rules written before results existed, including a result that was withdrawn.

## Default model vs the baseline fixed in EVAL_PROTOCOL.md (model version 4)
Train: 23381 resolved loans approved FY2010-2016. Test: 13239 resolved loans approved FY2017-2019 (charge-off rate 12.5%). Features: only what was known at approval.

| metric | model | baseline_brand_history_only |
|---|---|---|
| auc | 0.6864 | 0.6055 |
| ks | 0.2852 | 0.1605 |
| top_decile_chargeoff_rate | 0.2636 | 0.2041 |
| top_decile_share_of_chargeoff_dollars | 0.157 | 0.1367 |
| top_decile_share_of_chargeoff_loans | 0.211 | 0.1638 |

Main measure (share of charged-off dollars in the riskiest 10% of test loans): model **15.7%** vs baseline **13.7%**. The no-claim rule is not triggered: the model is ahead of the baseline.

## Risk bands on the held-out test years
| risk_band | loans | chargeoff_rate_pct | lost_musd |
|---|---|---|---|
| High | 2112 | 24.2 | 91.3 |
| Medium | 4186 | 16.3 | 145.2 |
| Low | 6941 | 6.6 | 141.1 |

## Iteration history (quality chosen over a better-looking number)
| Run | What happened | Test AUC | Top-decile share of charged-off dollars |
|---|---|---|---|
| 1 (withdrawn) | Included the loan term from the public file. The result looked too good, so it was challenged: the term is revised after approval and encodes the outcome (loans with an odd-length term charge off at 28.8% vs 1.3%). | 0.961 | 62.6% |
| 2+ (reported) | Loan term removed under the timing rule; nothing else changed. | 0.6864 | 15.7% |

Baseline for both runs: AUC 0.6055, 13.7%. The dated note is in EVAL_PROTOCOL.md.

## FDD extraction checks
1. Grounding: is every extracted outlet number present in the Item 20 text the model was given?
| filings_checked | values_checked | values_found_in_item20_text |
|---|---|---|
| 26 | 182 | 178 |
2. Arithmetic: start + opened - exits = end (see 02_data_quality.md).
3. Brand check: the model's franchisor name exposed files catalogued under the wrong brand (02_data_quality.md).

Section locator iteration: version 1 matched cover-page boilerplate instead of the Item body (0 of 18 real Item 20 bodies); version 2 anchors on the official Item titles (see `item20_outlets` count in 02_data_quality.md).

## Limits
- Results are on public SBA data, not Lendy's book. Test years only include loans already resolved.
- A field-by-field human check of a fixed sample of filings against the source documents (EVAL_PROTOCOL.md) is still to be completed; the checks above are automated.
- No LLM-judge evaluation and no fair-lending testing yet.

