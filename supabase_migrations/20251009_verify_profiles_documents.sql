-- Verification script for profiles documents migration
-- Run this after applying the migration to validate results.

-- 1) Counts and backfill summary
SELECT
  count(*) AS total_profiles,
  count(*) FILTER (WHERE (metadata->'documents') IS NOT NULL) AS profiles_with_metadata_documents,
  count(*) FILTER (WHERE documents IS NOT NULL AND documents <> '{}'::jsonb) AS profiles_with_documents_column;

-- 2) Show a sample of rows where documents were sourced from metadata
SELECT id, email, metadata->'documents' AS metadata_documents, documents
FROM public.profiles
WHERE (metadata->'documents') IS NOT NULL
  AND (documents IS NOT NULL AND documents <> '{}'::jsonb)
LIMIT 50;

-- 3) Optional: count rows where metadata had documents but documents column is still empty (should be zero)
SELECT count(*) AS metadata_but_no_documents_column
FROM public.profiles
WHERE (metadata->'documents') IS NOT NULL
  AND (documents IS NULL OR documents = '{}'::jsonb);
