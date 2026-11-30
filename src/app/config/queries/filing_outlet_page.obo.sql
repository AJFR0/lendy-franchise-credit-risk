-- One parsed PDF: the page where the Item 20 outlet tables start, and how confident the parser was in those tables.
-- Lets the filing page open the filed document at the right page. Text filings return nulls.
-- Document paths use variant_get(): the colon path operator would be read as a query parameter.
-- @param file_name STRING = Dickey_2025.pdf
SELECT min(variant_get(e, '$.bbox[0].page_id', 'int')) + 1 AS outlet_table_page,
       count(*) AS outlet_tables,
       round(avg(variant_get(e, '$.confidence', 'double')), 3) AS table_confidence
FROM lendy_catalog.main.silver_fdd_parsed, LATERAL explode(try_cast(variant_get(parsed, '$.document.elements') AS ARRAY<VARIANT>)) AS t(e)
WHERE file_name = :file_name
  AND variant_get(e, '$.type', 'string') = 'table'
  AND variant_get(e, '$.content', 'string') ILIKE '%Outlets at%Start%'
