-- Gold: business-ready tables. Everything downstream (model, Lakebase, Genie, app) reads these.

-- Free-text SBA franchise names -> one brand per name. Brands with an FDD on file use the manifest pattern.
CREATE OR REFRESH MATERIALIZED VIEW silver_brand_map
COMMENT 'Maps each raw franchise name on the loan tape to a single brand.'
AS
WITH names AS (
  SELECT DISTINCT franchise_name_raw,
         trim(regexp_replace(regexp_replace(upper(franchise_name_raw), '[^A-Z0-9 ]', ''), ' +', ' ')) AS clean_name
  FROM silver_loans
),
matched AS (
  SELECT n.franchise_name_raw, n.clean_name, m.expected_brand,
         row_number() OVER (PARTITION BY n.franchise_name_raw ORDER BY length(m.sba_name_regex) DESC) AS rn
  FROM names n LEFT JOIN (SELECT DISTINCT expected_brand, sba_name_regex FROM bronze_fdd_manifest) m ON upper(n.franchise_name_raw) RLIKE m.sba_name_regex
)
SELECT franchise_name_raw, coalesce(expected_brand, initcap(clean_name)) AS brand_name,
       expected_brand IS NOT NULL AS has_fdd_pattern
FROM matched WHERE rn = 1;

CREATE OR REFRESH MATERIALIZED VIEW gold_franchise_risk_profile
COMMENT 'One row per franchise brand: Lendy loan performance plus facts disclosed in the brand''s FDD (verified filings only) and a disclosed-risk tier.'
AS
WITH perf AS (
  SELECT b.brand_name,
         count(*) AS loans,
         count_if(l.loan_status IN ('PIF','CHGOFF')) AS resolved_loans,
         count_if(l.loan_status = 'CHGOFF') AS charged_off_loans,
         round(sum(l.gross_approval), 0) AS approved_amount,
         round(sum(l.gross_chargeoff_amount), 0) AS charged_off_amount,
         count_if(l.loan_status = 'COMMIT') AS pending_loans,
         min(l.approval_date) AS first_approval, max(l.approval_date) AS last_approval
  FROM silver_loans l JOIN silver_brand_map b USING (franchise_name_raw)
  WHERE l.loan_status <> 'CANCLD'
  GROUP BY b.brand_name
),
fdd AS (
  SELECT * FROM silver_franchise_registry WHERE review_status IN ('AUTO_ACCEPTED', 'ACCEPTED_AFTER_RECHECK')
  -- one filing per brand: the most recent outlet year; a parsed PDF wins a tie over pre-extracted text
  QUALIFY row_number() OVER (PARTITION BY brand_name ORDER BY item20_year DESC, source_format) = 1
)
SELECT p.*,
       round(p.charged_off_loans / nullif(p.resolved_loans, 0), 4) AS chargeoff_rate,
       f.file_name IS NOT NULL AS has_fdd,
       f.item20_year AS fdd_outlet_year, f.outlets_start, f.outlets_opened, f.terminations, f.non_renewals, f.reacquired,
       f.ceased_other, f.outlets_end, f.transfers, f.outlet_exit_rate, f.outlet_net_growth,
       f.initial_investment_low, f.initial_investment_high, f.initial_franchise_fee, f.royalty_pct, f.royalty_note,
       f.has_financial_performance_rep, f.avg_unit_revenue, f.litigation_case_count > 0 AS litigation_disclosed, f.litigation_case_count,
       f.item20_evidence, f.file_name AS fdd_file_name, f.source_format AS fdd_source_format, f.issuance_year AS fdd_issuance_year,
       f.review_status AS fdd_review_status, f.review_reasons AS fdd_review_reasons, f.min_outlet_confidence AS fdd_min_confidence,
       f.extract_function, f.schema_version,
       CASE
         WHEN f.file_name IS NULL THEN 'No FDD on file'
         WHEN f.outlet_exit_rate >= 0.10 OR f.outlet_net_growth <= -0.05 THEN 'High'
         WHEN f.outlet_exit_rate >= 0.05 OR f.litigation_case_count >= 3 THEN 'Medium'
         ELSE 'Low' END AS fdd_risk_tier,
       concat_ws('; ',
         CASE WHEN f.outlet_exit_rate >= 0.10 THEN concat(cast(round(f.outlet_exit_rate * 100, 1) AS STRING), '% of franchised outlets exited in ', f.item20_year) END,
         CASE WHEN f.outlet_net_growth <= -0.05 THEN concat('outlet count shrank ', cast(round(-f.outlet_net_growth * 100, 1) AS STRING), '%') END,
         CASE WHEN f.outlet_exit_rate >= 0.05 AND f.outlet_exit_rate < 0.10 THEN concat(cast(round(f.outlet_exit_rate * 100, 1) AS STRING), '% outlet exit rate') END,
         CASE WHEN f.litigation_case_count >= 3 THEN concat(f.litigation_case_count, ' litigation matters disclosed') END,
         CASE WHEN f.has_financial_performance_rep = false THEN 'no financial performance representation (Item 19)' END
       ) AS fdd_risk_reasons
