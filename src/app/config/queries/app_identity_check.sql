-- Runs as the APP's own identity (no .obo suffix), not as the signed-in user.
-- The app's service principal has no row in the entitlements table, so the Unity Catalog row filter returns it zero loans.
SELECT count(*) AS loans_visible_to_app_identity FROM lendy_catalog.main.gold_loan_scores
