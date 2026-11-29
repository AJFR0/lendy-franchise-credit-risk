-- Franchise registry: combine the two readings of each filing, apply the checks, and give every filing a review status.

CREATE OR REFRESH MATERIALIZED VIEW silver_franchise_registry (
  CONSTRAINT extraction_succeeded EXPECT (extract_error IS NULL),
  CONSTRAINT document_matches_expected_brand EXPECT (brand_verified),
  CONSTRAINT outlet_counts_usable EXPECT (review_status IN ('AUTO_ACCEPTED', 'ACCEPTED_AFTER_RECHECK', 'HELD_BACK'))
)
COMMENT 'Franchise registry: one row per catalogued FDD filing with extracted facts, checks and a review status. AUTO_ACCEPTED = two independent readers agree on the outlet counts and the counts add up; ACCEPTED_AFTER_RECHECK = the readers differ and the reading that adds up is used (or they differ only in how exits are split between categories); NEEDS_REVIEW = no reading can be trusted, a person should look; HELD_BACK = the document does not belong to the brand it was catalogued under. Only accepted filings reach gold.'
AS
WITH manifest AS (
  SELECT file_name, expected_brand, sba_name_regex, doc_name_regex, source_archive
  FROM bronze_fdd_manifest
  QUALIFY row_number() OVER (PARTITION BY file_name ORDER BY _ingested_at DESC) = 1
),
f AS (
  SELECT file_name, source_format, doc_chars, extract_function, schema_version, extracted_at,
    extracted:error_message::STRING AS extract_error,
    extracted:response:franchisor_name:value::STRING AS franchisor_name,
    extracted:response:brand_trade_name:value::STRING AS brand_trade_name,
    extracted:response:issuance_year:value::INT AS issuance_year,
    extracted:response:item20_year:value::INT AS x_item20_year,
    extracted:response:outlets_start:value::INT AS x_start,
    coalesce(extracted:response:outlets_opened:value::INT, 0) AS x_opened,
    coalesce(extracted:response:terminations:value::INT, 0) AS x_term,
    coalesce(extracted:response:non_renewals:value::INT, 0) AS x_nonrenew,
    coalesce(extracted:response:reacquired:value::INT, 0) AS x_reacq,
    coalesce(extracted:response:ceased_other:value::INT, 0) AS x_ceased,
    extracted:response:outlets_end:value::INT AS x_end,
    extracted:response:transfers:value::INT AS transfers,
    extracted:response:initial_investment_low:value::DOUBLE AS x_inv_low,
    extracted:response:initial_investment_high:value::DOUBLE AS x_inv_high,
    extracted:response:initial_franchise_fee:value::DOUBLE AS initial_franchise_fee,
    extracted:response:royalty_pct:value::DOUBLE AS royalty_pct,
    extracted:response:royalty_note:value::STRING AS royalty_note,
    extracted:response:has_financial_performance_rep:value::BOOLEAN AS has_financial_performance_rep,
    extracted:response:avg_unit_revenue:value::DOUBLE AS avg_unit_revenue,
    extracted:response:litigation_case_count:value::INT AS litigation_case_count,
    extracted:response:item20_evidence:value::STRING AS x_evidence,
    least(extracted:response:outlets_start:confidence_score::DOUBLE,
          extracted:response:outlets_opened:confidence_score::DOUBLE,
          extracted:response:outlets_end:confidence_score::DOUBLE) AS min_outlet_confidence
  FROM silver_fdd_facts
),
r AS (
  SELECT file_name, second_reader_model, ai.errorMessage AS second_reading_error,
         from_json(ai.result, 'item20_year INT, outlets_start INT, outlets_opened INT, terminations INT, non_renewals INT, reacquired INT, ceased_other INT, outlets_end INT, evidence STRING') AS j
  FROM silver_fdd_second_reading
  QUALIFY row_number() OVER (PARTITION BY file_name ORDER BY read_at DESC) = 1
),
s AS (
  SELECT f.*, r.second_reader_model, r.j.item20_year AS y_item20_year, r.j.outlets_start AS y_start, coalesce(r.j.outlets_opened, 0) AS y_opened,
         coalesce(r.j.terminations, 0) AS y_term, coalesce(r.j.non_renewals, 0) AS y_nonrenew, coalesce(r.j.reacquired, 0) AS y_reacq,
         coalesce(r.j.ceased_other, 0) AS y_ceased, r.j.outlets_end AS y_end, r.j.evidence AS y_evidence
  FROM f LEFT JOIN r ON r.file_name = f.file_name
),
chk AS (
  SELECT s.*,
    -- does a reading add up? exits = start + opened - end, exactly for small systems and within 0.25% for large ones,
    -- because a large franchisor's own row is sometimes off by a handful of outlets
    coalesce(abs(x_term + x_nonrenew + x_reacq + x_ceased - (x_start + x_opened - x_end)) <= floor(0.0025 * x_start), false)
      AND coalesce(min_outlet_confidence >= 0.7, true) AS first_ok,
    coalesce(abs(y_term + y_nonrenew + y_reacq + y_ceased - (y_start + y_opened - y_end)) <= floor(0.0025 * y_start), false) AS second_ok,
    coalesce(x_start = y_start AND x_opened = y_opened AND x_end = y_end, false) AS agree_totals,
    coalesce(x_start = y_start AND x_opened = y_opened AND x_end = y_end AND x_term = y_term AND x_nonrenew = y_nonrenew
             AND x_reacq = y_reacq AND x_ceased = y_ceased, false) AS agree_all
  FROM s
),
-- which reading is used: the second when it is the only one that adds up, or when both add up and agree on the
-- totals but split the exits differently (the second reader handles marked-up tables better)
u AS (SELECT chk.*, (second_ok AND NOT first_ok) OR (first_ok AND second_ok AND agree_totals AND NOT agree_all) AS used_recheck,
            -- an investment range is kept only when plausible: positive, low <= high, high within 60x of low, under $25M
            coalesce(x_inv_low > 0 AND x_inv_high >= x_inv_low AND x_inv_high <= 60 * x_inv_low AND x_inv_high <= 25000000, false) AS investment_plausible
     FROM chk),
