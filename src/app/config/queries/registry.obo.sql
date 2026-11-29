-- Franchise registry: brands with a verified FDD on file, facts extracted by the model.
SELECT brand_name, fdd_risk_tier, fdd_risk_reasons, fdd_outlet_year, outlets_start, outlets_end,
       ROUND(100 * outlet_exit_rate, 1) AS outlet_exit_rate_pct, ROUND(100 * outlet_net_growth, 1) AS outlet_net_growth_pct,
       initial_investment_low, initial_investment_high, initial_franchise_fee, royalty_pct,
       has_financial_performance_rep, avg_unit_revenue, litigation_case_count, item20_evidence,
       loans, resolved_loans, ROUND(100 * chargeoff_rate, 1) AS chargeoff_rate_pct, pending_loans,
       extract_model, prompt_version
FROM lendy_catalog.main.gold_franchise_risk_profile
WHERE has_fdd
ORDER BY CASE fdd_risk_tier WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END, outlet_exit_rate DESC
