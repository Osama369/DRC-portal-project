import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Use Vite environment variables (VITE_ prefix)
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string) || '';
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || '';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  // Keep a soft warning; the app can still run in some cases but Supabase calls will fail.
  // During development set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in a .env file at project root.
  // Example .env:
  // VITE_SUPABASE_URL=https://your-project-ref.supabase.co
  // VITE_SUPABASE_ANON_KEY=public-anon-key
  // Do NOT commit secrets to your repo.
  // eslint-disable-next-line no-console
  console.warn('[supabaseClient] Missing SUPABASE_URL or SUPABASE_ANON_KEY environment variables.');
}

export const supabase: SupabaseClient = createClient(SUPABASE_URL as string, SUPABASE_ANON_KEY as string, {
  auth: {
    persistSession: true,
    detectSessionInUrl: true
  }
});

export const DEFAULT_STORAGE_BUCKET = (import.meta.env.VITE_SUPABASE_STORAGE_BUCKET as string) || 'documents';

export async function uploadToDefaultBucket(path: string, file: File, opts?: { upsert?: boolean }) {
  return uploadFile(DEFAULT_STORAGE_BUCKET, path, file, opts);
}

/**
 * Upload a file to Supabase Storage and return a public URL (for public buckets).
 * For private buckets, use createSignedUrl instead.
 */
export async function uploadFile(bucket: string, path: string, file: File, opts?: { upsert?: boolean }) {
  const res = await supabase.storage.from(bucket).upload(path, file, { upsert: opts?.upsert ?? true });
  if (res.error) throw res.error;

  const publicData = supabase.storage.from(bucket).getPublicUrl(path);
  // @ts-ignore
  return publicData?.data?.publicUrl || null;
}

export function getPublicUrl(bucket: string, path: string) {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  // @ts-ignore
  return data?.publicUrl || null;
}

export async function deleteFile(bucket: string, path: string) {
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) throw error;
  return true;
}

export default supabase;

/**
 * Lightweight connection check to Supabase.
 * Returns a JSON-friendly object indicating connection status.
 */
export async function checkSupabaseConnection() {
  try {
    // Run a minimal, cheap query. If `profiles` doesn't exist yet, fallback to pinging the REST endpoint using rpc or similar.
    const { data, error } = await supabase.from('profiles').select('id').limit(1);
    if (error) {
      return { connected: false, status: 'error', message: error.message } as const;
      
    }
    return { connected: true, status: 'ok', message: 'Supabase reachable', sample: Array.isArray(data) ? data[0] : null } as const;
  } catch (err: any) {
    return { connected: false, status: 'error', message: err?.message || String(err) } as const;
  }
}
