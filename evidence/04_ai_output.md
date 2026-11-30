# AI output samples

Generated 2026-11-30 01:40 UTC by tools/generate_evidence.py from the live workspace.

Real output of every AI step: ai_parse_document on a PDF, ai_extract with confidence and citations, the second reader, and the default model's probabilities with reasons.

## 1. `ai_parse_document` on a filed PDF (`The_UPS_Store_2025.pdf`)
Element types returned for the pages parsed (silver_fdd_parsed):
| element_type | elements |
|---|---|
| text | 191 |
| page_footer | 129 |
| section_header | 128 |
| page_number | 123 |
| table | 71 |
| footnote | 8 |
| title | 5 |
| figure | 2 |

Start of Item 20 as located in the parsed text (tables arrive as HTML with their headers; long state tables are condensed to header and total rows):
```
ITEM 20 OUTLETS AND FRANCHISEE INFORMATION All year-end numbers appearing in the tables below are as of December 31 in each year. The tables below list all Centers in our system, regardless of the type of site at which they operate. Table No. 1 Systemwide Outlet Summary For years 2022 to 2024 <table><tr><th>Column 1</th><th>Column 2</th><th>Column 3</th><th>Column 4</th><th>Column 5</th></tr><tr><th>Outlet Type</th><th>Year</th><th>Outlets at the Start of the Year</th><th>Outlets at the End of the Year</th><th>Net 
```

## 2. `ai_extract` raw output for the same filing (silver_fdd_facts): value, confidence and citation per field
```json
{"outlets_start":{"citation_ids":[3],"confidence_score":1,"value":5232},"outlets_end":{"citation_ids":[3],"confidence_score":1,"value":5350},"initial_investment_low":{"citation_ids":[6],"confidence_score":1,"value":216417},"royalty_pct":{"citation_ids":[8],"confidence_score":1,"value":5}}
```

## 3. Facts in the franchise registry (verbatim from silver_franchise_registry)
### 9Round (PDF, ai_parse_document)
- Franchisor on the cover: 9ROUND FRANCHISING, LLC; issued 2025; status **AUTO_ACCEPTED**; lowest confidence on outlet counts 1.0
- Franchised outlets, 2024: start 275, opened 4, terminations 66, non-renewals 12, reacquired 0, ceased other 2, end 199 → 29.1% left the system
- Initial investment $149449 to $416300; franchise fee $24900; royalty 6.0%; Item 19 figures provided: false; litigation matters: 0
- Quoted from Item 20: "Totals 2024 275 4 66 12 0 2 199"
### Dickey's Barbecue Pit (PDF, ai_parse_document)
- Franchisor on the cover: DICKEY'S BARBECUE RESTAURANTS, INC.; issued 2025; status **ACCEPTED_AFTER_RECHECK**; lowest confidence on outlet counts 1.0
- Franchised outlets, 2024: start 459, opened 20, terminations 3, non-renewals 0, reacquired 0, ceased other 99, end 377 → 22.2% left the system
- Initial investment $210105 to $328589; franchise fee $20000; royalty 6.0%; Item 19 figures provided: false; litigation matters: 6
- Quoted from Item 20: "Totals (U.S. and International) 2024 459 20 3 0 0 99 377"
### Crispy Cones (PDF, ai_parse_document)
- Franchisor on the cover: Crispy Cones Franchising, LLC; issued 2026; status **ACCEPTED_AFTER_RECHECK**; lowest confidence on outlet counts 0.3
- Franchised outlets, 2025: start 5, opened 14, terminations 1, non-renewals 0, reacquired 0, ceased other 0, end 18 → 20.0% left the system
- Initial investment $373650 to $581900; franchise fee $35000; royalty 5.0%; Item 19 figures provided: true; litigation matters: 0
- Quoted from Item 20: "Totals 2025 5 14 1 0 0 0 18"
### Cabinet IQ (PDF, ai_parse_document)
- Franchisor on the cover: Cabinet IQ Franchising, LLC; issued 2026; status **AUTO_ACCEPTED**; lowest confidence on outlet counts 1.0
- Franchised outlets, 2025: start 21, opened 36, terminations 1, non-renewals 0, reacquired 0, ceased other 3, end 53 → 19.1% left the system
- Initial investment $308350 to $482750; franchise fee $59500; royalty 6.0%; Item 19 figures provided: true; litigation matters: 0
- Quoted from Item 20: "2025 | 21 | 36 | 1 | 0 | 0 | 0 | 3 | 53"
### Voda Cleaning & Restoration (PDF, ai_parse_document)
- Franchisor on the cover: FPB DNA CLEANING AND RESTORATION LLC; issued 2026; status **AUTO_ACCEPTED**; lowest confidence on outlet counts 1.0
- Franchised outlets, 2025: start 58, opened 57, terminations 1, non-renewals 0, reacquired 0, ceased other 9, end 105 → 17.2% left the system
- Initial investment $206659 to $376873; franchise fee $59500; royalty 7.0%; Item 19 figures provided: true; litigation matters: 0
- Quoted from Item 20: "Total | 2025 | 58 | 57 | 1 | 0 | 0 | 9 | 105"

## 4. Second reading for a filing that failed a check (silver_fdd_second_reading)
| brand_name | why | second_reader_model | second_reading |
|---|---|---|---|
| Subway | first reading does not add up or has low confidence; reading by databricks-claude-sonnet-4-5 adds up and is us | databricks-claude-sonnet-4-5 | {"reacquired":139,"outlets_end":19502,"non_renewals":30,"item20_year":2024,"ceased_other":881,"evidence":"TOTAL\t2024\t20,133\t435\t4\t30\t139\t881\t19,502","outlets_star |
| Domino's Pizza | first reading does not add up or has low confidence; reading by databricks-claude-sonnet-4-5 adds up and is us | databricks-claude-sonnet-4-5 | {"reacquired":2,"outlets_end":6948,"non_renewals":2,"item20_year":2025,"ceased_other":4,"evidence":"Totals\t2025\t6751\t214\t9\t2\t2\t4\t6948","outlets_start":6751,"outle |

## 5. Default model output for pending loans (verbatim from gold_loan_scores, top of the queue)
| brand_name | st | amount | pd_pct | risk_band | reason_1 | reason_2 | fdd_risk_tier |
|---|---|---|---|---|---|---|---|
| Subway | IN | 295000 | 41.1 | High | Interest rate 7.75% | Brand lending history: 1629 earlier loans | Medium |
| Anytime Fitness | NC | 700000 | 36.1 | High | Brand lending history: 991 earlier loans | Business age: not recorded | Medium |
| Shredder Indoor Ski And Snowboard School | MN | 250000 | 34.0 | High | Interest rate 7.75% | Brand's prior charge-off rate 19.2% (portfolio 8.8%) | No FDD on file |
| Image360 | MN | 747200 | 33.5 | High | Brand's prior charge-off rate 19.4% (portfolio 8.8%) | Industry sector: 33 | No FDD on file |
| Subway | CT | 550000 | 33.2 | High | Interest rate 7.75% | Brand lending history: 1628 earlier loans | Medium |

