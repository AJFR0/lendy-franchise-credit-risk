-- Pipeline health in one row: completeness of the loan load and what happened to each FDD filing.
SELECT h.*, (SELECT max(scored_at) FROM lendy_catalog.main.gold_loan_scores) AS scored_at,
       (SELECT max(model_version) FROM lendy_catalog.main.gold_loan_scores) AS model_version
FROM lendy_catalog.main.gold_data_health h
