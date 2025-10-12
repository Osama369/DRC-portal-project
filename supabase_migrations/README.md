This folder contains SQL migration helpers for the DRC project.

add_profiles_documents.sql
- Adds a top-level `documents jsonb` column to `public.profiles` (if missing).
- Backfills `documents` from `metadata->'documents'` where available.
- Creates a GIN index for `documents`.

How to run (Supabase SQL Editor)
1. Open your Supabase project.
2. Go to 'SQL' > 'Editor'.
3. Paste the contents of `add_profiles_documents.sql` and run it.

How to run via psql (PowerShell)
- If you have a connection string (postgres://...), run:

```powershell
psql "postgres://<user>:<pass>@<host>:<port>/<db>?sslmode=require" -f "supabase_migrations\add_profiles_documents.sql"
```

Replace with your project's connection info. Use the Supabase connection string from Project Settings -> Database -> Connection string (use a role that has ALTER privileges).

Security note
- For production databases, take a backup or run in a transaction (the script uses BEGIN/COMMIT). Test on a staging copy first.
