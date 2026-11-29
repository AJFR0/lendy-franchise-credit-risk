SELECT metric, ROUND(model, 4) AS model, ROUND(baseline, 4) AS baseline, model_version, train_loans, test_loans
FROM lendy_catalog.main.gold_model_metrics ORDER BY metric