c AS (
  SELECT u.* EXCEPT (x_item20_year, x_start, x_opened, x_term, x_nonrenew, x_reacq, x_ceased, x_end, x_evidence, x_inv_low, x_inv_high,
                       y_item20_year, y_start, y_opened, y_term, y_nonrenew, y_reacq, y_ceased, y_end, y_evidence),
    m.expected_brand AS brand_name, m.sba_name_regex, m.source_archive,
    coalesce(upper(franchisor_name) RLIKE m.doc_name_regex OR upper(brand_trade_name) RLIKE m.doc_name_regex, false) AS brand_verified,
    if(investment_plausible, x_inv_low, NULL) AS initial_investment_low,
    if(investment_plausible, x_inv_high, NULL) AS initial_investment_high,
    if(used_recheck, y_item20_year, x_item20_year) AS item20_year,
    if(used_recheck, y_start, x_start) AS outlets_start,
    if(used_recheck, y_opened, x_opened) AS outlets_opened,
    if(used_recheck, y_term, x_term) AS terminations,
    if(used_recheck, y_nonrenew, x_nonrenew) AS non_renewals,
    if(used_recheck, y_reacq, x_reacq) AS reacquired,
    if(used_recheck, y_ceased, x_ceased) AS ceased_other,
    if(used_recheck, y_end, x_end) AS outlets_end,
    if(used_recheck, y_evidence, x_evidence) AS item20_evidence
  FROM u JOIN manifest m ON m.file_name = u.file_name
)
SELECT c.*,
  (first_ok AND second_ok AND agree_totals) OR (first_ok AND NOT second_ok) OR (second_ok AND NOT first_ok) AS outlets_reconcile,
  round((terminations + non_renewals + reacquired + ceased_other) / nullif(outlets_start, 0), 4) AS outlet_exit_rate,
  round((outlets_end - outlets_start) / nullif(outlets_start, 0), 4) AS outlet_net_growth,
  CASE WHEN NOT brand_verified THEN 'HELD_BACK'
       WHEN extract_error IS NOT NULL THEN 'NEEDS_REVIEW'
       WHEN first_ok AND second_ok AND agree_all THEN 'AUTO_ACCEPTED'
       WHEN first_ok AND second_ok AND agree_totals THEN 'ACCEPTED_AFTER_RECHECK'
       WHEN first_ok AND second_ok THEN 'NEEDS_REVIEW'
       WHEN first_ok OR second_ok THEN 'ACCEPTED_AFTER_RECHECK'
       ELSE 'NEEDS_REVIEW' END AS review_status,
  concat_ws('; ',
    CASE WHEN NOT brand_verified THEN concat('document names ', coalesce(franchisor_name, 'no franchisor'), ', catalogued as ', brand_name) END,
    CASE WHEN extract_error IS NOT NULL THEN 'extraction error' END,
    CASE WHEN first_ok AND second_ok AND agree_all THEN 'two readers agree and the counts add up' END,
    CASE WHEN first_ok AND second_ok AND agree_totals AND NOT agree_all THEN concat('readers agree on start, opened and end but split the exits differently; reading by ', second_reader_model, ' used') END,
    CASE WHEN first_ok AND second_ok AND NOT agree_totals THEN 'both readings add up but disagree with each other' END,
    CASE WHEN first_ok AND NOT second_ok THEN 'first reading adds up; second reading does not, first used' END,
    CASE WHEN second_ok AND NOT first_ok THEN concat('first reading does not add up or has low confidence; reading by ', second_reader_model, ' adds up and is used') END,
    CASE WHEN NOT first_ok AND NOT second_ok THEN 'neither reading adds up' END,
    CASE WHEN (first_ok OR second_ok) AND terminations + non_renewals + reacquired + ceased_other <> outlets_start + outlets_opened - outlets_end
         THEN concat('the filing''s own row is off by ', abs(terminations + non_renewals + reacquired + ceased_other - (outlets_start + outlets_opened - outlets_end)), ' outlets, within the 0.25% tolerance') END,
    CASE WHEN NOT investment_plausible THEN 'initial investment range not found or implausible, left blank' END
  ) AS review_reasons
FROM c;
