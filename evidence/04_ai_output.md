# AI output samples

Generated 2026-11-29 18:21 UTC by tools/generate_evidence.py from the live workspace.

Real output of the two intelligent steps: FDD facts extracted by a foundation model in the pipeline, and default probabilities with reasons from the trained model.

## FDD facts extracted by the model inside the pipeline (verbatim from `silver_franchise_registry`)
The model is given only the located Items of one filing and must return null rather than guess (`src/pipeline/04_franchise_registry.sql`).

### Experimac
- Franchisor named in the document: Experimac Franchising, LLC
- Outlets, 2016: start 17, opened 60, terminations 0, non-renewals 0, reacquired 0, ceased other 5, end 72 → exit rate 29.4%
- Initial investment $139557.0 to $316140.0; initial franchise fee $49500.0; royalty 6.0%; Item 19 performance representation: false; litigation matters: 2
- Evidence quoted by the model from Item 20: "2016 17 60 0 0 0 5 72"
- Model `databricks-claude-sonnet-4-5`, prompt `fdd-facts-v2`
### 360 Painting
- Franchisor named in the document: 360 Painting, LLC
- Outlets, 2019: start 101, opened 44, terminations 2, non-renewals 0, reacquired 0, ceased other 26, end 117 → exit rate 27.7%
- Initial investment $99125.0 to $139500.0; initial franchise fee $60000.0; royalty 6.0%; Item 19 performance representation: true; litigation matters: 1
- Evidence quoted by the model from Item 20: "Total (US) 2019: 101, 44, 2, 0, 0, 26, 117"
- Model `databricks-claude-sonnet-4-5`, prompt `fdd-facts-v2`
### Zoup!
- Franchisor named in the document: ZOUP!® SYSTEMS, L.L.C.
- Outlets, 2020: start 80, opened 2, terminations 0, non-renewals 0, reacquired 4, ceased other 11, end 67 → exit rate 18.8%
- Initial investment $357900.0 to $675500.0; initial franchise fee $39900.0; royalty 6.0%; Item 19 performance representation: true; litigation matters: 0
- Evidence quoted by the model from Item 20: "Franchised Totals 2020: 80 start, 2 opened, 0 terminations, 0 non-renewals, 4 reacquired, 11 ceased other, 67 end"
- Model `databricks-claude-sonnet-4-5`, prompt `fdd-facts-v2`
### Wayback Burgers
- Franchisor named in the document: JAKE'S FRANCHISING LLC
- Outlets, 2018: start 134, opened 16, terminations 10, non-renewals 1, reacquired 3, ceased other 2, end 134 → exit rate 11.9%
- Initial investment $209000.0 to $524500.0; initial franchise fee $35000.0; royalty 5.0%; Item 19 performance representation: false; litigation matters: 0
- Evidence quoted by the model from Item 20: "Franchised 2018 134 16 10 1 3 2 134"
- Model `databricks-claude-sonnet-4-5`, prompt `fdd-facts-v2`
### Vision Source
- Franchisor named in the document: VISION SOURCE, LLC
- Outlets, 2022: start 3139, opened 184, terminations 122, non-renewals 164, reacquired 0, ceased other 45, end 2992 → exit rate 10.5%
- Initial investment $500.0 to $333300.0; initial franchise fee $0.0; royalty 2.5%; Item 19 performance representation: false; litigation matters: 0
- Evidence quoted by the model from Item 20: "Franchised 2022 3,139 184 122 164 0 45 2,992"
- Model `databricks-claude-sonnet-4-5`, prompt `fdd-facts-v2`
### Pillar To Post
- Franchisor named in the document: Pillar To Post, Inc.
- Outlets, 2022: start 485, opened 41, terminations 35, non-renewals 16, reacquired 0, ceased other 0, end 475 → exit rate 10.5%
- Initial investment $65560.0 to $78235.0; initial franchise fee $45900.0; royalty 7.0%; Item 19 performance representation: false; litigation matters: 5
- Evidence quoted by the model from Item 20: "2022 485 41 35 16 0 0 475"
- Model `databricks-claude-sonnet-4-5`, prompt `fdd-facts-v2`
### Snap Fitness
- Franchisor named in the document: Snap Fitness, Inc.
- Outlets, 2019: start 861, opened 7, terminations 69, non-renewals 3, reacquired 0, ceased other 4, end 792 → exit rate 8.8%
- Initial investment $144798.0 to $478762.0; initial franchise fee $29500.0; royalty None%; Item 19 performance representation: true; litigation matters: 4
- Evidence quoted by the model from Item 20: "2019 861 7 69 3 0 4 792 Total"
- Model `databricks-claude-sonnet-4-5`, prompt `fdd-facts-v2`

## Default model output for pending loans (verbatim from `gold_loan_scores`, top of the queue)
| brand_name | project_state | amount | default_prob_pct | risk_band | reason_1 | reason_2 | reason_3 | fdd_risk_tier |
|---|---|---|---|---|---|---|---|---|
| Subway | IN | 295000.0 | 36.6 | High | Interest rate 7.75% | Business age: not recorded | Loan amount $295,000 | No FDD on file |
| Made In The Shade | NC | 150000.0 | 35.7 | High | Loan amount $150,000 | Business age: Startup, Loan Funds will Open Business | Brand's prior charge-off rate 6.8% (portfolio 8.8%) | No FDD on file |
| Bark Mane | WI | 150000.0 | 34.9 | High | Loan amount $150,000 | Brand lending history: 1 earlier loans | Business age: Startup, Loan Funds will Open Business | No FDD on file |
| Bumpers Americas Favorite Food | TX | 250000.0 | 32.6 | High | Brand lending history: 0 earlier loans | Business age: Startup, Loan Funds will Open Business | Interest rate 9.50% | No FDD on file |
| New Creations | OH | 150000.0 | 32.6 | High | Loan amount $150,000 | Business age: Startup, Loan Funds will Open Business | Processing method: Preferred Lenders Program | No FDD on file |
| Twisted Sugar | TN | 474000.0 | 32.1 | High | Brand lending history: 3 earlier loans | Business age: Startup, Loan Funds will Open Business | Brand's prior charge-off rate 6.8% (portfolio 8.8%) | No FDD on file |

