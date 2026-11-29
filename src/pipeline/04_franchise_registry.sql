-- GenAI inside the pipeline: read the located FDD Items and return structured underwriting facts.
-- The model may return null; it is told never to guess. Model and prompt version are stored on every row.

CREATE OR REFRESH MATERIALIZED VIEW silver_fdd_extracted
COMMENT 'Raw model output per FDD filing with the model name and prompt version.'
AS SELECT
  file_name, doc_chars,
  '${extract_endpoint}' AS extract_model,
  'fdd-facts-v2' AS prompt_version,
  ai_query(
    '${extract_endpoint}',
    concat(
      'You extract facts from a US Franchise Disclosure Document (FDD) for a bank credit analyst. ',
      'Use ONLY the text below. If a value is not stated, return null. Never estimate or invent. ',
      'Amounts are US dollars as plain numbers. For Item 20 use the FRANCHISED outlets systemwide row for the MOST RECENT year shown ',
      '(status of franchised outlets table: outlets at start of year, opened, terminations, non-renewals, reacquired by franchisor, ',
      'ceased operations for other reasons, outlets at end of year; and the transfers table). ',
      'item20_evidence must be a short verbatim snippet (max 200 characters) showing the row you used.\n\n',
      'franchisor_name is the franchisor named on the cover page.\n\n',
      '=== COVER PAGE ===\n', doc_head,
      '\n\n=== ITEM 3 LITIGATION ===\n', coalesce(item3, 'NOT FOUND'),
      '\n\n=== ITEM 5 INITIAL FEES ===\n', coalesce(item5, 'NOT FOUND'),
      '\n\n=== ITEM 6 OTHER FEES ===\n', coalesce(item6, 'NOT FOUND'),
      '\n\n=== ITEM 7 ESTIMATED INITIAL INVESTMENT ===\n', coalesce(item7, 'NOT FOUND'),
      '\n\n=== ITEM 19 FINANCIAL PERFORMANCE REPRESENTATIONS ===\n', coalesce(item19, 'NOT FOUND'),
      '\n\n=== ITEM 20 OUTLETS AND FRANCHISEE INFORMATION ===\n', coalesce(item20, 'NOT FOUND')
    ),
    responseFormat => '{"type":"json_schema","json_schema":{"name":"fdd_facts","strict":true,"schema":{"type":"object","additionalProperties":false,
      "properties":{
        "franchisor_name":{"type":["string","null"]},
        "item20_year":{"type":["integer","null"]},
        "outlets_start":{"type":["integer","null"]},
        "outlets_opened":{"type":["integer","null"]},
        "terminations":{"type":["integer","null"]},
        "non_renewals":{"type":["integer","null"]},
        "reacquired":{"type":["integer","null"]},
        "ceased_other":{"type":["integer","null"]},
        "outlets_end":{"type":["integer","null"]},
        "transfers":{"type":["integer","null"]},
        "initial_investment_low":{"type":["number","null"]},
        "initial_investment_high":{"type":["number","null"]},
        "initial_franchise_fee":{"type":["number","null"]},
        "royalty_pct":{"type":["number","null"]},
        "royalty_note":{"type":["string","null"]},
        "has_financial_performance_rep":{"type":["boolean","null"]},
        "avg_unit_revenue":{"type":["number","null"]},
        "litigation_disclosed":{"type":["boolean","null"]},
        "litigation_case_count":{"type":["integer","null"]},
        "item20_evidence":{"type":["string","null"]}},
      "required":["franchisor_name","item20_year","outlets_start","outlets_opened","terminations","non_renewals","reacquired","ceased_other","outlets_end","transfers","initial_investment_low","initial_investment_high","initial_franchise_fee","royalty_pct","royalty_note","has_financial_performance_rep","avg_unit_revenue","litigation_disclosed","litigation_case_count","item20_evidence"]}}}',
    modelParameters => named_struct('temperature', 0.0, 'max_tokens', 1500),
    failOnError => false
  ) AS ai
FROM silver_fdd_sections;

CREATE OR REFRESH MATERIALIZED VIEW silver_franchise_registry (
  CONSTRAINT extraction_succeeded EXPECT (extract_error IS NULL),
  CONSTRAINT document_matches_expected_brand EXPECT (brand_verified),
  CONSTRAINT outlets_reconcile EXPECT (outlets_start IS NULL OR outlets_end IS NULL OR
    abs(outlets_start + coalesce(outlets_opened,0) - coalesce(terminations,0) - coalesce(non_renewals,0)
        - coalesce(reacquired,0) - coalesce(ceased_other,0) - outlets_end) <= 1)
)
COMMENT 'Franchise registry: one row per FDD filing with facts extracted by the model, joined to the manifest brand. brand_verified = the franchisor named in the document matches the brand the file was catalogued under; unverified filings are excluded from gold.'
AS SELECT
  m.expected_brand AS brand_name, m.sba_name_regex, e.file_name, m.source_archive, e.doc_chars,
  coalesce(upper(f.franchisor_name) RLIKE m.doc_name_regex, false) AS brand_verified,
  f.*,
  round((coalesce(f.terminations,0) + coalesce(f.non_renewals,0) + coalesce(f.reacquired,0) + coalesce(f.ceased_other,0))
        / nullif(f.outlets_start, 0), 4) AS outlet_exit_rate,
  round((f.outlets_end - f.outlets_start) / nullif(f.outlets_start, 0), 4) AS outlet_net_growth,
  e.extract_model, e.prompt_version, e.ai.errorMessage AS extract_error
FROM silver_fdd_extracted e
JOIN bronze_fdd_manifest m ON m.file_name = e.file_name
LEFT JOIN LATERAL (SELECT from_json(e.ai.result,
  'franchisor_name STRING, item20_year INT, outlets_start INT, outlets_opened INT, terminations INT, non_renewals INT, reacquired INT, ceased_other INT, outlets_end INT, transfers INT, initial_investment_low DOUBLE, initial_investment_high DOUBLE, initial_franchise_fee DOUBLE, royalty_pct DOUBLE, royalty_note STRING, has_financial_performance_rep BOOLEAN, avg_unit_revenue DOUBLE, litigation_disclosed BOOLEAN, litigation_case_count INT, item20_evidence STRING') AS j) x ON true
LEFT JOIN LATERAL (SELECT x.j.*) f ON true;