FROM perf p LEFT JOIN fdd f USING (brand_name);

-- Point-in-time brand history: only loans approved earlier, and only outcomes already known on the approval date.
CREATE OR REFRESH MATERIALIZED VIEW gold_loan_features
COMMENT 'One row per franchise loan with features known at approval. Prior-brand history counts only outcomes observed before the approval date.'
AS
WITH l AS (
  SELECT s.*, b.brand_name FROM silver_loans s JOIN silver_brand_map b USING (franchise_name_raw)
  WHERE s.loan_status <> 'CANCLD'
),
hist AS (
  SELECT a.loan_id,
         count(b.loan_id) AS prior_brand_loans,
         count_if(b.loan_status = 'CHGOFF' AND b.chargeoff_date < a.approval_date) AS prior_brand_chargeoffs,
         count_if(b.loan_status = 'PIF' AND b.paid_in_full_date < a.approval_date) AS prior_brand_paid_off
  FROM l a LEFT JOIN l b ON a.brand_name = b.brand_name AND b.approval_date < a.approval_date
  GROUP BY a.loan_id
)
SELECT l.loan_id, l.brand_name, l.franchise_name_raw, l.approval_date, l.approval_fy, l.region, l.project_state,
       l.borrower_city, l.borrower_state, l.borrower_zip, l.lender_name,
       l.gross_approval, l.sba_guaranteed_approval,
       round(l.sba_guaranteed_approval / nullif(l.gross_approval, 0), 4) AS guaranteed_share,
       l.term_months, l.interest_rate, l.rate_type, l.processing_method, l.naics_code, l.naics_description, l.naics_sector,
       l.business_type, l.business_age, l.jobs_supported, l.collateral_ind,
       h.prior_brand_loans, h.prior_brand_chargeoffs, h.prior_brand_paid_off,
       round(h.prior_brand_chargeoffs / nullif(h.prior_brand_chargeoffs + h.prior_brand_paid_off, 0), 4) AS prior_brand_chargeoff_rate,
       l.loan_status, l.charged_off, l.chargeoff_date, l.paid_in_full_date, l.gross_chargeoff_amount
FROM l JOIN hist h USING (loan_id);

CREATE OR REFRESH MATERIALIZED VIEW gold_portfolio_summary
COMMENT 'Franchise portfolio by approval year, region and industry: volume, resolved loans, charge-offs and dollars.'
AS SELECT approval_fy, region, naics_sector,
          count(*) AS loans, round(sum(gross_approval), 0) AS approved_amount,
          count_if(loan_status IN ('PIF','CHGOFF')) AS resolved_loans,
          count_if(loan_status = 'CHGOFF') AS charged_off_loans,
          round(sum(gross_chargeoff_amount), 0) AS charged_off_amount,
          count_if(loan_status = 'COMMIT') AS pending_loans
FROM silver_loans WHERE loan_status <> 'CANCLD'
GROUP BY approval_fy, region, naics_sector;
