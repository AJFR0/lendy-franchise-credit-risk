# AI evaluation and iteration

Generated 2026-11-29 21:16 UTC by tools/generate_evidence.py from the live workspace.

How the default model and the FDD extraction were judged: a baseline fixed in advance, MLflow LLM judges from another model family, automated checks, and what was changed after each finding.

## Default model vs the baseline fixed in EVAL_PROTOCOL.md (model version 8)
Train: 23381 resolved loans approved FY2010-2016. Test: 13239 resolved loans approved FY2017-2019 (charge-off rate 12.5%). Features: only what was known at approval.

| metric | model | baseline_brand_history_only |
|---|---|---|
| auc | 0.6922 | 0.6245 |
| ks | 0.2759 | 0.1851 |
| top_decile_chargeoff_rate | 0.2855 | 0.2276 |
| top_decile_share_of_chargeoff_dollars | 0.1708 | 0.1545 |
| top_decile_share_of_chargeoff_loans | 0.2285 | 0.1832 |

Main measure (share of charged-off dollars in the riskiest 10% of test loans): model **17.1%** vs baseline **15.4%**. The no-claim rule is not triggered.

Risk bands on the held-out years:
| risk_band | loans | chargeoff_rate_pct |
|---|---|---|
| High | 2237 | 25.5 |
| Medium | 4153 | 14.8 |
| Low | 6849 | 6.8 |

## FDD extraction judged by MLflow (mlflow.genai.evaluate, Guidelines judges, judge model `databricks-gpt-5-4`)
The judge is a different model family from both readers. Judges were not tuned to pass; failures are listed with the judge's reason.
| judge | source_format | filings | passed |
|---|---|---|---|
| counts_match_source | pdf | 28 | 27 |
| counts_match_source | text | 26 | 22 |
| nothing_invented | pdf | 28 | 24 |
| nothing_invented | text | 26 | 18 |
| right_row_used | pdf | 28 | 27 |
| right_row_used | text | 26 | 22 |

Failures:
| brand_name | fmt | review_status | judge | judge_reason |
|---|---|---|---|---|
| Christian Brothers Automotive | text | ACCEPTED_AFTER_RECHECK | counts_match_source | The applicable guideline requires each non-null outlet count in the response to equal the corresponding value in the Item 20 text for the stated year, using the replaceme |
| Christian Brothers Automotive | text | ACCEPTED_AFTER_RECHECK | nothing_invented | The guideline says every number in the response must be present in the request text, and for redline-style concatenations the replacement value is the correct one. The re |
| Christian Brothers Automotive | text | ACCEPTED_AFTER_RECHECK | right_row_used | The guideline requires the counts to come from the systemwide TOTAL row for FRANCHISED outlets for the most recent year, using the replacement values in redline text. The |
| Dickey's Barbecue Pit | pdf | AUTO_ACCEPTED | counts_match_source | The guideline requires each non-null outlet count in the response to equal the corresponding value in the Item 20 text for the stated year, using replacement values where |
| Dickey's Barbecue Pit | pdf | AUTO_ACCEPTED | nothing_invented | The guideline says every number in the response must be present in the request text, and redline-style concatenations should use the replacement value. The response inclu |
| Dickey's Barbecue Pit | pdf | AUTO_ACCEPTED | right_row_used | The guideline requires the counts to come from the systemwide TOTAL for FRANCHISED outlets for the most recent year shown, using replacement values in any redline text. T |
| Domino's Pizza | text | NEEDS_REVIEW | counts_match_source | The applicable guideline requires each non-null outlet count in the response to equal the corresponding value in the Item 20 text for the stated year, using replacement v |
| Domino's Pizza | text | NEEDS_REVIEW | nothing_invented | The guideline says every number in the response must be present in the request text, and the response must not contain estimates or values computed by the responder. The  |

## Automated checks on the extraction
Is every accepted outlet count present in the Item 20 text the model was given?
| filings_checked | values_checked | values_found_in_source_text |
|---|---|---|
| 52 | 364 | 361 |

## Iterations (quality chosen over a better-looking number)
| # | What happened | Result |
|---|---|---|
| 1 | Model run 1 used the loan term from the public file. The result looked too good and was challenged: the term is revised after approval (odd-length terms charge off at 28.8% vs 1.3%). Withdrawn. | AUC 0.961 → 0.6922 after removing the field; top-decile dollars 62.6% → 17.1% (baseline 15.4%) |
| 2 | Native `ai_extract` replaced a single `ai_query` call. On the same text filings its outlet counts added up less often, mainly on marked-up filings. First fix: re-read only the filings that failed the arithmetic check. | see the reader comparison below |
| 3 | The MLflow judges then found errors the arithmetic check cannot see (two exit categories swapped, off-by-one values) in filings that had been accepted. Second fix: a second model reads Item 20 of every filing, and a filing is auto-accepted only when both readers agree. One judge also failed almost every filing because the task statement given to it asked for one number while the answer has seven; its own reasons confirmed the numbers were in the source. The task statement was corrected; no guideline was relaxed. | see the judge history below |
| 4 | The first Item locator matched cover-page boilerplate; rewritten to anchor on the official Item titles. | Items found: see 02_data_quality.md |

| same_text_filings | ai_query_only_adds_up | ai_extract_first_reading_adds_up | accepted_with_two_readers |
|---|---|---|---|
| 26 | 24 | 20 | 24 |
Reader comparison on the same text filings. `ai_query_only` is a snapshot of the earlier build (`eval_baseline_ai_query_extraction`).

Judge history, one row per evaluation run (gold_extraction_eval_history):
| run_at | pipeline_design | judge | passed | filings |
|---|---|---|---|---|
| 11-29 20:09 | v1: second reading only when the arithmetic check fails | counts_match_source | 41 | 51 |
| 11-29 20:09 | v1: second reading only when the arithmetic check fails | nothing_invented | 7 | 51 |
| 11-29 20:09 | v1: second reading only when the arithmetic check fails | right_row_used | 41 | 51 |
| 11-29 20:18 | v2: two independent readers on Item 20 | counts_match_source | 47 | 51 |
| 11-29 20:18 | v2: two independent readers on Item 20 | nothing_invented | 41 | 51 |
| 11-29 20:18 | v2: two independent readers on Item 20 | right_row_used | 48 | 51 |
| 11-29 20:44 | v2: two independent readers on Item 20 | counts_match_source | 50 | 54 |
| 11-29 20:44 | v2: two independent readers on Item 20 | nothing_invented | 42 | 54 |
| 11-29 20:44 | v2: two independent readers on Item 20 | right_row_used | 49 | 54 |
| 11-29 20:57 | v2: two independent readers on Item 20 | counts_match_source | 49 | 54 |
| 11-29 20:57 | v2: two independent readers on Item 20 | nothing_invented | 42 | 54 |
| 11-29 20:57 | v2: two independent readers on Item 20 | right_row_used | 49 | 54 |

## Limits
Public SBA data, resolved loans only. FDD facts are context, not model inputs. A human field-by-field check on a fixed sample (EVAL_PROTOCOL.md) and fair-lending testing are still to do.

