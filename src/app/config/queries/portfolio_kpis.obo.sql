-- Headline numbers for the franchise book. Runs as the signed-in user, so the Unity Catalog row filter applies.
SELECT
  COUNT(*) AS loans,
  COUNT(charged_off) AS resolved_loans,
  SUM(charged_off) AS charged_off_loans,
  ROUND(100 * SUM(charged_off) / COUNT(charged_off), 1) AS chargeoff_rate_pct,
  ROUND(SUM(gross_chargeoff_amount) / 1e6, 1) AS charged_off_musd,
  COUNT_IF(loan_status = 'COMMIT') AS pending_loans,
  ROUND(SUM(CASE WHEN loan_status = 'COMMIT' THEN gross_approval END) / 1e6, 1) AS pending_musd,
  COUNT_IF(loan_status = 'COMMIT' AND risk_band = 'High') AS pending_high_loans,
  ROUND(SUM(CASE WHEN loan_status = 'COMMIT' AND risk_band = 'High' THEN gross_approval END) / 1e6, 1) AS pending_high_musd,
  COUNT(DISTINCT region) AS regions_visible
FROM lendy_catalog.main.gold_loan_scores
