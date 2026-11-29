-- How the model's risk bands performed on the held-out test years (FY2017-2019).
SELECT risk_band, COUNT(*) AS loans,
       ROUND(100 * SUM(charged_off) / COUNT(charged_off), 1) AS chargeoff_rate_pct,
       ROUND(SUM(gross_chargeoff_amount) / 1e6, 1) AS charged_off_musd
FROM lendy_catalog.main.gold_loan_scores
WHERE data_split = 'test'
GROUP BY risk_band
ORDER BY CASE risk_band WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END
