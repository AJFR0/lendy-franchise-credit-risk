-- Bronze: raw files exactly as landed, plus source file and load time. Read incrementally with Auto Loader.

CREATE OR REFRESH STREAMING TABLE bronze_loans
COMMENT 'Raw SBA 7(a) franchise loan rows as landed (all columns as text).'
AS SELECT *, _metadata.file_path AS _source_file, current_timestamp() AS _ingested_at
FROM STREAM read_files('${landing_path}/loans/', format => 'csv', header => true,
                       inferColumnTypes => false, multiLine => true, escape => '"');

CREATE OR REFRESH STREAMING TABLE bronze_fdd_docs
COMMENT 'Raw Franchise Disclosure Document text, one row per filing.'
AS SELECT value AS doc_text, _metadata.file_name AS file_name, _metadata.file_path AS _source_file,
          current_timestamp() AS _ingested_at
FROM STREAM read_files('${landing_path}/fdd/', format => 'text', wholeText => true);

CREATE OR REFRESH STREAMING TABLE bronze_fdd_manifest
COMMENT 'FDD manifest: which brand and filing year each FDD file belongs to.'
AS SELECT *, _metadata.file_path AS _source_file, current_timestamp() AS _ingested_at
FROM STREAM read_files('${landing_path}/fdd_manifest/', format => 'csv', header => true, inferColumnTypes => false);

CREATE OR REFRESH STREAMING TABLE bronze_fdd_pdfs
COMMENT 'Raw Franchise Disclosure Document PDFs as landed (binary), one row per file.'
AS SELECT _metadata.file_name AS file_name, path AS _source_file, length AS file_bytes, content,
          current_timestamp() AS _ingested_at
FROM STREAM read_files('${landing_path}/fdd_pdf/', format => 'binaryFile');

CREATE OR REFRESH STREAMING TABLE bronze_loan_control
COMMENT 'Control totals sent with each loan file: how many rows and how many dollars the source says it delivered.'
AS SELECT *, _metadata.file_path AS _source_file, current_timestamp() AS _ingested_at
FROM STREAM read_files('${landing_path}/control/', format => 'csv', header => true, inferColumnTypes => false);
