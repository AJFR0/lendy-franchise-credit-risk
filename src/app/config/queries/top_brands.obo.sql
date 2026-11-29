-- Brands with the highest charge-off rate (at least 30 resolved loans).
SELECT brand_name, resolved_loans, charged_off_loans, ROUND(100 * chargeoff_rate, 1) AS chargeoff_rate_pct,
       ROUND(charged_off_amount / 1e6, 2) AS charged_off_musd, pending_loans, fdd_risk_tier
FROM lendy_catalog.main.gold_franchise_risk_profile
WHERE resolved_loans >= 30
ORDER BY chargeoff_rate DESC, brand_name LIMIT 12
