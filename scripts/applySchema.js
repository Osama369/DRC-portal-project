#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

async function main() {
  const databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
  if (!databaseUrl) {
    console.error('Please set DATABASE_URL (Postgres connection string) to your Supabase DB.');
    console.error('You can find it in Supabase Project > Settings > Database > Connection string.');
    process.exit(1);
  }

  const schemaPath = path.resolve(__dirname, '../schema.txt');
  if (!fs.existsSync(schemaPath)) {
    console.error('schema.txt not found at', schemaPath);
    process.exit(1);
  }

  const sql = fs.readFileSync(schemaPath, 'utf8');

  const client = new Client({ connectionString: databaseUrl });

  try {
    await client.connect();
    console.log('Connected to database. Applying schema...');

    // Naively split statements by semicolon. This works for simple schema files.
    const statements = sql.split(';').map(s => s.trim()).filter(Boolean);

    for (const stmt of statements) {
      try {
        await client.query(stmt + ';');
      } catch (err) {
        console.error('Failed to run statement:', stmt.substring(0, 120));
        console.error(err && err.message ? err.message : err);
        // continue running other statements
      }
    }

    console.log('Schema applied (attempted all statements).');
  } catch (err) {
    console.error('Unexpected error while applying schema:', err.message || err);
    process.exit(2);
  } finally {
    await client.end();
  }
}

main();
