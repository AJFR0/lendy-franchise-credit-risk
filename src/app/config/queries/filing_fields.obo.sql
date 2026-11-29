-- One filing, fact by fact: what ai_extract returned (value, confidence, the passage it cited)
-- next to the independent second reading of the Item 20 outlet counts.
-- The citation offsets point into the same text ai_extract was given (see src/pipeline/04a_fdd_extract.sql).
-- Document paths use variant_get(): the colon path operator would be read as a query parameter.
-- @param file_name STRING = Dickey_2025.pdf
WITH f AS (
  SELECT x.extracted,
         concat(
           '=== COVER PAGE ===\n', i.doc_head,
           '\n\n=== ITEM 3 LITIGATION ===\n', coalesce(i.item3, 'NOT FOUND'),
           '\n\n=== ITEM 5 INITIAL FEES ===\n', coalesce(i.item5, 'NOT FOUND'),
           '\n\n=== ITEM 6 OTHER FEES ===\n', coalesce(i.item6, 'NOT FOUND'),
           '\n\n=== ITEM 7 ESTIMATED INITIAL INVESTMENT ===\n', coalesce(i.item7, 'NOT FOUND'),
           '\n\n=== ITEM 19 FINANCIAL PERFORMANCE REPRESENTATIONS ===\n', coalesce(i.item19, 'NOT FOUND'),
           '\n\n=== ITEM 20 OUTLETS AND FRANCHISEE INFORMATION ===\n', coalesce(i.item20, 'NOT FOUND')
         ) AS input_text,
         from_json(s.ai.result, 'item20_year INT, outlets_start INT, outlets_opened INT, terminations INT, non_renewals INT, reacquired INT, ceased_other INT, outlets_end INT') AS second,
         s.second_reader_model
  FROM lendy_catalog.main.silver_fdd_facts x
  JOIN lendy_catalog.main.silver_fdd_items i ON i.file_name = x.file_name
  LEFT JOIN lendy_catalog.main.silver_fdd_second_reading s ON s.file_name = x.file_name
  WHERE x.file_name = :file_name
),
cit AS (
  SELECT variant_get(c.value, '$.id', 'int') AS id, variant_get(c.value, '$.start', 'int') AS st, variant_get(c.value, '$.stop', 'int') AS en
  FROM f, LATERAL variant_explode(variant_get(f.extracted, '$.metadata.citations')) c
),
fld AS (
  SELECT k.key AS field, k.value AS v, f.input_text, f.second, f.second_reader_model
  FROM f, LATERAL variant_explode(variant_get(f.extracted, '$.response')) k
)
SELECT fld.field,
       variant_get(fld.v, '$.value', 'string') AS value,
       variant_get(fld.v, '$.confidence_score', 'double') AS confidence,
       cast(CASE fld.field
              WHEN 'item20_year' THEN fld.second.item20_year WHEN 'outlets_start' THEN fld.second.outlets_start
              WHEN 'outlets_opened' THEN fld.second.outlets_opened WHEN 'terminations' THEN fld.second.terminations
              WHEN 'non_renewals' THEN fld.second.non_renewals WHEN 'reacquired' THEN fld.second.reacquired
              WHEN 'ceased_other' THEN fld.second.ceased_other WHEN 'outlets_end' THEN fld.second.outlets_end
            END AS STRING) AS second_value,
       fld.second_reader_model,
       substr(fld.input_text, cit.st + 1, least(cit.en - cit.st, 260)) AS cited_text
FROM fld LEFT JOIN cit ON cit.id = variant_get(fld.v, '$.citation_ids[0]', 'int')
ORDER BY fld.field
