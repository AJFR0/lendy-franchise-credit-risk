-- Filings held back because the franchisor named in the document does not match the brand it was catalogued under.
SELECT brand_name AS catalogued_as, franchisor_name AS document_says, file_name
FROM lendy_catalog.main.silver_franchise_registry WHERE NOT brand_verified ORDER BY brand_name
