# AI output samples

Generated 2026-11-29 21:16 UTC by tools/generate_evidence.py from the live workspace.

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
### Edible Arrangements (PDF, ai_parse_document)
- Franchisor on the cover: Edible Arrangements, LLC; issued 2025; status **ACCEPTED_AFTER_RECHECK**; lowest confidence on outlet counts 1.0
- Franchised outlets, 2024: start 791, opened 2, terminations 91, non-renewals 22, reacquired 0, ceased other 0, end 680 → 14.3% left the system
- Initial investment $213500 to $587000; franchise fee $30000; royalty 5.0%; Item 19 figures provided: true; litigation matters: 3
- Quoted from Item 20: "Totals 2024 791 2 91 22 0 0 680"
### The Grounds Guys (PDF, ai_parse_document)
- Franchisor on the cover: THE GROUNDS GUYS SPV LLC; issued 2025; status **AUTO_ACCEPTED**; lowest confidence on outlet counts 1.0
- Franchised outlets, 2024: start 225, opened 31, terminations 21, non-renewals 3, reacquired 0, ceased other 4, end 228 → 12.4% left the system
- Initial investment $74570 to $224770; franchise fee $35000; royalty 5.5%; Item 19 figures provided: true; litigation matters: 4
- Quoted from Item 20: "Totals 2024 225 31 21 3 0 4 228"
### Window Genie (PDF, ai_parse_document)
- Franchisor on the cover: WINDOW GENIE SPV LLC; issued 2025; status **AUTO_ACCEPTED**; lowest confidence on outlet counts 0.98
- Franchised outlets, 2024: start 106, opened 8, terminations 6, non-renewals 1, reacquired 0, ceased other 4, end 103 → 10.4% left the system
- Initial investment $125600 to $300000; franchise fee $40000; royalty None%; Item 19 figures provided: true; litigation matters: 4
- Quoted from Item 20: "TOTALS 2024 106 8 6 1 0 4 103"

## 4. Second reading for a filing that failed a check (silver_fdd_second_reading)
| brand_name | why | second_reader_model | second_reading |
|---|---|---|---|
| Subway | first reading does not add up or has low confidence; reading by databricks-claude-sonnet-4-5 adds up and is us | databricks-claude-sonnet-4-5 | {"reacquired":139,"outlets_end":19502,"non_renewals":30,"item20_year":2024,"ceased_other":881,"evidence":"TOTAL\t2024\t20,133\t435\t4\t30\t139\t881\t19,502","outlets_star |
| Smoothie King | readers agree on start, opened and end but split the exits differently; reading by databricks-claude-sonnet-4- | databricks-claude-sonnet-4-5 | {"reacquired":0,"outlets_end":1048,"non_renewals":0,"item20_year":2022,"ceased_other":20,"evidence":"TOTAL\t2022\t995\t76\t3\t0\t0\t20\t1048","outlets_start":995,"outlets |

## 5. Default model output for pending loans (verbatim from gold_loan_scores, top of the queue)
| brand_name | st | amount | pd_pct | risk_band | reason_1 | reason_2 | fdd_risk_tier |
|---|---|---|---|---|---|---|---|
| Subway | IN | 295000 | 40.3 | High | Interest rate 7.75% | Brand lending history: 1629 earlier loans | Medium |
| Bark Mane | WI | 150000 | 33.5 | High | Loan amount $150,000 | Brand lending history: 1 earlier loans | No FDD on file |
| Made In The Shade | NC | 150000 | 32.5 | High | Loan amount $150,000 | Business age: Startup, Loan Funds will Open Business | No FDD on file |
| Premier Rentalpurchase | WV | 150000 | 31.8 | High | Brand's prior charge-off rate 25.6% (portfolio 8.8%) | Business age: not recorded | No FDD on file |
| Fastsigns | SC | 491000 | 31.4 | High | Industry sector: 33 | Loan amount $491,000 | No FDD on file |

