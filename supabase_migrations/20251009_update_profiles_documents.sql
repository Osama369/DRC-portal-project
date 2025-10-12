-- Migration: 2025-10-09 - Ensure profiles has documents JSONB column, backfill from metadata, and index
-- Safe to run multiple times. Run this in Supabase SQL Editor or via psql.

BEGIN;

-- 1) Add top-level documents column if missing
ALTER TABLE IF EXISTS public.profiles
  ADD COLUMN IF NOT EXISTS documents jsonb DEFAULT '{}'::jsonb;

-- 2) Backfill existing rows: copy metadata->'documents' into documents where available and documents is empty
UPDATE public.profiles
SET documents = COALESCE(metadata->'documents', '{}'::jsonb),
    updated_at = now()
WHERE (metadata->'documents') IS NOT NULL
  AND (documents IS NULL OR documents = '{}'::jsonb);

-- 3) Create a GIN index on documents for fast JSONB queries
CREATE INDEX IF NOT EXISTS idx_profiles_documents_gin ON public.profiles USING gin (documents);

COMMIT;

-- End of migration. Review output for the number of rows updated by the UPDATE statement.
