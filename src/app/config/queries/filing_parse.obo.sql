-- One filing: what the parser returned and which Items the locator found, with the start of Item 20 as parsed
-- (tables arrive as rows and cells; long state tables are condensed to header and total rows).
-- @param file_name STRING = Dickey_2025.pdf
SELECT t.source_format, t.pages_parsed, t.elements, t.tables, t.parse_error, i.doc_chars,
       length(i.item3) AS item3_chars, length(i.item5) AS item5_chars, length(i.item6) AS item6_chars,
       length(i.item7) AS item7_chars, length(i.item19) AS item19_chars, length(i.item20) AS item20_chars,
       substr(i.item20, 1, 16000) AS item20_text
FROM lendy_catalog.main.silver_fdd_text t
JOIN lendy_catalog.main.silver_fdd_items i ON i.file_name = t.file_name
WHERE t.file_name = :file_name
