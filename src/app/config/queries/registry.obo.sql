-- Franchise registry: every catalogued FDD filing with its extracted facts, checks and review status,
-- next to how the brand's loans performed. is_current marks the filing used for the brand's risk tier.
SELECT r.brand_name, r.file_name, r.source_format, r.source_archive, r.franchisor_name, r.issuance_year, r.item20_year,
       r.outlets_start, r.outlets_opened, r.terminations, r.non_renewals, r.reacquired, r.ceased_other, r.outlets_end, r.transfers,
       ROUND(100 * r.outlet_exit_rate, 1) AS outlet_exit_rate_pct, ROUND(100 * r.outlet_net_growth, 1) AS outlet_net_growth_pct,
       r.initial_investment_low, r.initial_investment_high, r.initial_franchise_fee, r.royalty_pct, r.royalty_note,
       r.has_financial_performance_rep, r.avg_unit_revenue, r.litigation_case_count, r.item20_evidence,
       r.review_status, r.review_reasons, ROUND(r.min_outlet_confidence, 2) AS min_outlet_confidence, r.used_recheck, r.extract_function,
       coalesce(p.fdd_file_name = r.file_name, false) AS is_current, p.fdd_risk_tier, p.fdd_risk_reasons,
       p.resolved_loans, p.charged_off_loans, ROUND(100 * p.chargeoff_rate, 1) AS chargeoff_rate_pct, p.pending_loans
FROM lendy_catalog.main.silver_franchise_registry r
LEFT JOIN lendy_catalog.main.gold_franchise_risk_profile p ON p.brand_name = r.brand_name
ORDER BY CASE r.review_status WHEN 'HELD_BACK' THEN 3 WHEN 'NEEDS_REVIEW' THEN 2 ELSE 1 END,
         CASE p.fdd_risk_tier WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END, r.outlet_exit_rate DESC NULLS LAST
