-- Two ways an FDD arrives, one table out.
--   PDF filings  -> ai_parse_document (layout-aware parsing: text, section headers, tables as HTML)
--   Text filings -> already extracted text from the public research dataset
-- Streaming tables: each filing is parsed once, when it lands. A new PDF tomorrow costs one parse, not a reparse of all.

CREATE OR REFRESH STREAMING TABLE silver_fdd_parsed
COMMENT 'ai_parse_document output per PDF filing (first 130 pages: the 23 Items; exhibits such as agreements and financial statements are skipped).'
AS SELECT file_name, file_bytes,
          ai_parse_document(content, map('version', '2.0', 'pageRange', '1-130', 'descriptionElementTypes', '')) AS parsed,
          current_timestamp() AS parsed_at
FROM STREAM(bronze_fdd_pdfs);

CREATE OR REFRESH STREAMING TABLE silver_fdd_text (
  file_name STRING, source_format STRING COMMENT 'pdf (parsed by ai_parse_document) or text (pre-extracted)',
  doc_text STRING, pages_parsed INT, elements INT, tables INT, parse_error STRING, loaded_at TIMESTAMP
) COMMENT 'One row per FDD filing with its full text, whichever way it arrived.';

CREATE FLOW fdd_text_from_pdf AS INSERT INTO silver_fdd_text BY NAME
SELECT file_name, 'pdf' AS source_format,
       concat_ws('\n', transform(try_cast(parsed:document:elements AS ARRAY<VARIANT>), e -> e:content::STRING)) AS doc_text,
       size(try_cast(parsed:document:pages AS ARRAY<VARIANT>)) AS pages_parsed,
       size(try_cast(parsed:document:elements AS ARRAY<VARIANT>)) AS elements,
       size(filter(try_cast(parsed:document:elements AS ARRAY<VARIANT>), e -> e:type::STRING = 'table')) AS tables,
       to_json(parsed:error_status) AS parse_error,
       parsed_at AS loaded_at
FROM STREAM(silver_fdd_parsed);

CREATE FLOW fdd_text_from_txt AS INSERT INTO silver_fdd_text BY NAME
SELECT file_name, 'text' AS source_format, doc_text,
       CAST(NULL AS INT) AS pages_parsed, CAST(NULL AS INT) AS elements, CAST(NULL AS INT) AS tables,
       CAST(NULL AS STRING) AS parse_error, _ingested_at AS loaded_at
FROM STREAM(bronze_fdd_docs);
