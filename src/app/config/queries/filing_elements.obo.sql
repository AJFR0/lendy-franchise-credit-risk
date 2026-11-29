-- One parsed PDF: the kinds of page elements ai_parse_document found (text, tables, headers, footers, figures).
-- Text filings were never parsed, so they return no rows.
-- Document paths use variant_get(): the colon path operator would be read as a query parameter.
-- @param file_name STRING = Dickey_2025.pdf
SELECT variant_get(e, '$.type', 'string') AS element_type, count(*) AS elements
FROM lendy_catalog.main.silver_fdd_parsed, LATERAL explode(try_cast(variant_get(parsed, '$.document.elements') AS ARRAY<VARIANT>)) AS t(e)
WHERE file_name = :file_name
GROUP BY 1
ORDER BY 2 DESC
