-- GenAI inside the pipeline: ai_extract reads the located FDD Items and returns typed underwriting facts,
-- each with a confidence score and a citation (character span in the text it was given).
-- Streaming table: each filing is extracted once, when it lands.

CREATE OR REFRESH STREAMING TABLE silver_fdd_facts
COMMENT 'ai_extract output per FDD filing: every field carries value, confidence_score and citation_ids.'
AS SELECT
  file_name, source_format, doc_chars,
  'ai_extract 2.1' AS extract_function,
  'fdd-facts-v3' AS schema_version,
  ai_extract(
    concat(
      '=== COVER PAGE ===\n', doc_head,
      '\n\n=== ITEM 3 LITIGATION ===\n', coalesce(item3, 'NOT FOUND'),
      '\n\n=== ITEM 5 INITIAL FEES ===\n', coalesce(item5, 'NOT FOUND'),
      '\n\n=== ITEM 6 OTHER FEES ===\n', coalesce(item6, 'NOT FOUND'),
      '\n\n=== ITEM 7 ESTIMATED INITIAL INVESTMENT ===\n', coalesce(item7, 'NOT FOUND'),
      '\n\n=== ITEM 19 FINANCIAL PERFORMANCE REPRESENTATIONS ===\n', coalesce(item19, 'NOT FOUND'),
      '\n\n=== ITEM 20 OUTLETS AND FRANCHISEE INFORMATION ===\n', coalesce(item20, 'NOT FOUND')
    ),
    '{
      "franchisor_name": {"type": "string", "description": "Legal name of the franchisor on the cover page"},
      "brand_trade_name": {"type": "string", "description": "Consumer-facing brand or trade name of the franchise"},
      "issuance_year": {"type": "integer", "description": "Year the disclosure document was issued (issuance date on the cover page)"},
      "item20_year": {"type": "integer", "description": "Most recent year shown in the Item 20 tables"},
      "outlets_start": {"type": "integer", "description": "FRANCHISED outlets at the start of the most recent year, systemwide total"},
      "outlets_opened": {"type": "integer", "description": "Franchised outlets opened in the most recent year, systemwide total row of the Status of Franchised Outlets table"},
      "terminations": {"type": "integer", "description": "Franchised outlet terminations in the most recent year, systemwide total"},
      "non_renewals": {"type": "integer", "description": "Franchised outlet non-renewals in the most recent year, systemwide total"},
      "reacquired": {"type": "integer", "description": "Franchised outlets reacquired by the franchisor in the most recent year, systemwide total"},
      "ceased_other": {"type": "integer", "description": "Franchised outlets that ceased operations for other reasons in the most recent year, systemwide total"},
      "outlets_end": {"type": "integer", "description": "FRANCHISED outlets at the end of the most recent year, systemwide total"},
      "transfers": {"type": "integer", "description": "Total transfers of outlets to new owners in the most recent year (Item 20 transfers table)"},
      "initial_investment_low": {"type": "number", "description": "Low end of the total estimated initial investment in US dollars (Item 7 total row, standard single unit)"},
      "initial_investment_high": {"type": "number", "description": "High end of the total estimated initial investment in US dollars (Item 7 total row, standard single unit)"},
      "initial_franchise_fee": {"type": "number", "description": "Standard initial franchise fee in US dollars for one unit (Item 5)"},
      "royalty_pct": {"type": "number", "description": "Ongoing royalty as a percent of gross sales (Item 6); null if the royalty is a flat amount"},
      "royalty_note": {"type": "string", "description": "Short description of the royalty terms as stated in Item 6"},
      "has_financial_performance_rep": {"type": "boolean", "description": "True if Item 19 provides a financial performance representation; false if the franchisor states it does not make one"},
      "avg_unit_revenue": {"type": "number", "description": "Average annual gross sales or revenue per franchised outlet in US dollars, if stated in Item 19"},
      "litigation_case_count": {"type": "integer", "description": "Number of distinct litigation matters disclosed in Item 3; 0 if none are required to be disclosed"},
      "item20_evidence": {"type": "string", "description": "Verbatim snippet (max 200 characters) of the Item 20 total row used for the franchised outlet counts"}
    }',
    map('version', '2.1', 'enableCitations', 'true', 'enableConfidenceScores', 'true',
        'instructions', 'These are sections of a US Franchise Disclosure Document, read for a bank credit analyst. Use only the text given. If a value is not stated, return null; never estimate. Item 20 Table 3 (Status of Franchised Outlets) has its columns in this order, fixed by the FTC Franchise Rule: State, Year, Outlets at Start of Year, Outlets Opened, Terminations, Non-Renewals, Reacquired by Franchisor, Ceased Operations - Other Reasons, Outlets at End of the Year. Use the systemwide TOTAL row for the most recent year, for FRANCHISED outlets only: not a single state and not company-owned outlets.')
  ) AS extracted,
  current_timestamp() AS extracted_at
FROM STREAM(silver_fdd_items);

-- Second reader: a frontier model from a different family reads Item 20 on its own for every filing.
-- A filing's outlet counts are auto-accepted only when the two readers agree and the numbers add up.
CREATE OR REFRESH STREAMING TABLE silver_fdd_second_reading
COMMENT 'Independent second reading of Item 20 (outlet counts) by a frontier model, one row per filing.'
AS SELECT
  f.file_name,
  '${extract_endpoint}' AS second_reader_model,
  'item20-second-reading-v1' AS prompt_version,
  ai_query(
    '${extract_endpoint}',
    concat(
      'You read Item 20 of a US Franchise Disclosure Document for a bank credit analyst. Use ONLY the text below. ',
      'Return the systemwide TOTAL row for FRANCHISED outlets for the MOST RECENT year in the Status of Franchised Outlets table. ',
      'Column order is fixed by the FTC Franchise Rule: Outlets at Start of Year, Outlets Opened, Terminations, Non-Renewals, ',
      'Reacquired by Franchisor, Ceased Operations - Other Reasons, Outlets at End of the Year. ',
      'Some filings are marked (redline) versions in which an old value and its replacement run together, for example 172193 ',
      'meaning 172 was replaced by 193; in that case use the replacement value. If a value is not stated return null. Never estimate. ',
      'evidence must be a verbatim snippet (max 200 characters) of the row you used.\n\n', i.item20),
    responseFormat => '{"type":"json_schema","json_schema":{"name":"item20","strict":true,"schema":{"type":"object","additionalProperties":false,
      "properties":{"item20_year":{"type":["integer","null"]},"outlets_start":{"type":["integer","null"]},"outlets_opened":{"type":["integer","null"]},
        "terminations":{"type":["integer","null"]},"non_renewals":{"type":["integer","null"]},"reacquired":{"type":["integer","null"]},
        "ceased_other":{"type":["integer","null"]},"outlets_end":{"type":["integer","null"]},"evidence":{"type":["string","null"]}},
      "required":["item20_year","outlets_start","outlets_opened","terminations","non_renewals","reacquired","ceased_other","outlets_end","evidence"]}}}',
    modelParameters => named_struct('temperature', 0.0, 'max_tokens', 800),
    failOnError => false
  ) AS ai,
  current_timestamp() AS read_at
FROM STREAM(silver_fdd_facts) f
JOIN silver_fdd_items i ON i.file_name = f.file_name
WHERE i.item20 IS NOT NULL;
