import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabaseKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

let clientInstance: SupabaseClient | null = null;

/**
 * Returns a shared Supabase client instance, or `null` when env vars are missing.
 * Offline/Guest gameplay continues working seamlessly even without Supabase configured.
 */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!clientInstance) {
    clientInstance = createClient(supabaseUrl, supabaseKey, {
      auth: {
        flowType: 'pkce',
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        storageKey: 'tianming_supabase_auth',
      },
    });
  }
  return clientInstance;
}

/**
 * Build a clean OAuth redirect URL that preserves the current subpath
 * (works on both http://127.0.0.1:5173/ and https://.../likhit-fah/).
 */
export function getOAuthRedirectUrl(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${window.location.pathname}`;
}
