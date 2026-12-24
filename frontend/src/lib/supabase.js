import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.warn(
    'Supabase environment variables are missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local or Vercel Project Settings.'
  );
}

/**
 * Resolves the canonical origin for Supabase email confirmation & password reset redirects.
 * - On live/preview deployments (non-localhost), always uses window.location.origin so every
 *   environment redirects back to itself cleanly.
 * - On localhost, uses VITE_SITE_URL when configured so emailed links still open the live app
 *   instead of a dead localhost port on another device.
 */
export function getSiteUrl() {
  const envSiteUrl = (import.meta.env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');
  if (typeof window !== 'undefined' && window.location?.origin) {
    const isLocal =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (isLocal && envSiteUrl) {
      return envSiteUrl;
    }
    return window.location.origin;
  }
  return envSiteUrl || '';
}

export function getAuthRedirectUrl(path = '/auth/callback') {
  const base = getSiteUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
