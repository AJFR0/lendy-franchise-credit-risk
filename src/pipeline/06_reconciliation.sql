-- Completeness: prove what the source says it sent is what landed and what was loaded, before anyone uses it.

CREATE OR REFRESH MATERIALIZED VIEW gold_load_reconciliation (
  CONSTRAINT all_files_reconciled EXPECT (status = 'RECONCILED')
)
COMMENT 'Per loan file: control totals from the source vs rows landed, loaded clean and quarantined. RECONCILED or BREAK.'
AS
WITH control AS (
  SELECT file_name, try_cast(expected_rows AS BIGINT) AS expected_rows, try_cast(expected_gross_approval AS DOUBLE) AS expected_amount
  FROM bronze_loan_control
  QUALIFY row_number() OVER (PARTITION BY file_name ORDER BY _ingested_at DESC) = 1
),
landed AS (SELECT regexp_extract(_source_file, '[^/]+$', 0) AS file_name, count(*) AS landed_rows,
                  sum(try_cast(GrossApproval AS DOUBLE)) AS landed_amount FROM bronze_loans GROUP BY 1),
clean AS (SELECT regexp_extract(_source_file, '[^/]+$', 0) AS file_name, count(*) AS clean_rows FROM silver_loans GROUP BY 1),
quar AS (SELECT regexp_extract(_source_file, '[^/]+$', 0) AS file_name, count(*) AS quarantined_rows FROM quarantine_loans GROUP BY 1)
SELECT coalesce(c.file_name, l.file_name) AS file_name,
       c.expected_rows, l.landed_rows, coalesce(s.clean_rows, 0) AS clean_rows, coalesce(q.quarantined_rows, 0) AS quarantined_rows,
       round(c.expected_amount, 0) AS expected_amount, round(l.landed_amount, 0) AS landed_amount,
       CASE WHEN c.file_name IS NULL THEN 'BREAK'
            WHEN l.file_name IS NULL THEN 'BREAK'
            WHEN c.expected_rows = l.landed_rows AND abs(c.expected_amount - l.landed_amount) < 1
                 AND l.landed_rows = coalesce(s.clean_rows, 0) + coalesce(q.quarantined_rows, 0) THEN 'RECONCILED'
            ELSE 'BREAK' END AS status,
       concat_ws('; ',
         CASE WHEN c.file_name IS NULL THEN 'file landed without control totals' END,
         CASE WHEN l.file_name IS NULL THEN 'control totals received but no file landed' END,
         CASE WHEN c.expected_rows <> l.landed_rows THEN 'row count differs from control' END,
         CASE WHEN abs(c.expected_amount - l.landed_amount) >= 1 THEN 'amount differs from control' END,
         CASE WHEN l.landed_rows <> coalesce(s.clean_rows, 0) + coalesce(q.quarantined_rows, 0) THEN 'landed rows not all accounted for' END
       ) AS break_reason
FROM control c FULL OUTER JOIN landed l ON c.file_name = l.file_name
LEFT JOIN clean s ON s.file_name = coalesce(c.file_name, l.file_name)
LEFT JOIN quar q ON q.file_name = coalesce(c.file_name, l.file_name);

CREATE OR REFRESH MATERIALIZED VIEW gold_data_health
COMMENT 'One row of pipeline health counts for the app and Genie: loan files reconciled, rows quarantined, FDD filings landed, parsed, accepted, held back.'
AS SELECT
  (SELECT count(*) FROM gold_load_reconciliation) AS loan_files,
  (SELECT count_if(status = 'RECONCILED') FROM gold_load_reconciliation) AS loan_files_reconciled,
  (SELECT count(*) FROM silver_loans) AS clean_loans,
  (SELECT count(*) FROM quarantine_loans) AS quarantined_loans,
  (SELECT count(*) FROM silver_fdd_text) AS fdd_filings_landed,
  (SELECT count_if(source_format = 'pdf') FROM silver_fdd_text) AS fdd_pdfs_parsed,
  (SELECT coalesce(sum(pages_parsed), 0) FROM silver_fdd_text) AS pdf_pages_parsed,
  (SELECT coalesce(sum(tables), 0) FROM silver_fdd_text) AS pdf_tables_found,
  (SELECT count(*) FROM silver_franchise_registry) AS fdd_catalogued,
  (SELECT count_if(review_status = 'AUTO_ACCEPTED') FROM silver_franchise_registry) AS fdd_auto_accepted,
  (SELECT count_if(review_status = 'ACCEPTED_AFTER_RECHECK') FROM silver_franchise_registry) AS fdd_accepted_after_recheck,
  (SELECT count_if(review_status = 'NEEDS_REVIEW') FROM silver_franchise_registry) AS fdd_needs_review,
  (SELECT count_if(review_status = 'HELD_BACK') FROM silver_franchise_registry) AS fdd_held_back,
  (SELECT count(DISTINCT brand_name) FROM silver_franchise_registry WHERE review_status IN ('AUTO_ACCEPTED', 'ACCEPTED_AFTER_RECHECK')) AS brands_with_accepted_fdd,
  current_timestamp() AS refreshed_at;
