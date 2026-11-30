-- Unity Catalog governance for the tables people, Genie and the app query.
-- Access is data: one row per principal in `entitlements`. Changing access = changing a row, not code.
-- Policy function bodies need literal object names, so the catalog and schema are written out here.

CREATE TABLE IF NOT EXISTS lendy_catalog.main.entitlements (
  principal STRING COMMENT 'User email or service principal application id',
  persona STRING COMMENT 'head_of_credit | regional_credit_officer | risk_executive',
  allowed_region STRING COMMENT 'ALL or one of Northeast, Midwest, South, West, Territories',
  can_see_borrower_detail BOOLEAN COMMENT 'May see borrower city and ZIP'
) COMMENT 'Who may see which region and whether borrower location is visible. Read by the row filter and column masks.';

INSERT INTO lendy_catalog.main.entitlements
SELECT current_user(), 'head_of_credit', 'ALL', true
WHERE NOT EXISTS (SELECT 1 FROM lendy_catalog.main.entitlements WHERE principal = current_user());

CREATE OR REPLACE FUNCTION lendy_catalog.main.f_region_filter(region STRING)
RETURNS BOOLEAN
COMMENT 'Row filter: a principal sees only loans in the region(s) listed for it in entitlements.'
RETURN EXISTS (SELECT 1 FROM lendy_catalog.main.entitlements e
               WHERE e.principal = current_user() AND (e.allowed_region = 'ALL' OR e.allowed_region = region));

CREATE OR REPLACE FUNCTION lendy_catalog.main.f_mask_borrower(v STRING)
RETURNS STRING
COMMENT 'Column mask: borrower location is shown only to principals with can_see_borrower_detail.'
RETURN CASE WHEN EXISTS (SELECT 1 FROM lendy_catalog.main.entitlements e
                         WHERE e.principal = current_user() AND e.can_see_borrower_detail) THEN v ELSE 'RESTRICTED' END;

-- Policies sit on the consumption table only, never on tables the pipeline or the model read.
ALTER TABLE lendy_catalog.main.gold_loan_scores SET ROW FILTER lendy_catalog.main.f_region_filter ON (region);
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN borrower_city SET MASK lendy_catalog.main.f_mask_borrower;
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN borrower_zip SET MASK lendy_catalog.main.f_mask_borrower;

COMMENT ON TABLE lendy_catalog.main.gold_loan_scores IS 'One row per franchise loan with its default probability, risk band and top three reasons from the franchise default model, plus the brand''s FDD risk tier. Row filter by region; borrower location masked.';
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN default_probability COMMENT 'Model probability (0-1) that the loan is charged off, using only information known at approval';
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN risk_band COMMENT 'High = top 10% of training scores, Medium = next 20%, Low = rest';
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN reason_1 COMMENT 'Largest factor pushing this loan''s default probability up';
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN reason_2 COMMENT 'Second largest factor pushing the default probability up';
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN reason_3 COMMENT 'Third largest factor pushing the default probability up';
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN loan_status COMMENT 'PIF = paid in full, CHGOFF = charged off, COMMIT = approved but not yet disbursed (pending), EXEMPT = open, status withheld';
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN charged_off COMMENT '1 = charged off, 0 = paid in full, null = no outcome yet';
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN gross_approval COMMENT 'Approved loan amount in US dollars';
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN gross_chargeoff_amount COMMENT 'Charged-off balance in US dollars (0 when not charged off)';
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN fdd_risk_tier COMMENT 'Brand risk tier from the Franchise Disclosure Document: High, Medium, Low, or No FDD on file';
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN data_split COMMENT 'train / test / resolved_not_used / unresolved: how the row was used when the model was evaluated';
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN borrower_zip SET TAGS ('sensitivity' = 'PII.Geo');
ALTER TABLE lendy_catalog.main.gold_loan_scores ALTER COLUMN borrower_city SET TAGS ('sensitivity' = 'PII.Geo');
ALTER TABLE lendy_catalog.main.gold_loan_scores SET TAGS ('domain' = 'credit_risk', 'data_source' = 'public_sba_7a');

-- The app's service principal only needs to describe the queries at build time and reach the catalog.
-- It has no row in entitlements, so the row filter returns it zero loans: data is only visible as the signed-in user.
GRANT USE CATALOG ON CATALOG lendy_catalog TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
GRANT USE SCHEMA ON SCHEMA lendy_catalog.main TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
GRANT SELECT ON TABLE lendy_catalog.main.gold_loan_scores TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
GRANT SELECT ON TABLE lendy_catalog.main.gold_model_metrics TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
GRANT SELECT ON TABLE lendy_catalog.main.gold_franchise_risk_profile TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
GRANT SELECT ON TABLE lendy_catalog.main.silver_franchise_registry TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
GRANT SELECT ON TABLE lendy_catalog.main.gold_data_health TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
-- the filing detail screen: parser output, located Items, both readers
GRANT SELECT ON TABLE lendy_catalog.main.silver_fdd_parsed TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
GRANT SELECT ON TABLE lendy_catalog.main.silver_fdd_text TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
GRANT SELECT ON TABLE lendy_catalog.main.silver_fdd_items TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
GRANT SELECT ON TABLE lendy_catalog.main.silver_fdd_facts TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
GRANT SELECT ON TABLE lendy_catalog.main.silver_fdd_second_reading TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
-- lets the filing page show one filed PDF by name (the app's file policy allows nothing else to be read)
GRANT READ VOLUME ON VOLUME lendy_catalog.main.landing TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
GRANT EXECUTE ON FUNCTION lendy_catalog.main.f_region_filter TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
GRANT EXECUTE ON FUNCTION lendy_catalog.main.f_mask_borrower TO `ad7eebe1-7826-4394-b306-c72045ba3ad4`;
