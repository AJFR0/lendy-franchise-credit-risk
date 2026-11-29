-- Silver loans: typed, standardised, with every rejected row kept in quarantine with a reason.

CREATE TEMPORARY VIEW loans_staged AS
SELECT
  sha2(concat_ws('|', LocationID, ApprovalDate, GrossApproval, BankFDICNumber, TermInMonths, FranchiseCode), 256) AS loan_id,
  trim(Program) AS program,
  initcap(trim(BorrCity)) AS borrower_city, upper(trim(BorrState)) AS borrower_state, trim(BorrZip) AS borrower_zip,
  trim(BankName) AS lender_name,
  try_cast(GrossApproval AS DOUBLE) AS gross_approval,
  try_cast(SBAGuaranteedApproval AS DOUBLE) AS sba_guaranteed_approval,
  try_cast(ApprovalDate AS DATE) AS approval_date,
  try_cast(ApprovalFY AS INT) AS approval_fy,
  try_cast(try_cast(TermInMonths AS DOUBLE) AS INT) AS term_months,
  try_cast(InitialInterestRate AS DOUBLE) AS interest_rate,
  upper(trim(FixedorVariableInterestInd)) AS rate_type,
  trim(ProcessingMethod) AS processing_method,
  trim(NaicsCode) AS naics_code, trim(NaicsDescription) AS naics_description, left(trim(NaicsCode), 2) AS naics_sector,
  trim(FranchiseCode) AS franchise_code, trim(FranchiseName) AS franchise_name_raw,
  upper(trim(ProjectState)) AS project_state,
  initcap(trim(BusinessType)) AS business_type, trim(BusinessAge) AS business_age,
  upper(replace(LoanStatus, ' ', '')) AS loan_status,
  try_cast(PaidInFullDate AS DATE) AS paid_in_full_date,
  try_cast(ChargeOffDate AS DATE) AS chargeoff_date,
  coalesce(try_cast(GrossChargeOffAmount AS DOUBLE), 0) AS gross_chargeoff_amount,
  try_cast(try_cast(JobsSupported AS DOUBLE) AS INT) AS jobs_supported,
  upper(trim(CollateralInd)) AS collateral_ind,
  _source_file, _ingested_at
FROM STREAM(bronze_loans);

CREATE TEMPORARY VIEW loans_checked AS
SELECT *,
  CASE
    WHEN approval_date IS NULL THEN 'missing_or_invalid_approval_date'
    WHEN gross_approval IS NULL OR gross_approval <= 0 THEN 'non_positive_loan_amount'
    WHEN loan_status IS NULL OR loan_status NOT IN ('PIF','CHGOFF','CANCLD','COMMIT','EXEMPT') THEN 'unknown_loan_status'
    WHEN term_months IS NULL OR term_months <= 0 THEN 'missing_or_zero_term'
    WHEN project_state IS NULL OR length(project_state) <> 2 THEN 'missing_project_state'
    WHEN loan_status = 'CHGOFF' AND chargeoff_date IS NULL THEN 'chargeoff_without_date'
  END AS quarantine_reason
FROM STREAM(loans_staged);

CREATE OR REFRESH STREAMING TABLE silver_loans (
  CONSTRAINT valid_approval_date EXPECT (approval_date IS NOT NULL) ON VIOLATION DROP ROW,
  CONSTRAINT positive_amount EXPECT (gross_approval > 0) ON VIOLATION DROP ROW,
  CONSTRAINT known_status EXPECT (loan_status IN ('PIF','CHGOFF','CANCLD','COMMIT','EXEMPT')) ON VIOLATION DROP ROW,
  CONSTRAINT positive_term EXPECT (term_months > 0) ON VIOLATION DROP ROW,
  CONSTRAINT has_project_state EXPECT (length(project_state) = 2) ON VIOLATION DROP ROW,
  CONSTRAINT chargeoff_has_date EXPECT (loan_status <> 'CHGOFF' OR chargeoff_date IS NOT NULL) ON VIOLATION DROP ROW,
  CONSTRAINT has_naics EXPECT (naics_code IS NOT NULL AND naics_code <> ''),
  CONSTRAINT plausible_rate EXPECT (interest_rate IS NULL OR interest_rate BETWEEN 0 AND 30)
)
COMMENT 'Cleaned franchise loans, one row per loan. Rejected rows are in quarantine_loans with a reason.'
AS SELECT * EXCEPT (quarantine_reason),
  CASE WHEN loan_status = 'CHGOFF' THEN 1 WHEN loan_status = 'PIF' THEN 0 END AS charged_off,
  CASE
    WHEN project_state IN ('CT','ME','MA','NH','RI','VT','NJ','NY','PA') THEN 'Northeast'
    WHEN project_state IN ('IL','IN','MI','OH','WI','IA','KS','MN','MO','NE','ND','SD') THEN 'Midwest'
    WHEN project_state IN ('DE','FL','GA','MD','NC','SC','VA','DC','WV','AL','KY','MS','TN','AR','LA','OK','TX') THEN 'South'
    WHEN project_state IN ('AZ','CO','ID','MT','NV','NM','UT','WY','AK','CA','HI','OR','WA') THEN 'West'
    ELSE 'Territories' END AS region
FROM STREAM(loans_checked);

CREATE OR REFRESH STREAMING TABLE quarantine_loans
COMMENT 'Loan rows rejected by a quality rule, kept with the reason so nothing disappears silently.'
AS SELECT * FROM STREAM(loans_checked) WHERE quarantine_reason IS NOT NULL;
