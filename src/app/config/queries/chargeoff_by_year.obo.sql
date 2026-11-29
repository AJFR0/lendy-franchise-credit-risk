-- Charge-off rate of resolved loans by approval year (years with enough resolved loans to be meaningful).
SELECT CAST(approval_fy AS STRING) AS approval_year,
       ROUND(100 * SUM(charged_off) / COUNT(charged_off), 1) AS chargeoff_rate_pct
FROM lendy_catalog.main.gold_loan_scores
WHERE charged_off IS NOT NULL AND approval_fy <= 2023
GROUP BY approval_fy ORDER BY approval_fy
