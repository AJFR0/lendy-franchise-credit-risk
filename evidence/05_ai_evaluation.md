# AI evaluation and iteration

Generated 2026-11-30 01:47 UTC by tools/generate_evidence.py from the live workspace.

How the default model and the FDD extraction were judged: a baseline fixed in advance, MLflow LLM judges from another model family, automated checks, and what was changed after each finding.

## Default model vs the baseline fixed in EVAL_PROTOCOL.md (model version 11)
Train: 23381 resolved loans approved FY2010-2016. Test: 13239 resolved loans approved FY2017-2019 (charge-off rate 12.5%). Features: only what was known at approval.

| metric | model | baseline_brand_history_only |
|---|---|---|
| auc | 0.6897 | 0.6267 |
| ks | 0.2792 | 0.1904 |
| top_decile_chargeoff_rate | 0.2659 | 0.2281 |
| top_decile_share_of_chargeoff_dollars | 0.1615 | 0.1551 |
| top_decile_share_of_chargeoff_loans | 0.2128 | 0.1826 |

Main measure (share of charged-off dollars in the riskiest 10% of test loans): model **16.2%** vs baseline **15.5%**. The no-claim rule is not triggered.

Risk bands on the held-out years:
| risk_band | loans | chargeoff_rate_pct |
|---|---|---|
| High | 2317 | 24.8 |
| Medium | 4254 | 15.0 |
| Low | 6668 | 6.6 |

## FDD extraction judged by MLflow (mlflow.genai.evaluate, Guidelines judges, judge model `databricks-gpt-5-4`)
The judge is a different model family from both readers. Judges were not tuned to pass; failures are listed with the judge's reason.
| judge | source_format | filings | passed |
|---|---|---|---|
| counts_match_source | pdf | 110 | 103 |
| counts_match_source | text | 26 | 22 |
| nothing_invented | pdf | 110 | 75 |
| nothing_invented | text | 26 | 19 |
| right_row_used | pdf | 110 | 99 |
| right_row_used | text | 26 | 23 |

Failures (first 5 rows):
| brand_name | fmt | review_status | judge | judge_reason |
|---|---|---|---|---|
| American Family Care | pdf | AUTO_ACCEPTED | nothing_invented | The guideline says every number in the response must be present in the request text, and the response must not contain estimates or computed values. The numeric fields in |
| Best Western | pdf | AUTO_ACCEPTED | nothing_invented | The guideline requires that every number in the response must be present in the request text, and that no values be estimated or computed. The numeric fields in the respo |
| Bumble Bee Blinds | pdf | AUTO_ACCEPTED | nothing_invented | The guideline says every number in the response must be present in the request text, and null is acceptable when the request does not state the value; the response must n |
| Bumble Bee Blinds | pdf | AUTO_ACCEPTED | right_row_used | The guideline requires the counts to come from the systemwide TOTAL for FRANCHISED outlets for the most recent year shown in the request, not company-owned, not a single  |
| Cabinet IQ | pdf | AUTO_ACCEPTED | nothing_invented | The guideline says every number in the response must be present in the request text, and numbers computed by the responder are not allowed. The response includes the numb |

## Automated checks on the extraction
Is every accepted outlet count present in the Item 20 text the model was given?
| filings_checked | values_checked | values_found_in_source_text |
|---|---|---|
| 127 | 889 | 882 |

## Iterations (quality chosen over a better-looking number)
| # | What happened | Result |
|---|---|---|
| 1 | Model run 1 used the loan term from the public file. The result looked too good and was challenged: the term is revised after approval (odd-length terms charge off at 28.8% vs 1.3%). Withdrawn. | AUC 0.961 → 0.6897 after removing the field; top-decile dollars 62.6% → 16.2% (baseline 15.5%) |
| 2 | Native `ai_extract` replaced a single `ai_query` call. On the same text filings its outlet counts added up less often, mainly on marked-up filings. First fix: re-read only the filings that failed the arithmetic check. | see the reader comparison below |
| 3 | The MLflow judges then found errors the arithmetic check cannot see (two exit categories swapped, off-by-one values) in filings that had been accepted. Second fix: a second model reads Item 20 of every filing, and a filing is auto-accepted only when both readers agree. One judge also failed almost every filing because the task statement given to it asked for one number while the answer has seven; its own reasons confirmed the numbers were in the source. The task statement was corrected; no guideline was relaxed. | see the judge history below |
| 4 | The first Item locator matched cover-page boilerplate; rewritten to anchor on the official Item titles. | Items found: see 02_data_quality.md |

| same_text_filings | ai_query_only_adds_up | ai_extract_first_reading_adds_up | accepted_with_two_readers |
|---|---|---|---|
| 26 | 24 | 20 | 24 |
Reader comparison on the same text filings. `ai_query_only` is a snapshot of the earlier build (`eval_baseline_ai_query_extraction`).

Judge history, one row per evaluation run, filings passed per judge (gold_extraction_eval_history, times in UTC):
| run_at | pipeline_design | filings | counts_match_source | right_row_used | nothing_invented |
|---|---|---|---|---|---|
| 11-29 20:09 | v1: second reading only when the arithmetic check fails | 51 | 41 | 41 | 7 |
| 11-29 20:18 | v2: two independent readers on Item 20 | 51 | 47 | 48 | 41 |
| 11-29 20:44 | v2: two independent readers on Item 20 | 54 | 50 | 49 | 42 |
| 11-29 20:57 | v2: two independent readers on Item 20 | 54 | 49 | 49 | 42 |
| 11-30 01:08 | v2: two independent readers on Item 20 | 102 | 93 | 95 | 75 |
| 11-30 01:31 | v2: two independent readers on Item 20 | 132 | 122 | 118 | 87 |
| 11-30 01:38 | v2: two independent readers on Item 20 | 136 | 125 | 122 | 94 |

## Limits
Public SBA data, resolved loans only. FDD facts are context, not model inputs. A human field-by-field check on a fixed sample (EVAL_PROTOCOL.md) and fair-lending testing are still to do.

