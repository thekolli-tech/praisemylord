import { createClient } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || '';
export const RAZORPAY_PLAN_ID = import.meta.env.VITE_RAZORPAY_PLAN_ID || '';

// Native Android/iOS deep-link callback registered in AndroidManifest.xml
export const NATIVE_AUTH_REDIRECT_URL = 'com.praisemylord.app://login-callback';

export function isNativeApp() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getAuthRedirectUrl() {
  if (isNativeApp()) {
    return NATIVE_AUTH_REDIRECT_URL;
  }
  return typeof window !== 'undefined' ? window.location.origin : NATIVE_AUTH_REDIRECT_URL;
}

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: !isNativeApp(),
        flowType: isNativeApp() ? 'pkce' : 'implicit',
      },
    })
  : null;

/**
 * Listen for Supabase Google OAuth deep-link redirects on native Android/iOS APKs:
 * com.praisemylord.app://login-callback?code=... or #access_token=...&refresh_token=...
 */
export function initNativeAuthListener(onSessionReady) {
  if (!supabase || !isNativeApp()) {
    return () => {};
  }

  let listenerHandle = null;
  let active = true;

  CapApp.addListener('appUrlOpen', async ({ url }) => {
    if (!active || !url || !url.startsWith(NATIVE_AUTH_REDIRECT_URL)) {
      return;
    }

    try {
      const parsed = new URL(url);
      const code = parsed.searchParams.get('code');

      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error && data?.session && onSessionReady) {
          onSessionReady(data.session);
        }
        return;
      }

      // Fallback for implicit grant hash parameters
      const hash = url.includes('#') ? url.split('#')[1] : '';
      if (hash) {
        const params = new URLSearchParams(hash);
        const access_token = params.get('access_token');
        const refresh_token = params.get('refresh_token');
        if (access_token && refresh_token) {
          const { data, error } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });
          if (!error && data?.session && onSessionReady) {
            onSessionReady(data.session);
          }
        }
      }
    } catch {
      // Ignore malformed deep links gracefully
    }
  }).then((handle) => {
    if (!active) {
      handle?.remove?.();
    } else {
      listenerHandle = handle;
    }
  });

  return () => {
    active = false;
    listenerHandle?.remove?.();
  };
}

export const DEFAULT_TITLE = 'Praise My Lord';
export const DEFAULT_GLOW_COLOR = '#f5cc78';

export const GLOW_PRESETS = [
  { name: 'Sacred Gold', hex: '#f5cc78' },
  { name: 'Soft Ivory', hex: '#f5e8c8' },
  { name: 'Heavenly Blue', hex: '#8fb8ff' },
  { name: 'Dawn Rose', hex: '#f2a6b3' },
  { name: 'Quiet Lavender', hex: '#bfa6f2' },
  { name: 'Olive Peace', hex: '#9ed1a8' },
];

export function isProActive(profile) {
  if (!profile || !profile.is_pro) return false;
  if (!profile.pro_expires_at) return false;
  const expiresAt = new Date(profile.pro_expires_at).getTime();
  return Number.isFinite(expiresAt) && expiresAt > Date.now();
}

export async function fetchOrCreateProfile(user) {
  if (!supabase || !user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, is_pro, pro_expires_at, custom_title, glow_color')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (data) {
    return data;
  }

  const newRow = {
    id: user.id,
    email: user.email || '',
    is_pro: false,
    pro_expires_at: null,
    custom_title: DEFAULT_TITLE,
    glow_color: DEFAULT_GLOW_COLOR,
  };

  const { data: created, error: insertError } = await supabase
    .from('profiles')
    .upsert(newRow, { onConflict: 'id' })
    .select('id, email, is_pro, pro_expires_at, custom_title, glow_color')
    .single();

  if (insertError) {
    throw insertError;
  }

  return created;
}

export async function updateProfileCustomization(userId, updates) {
  if (!supabase || !userId) return null;

  const payload = {};
  if (typeof updates.custom_title === 'string') {
    payload.custom_title = updates.custom_title.trim().slice(0, 40) || DEFAULT_TITLE;
  }
  if (typeof updates.glow_color === 'string') {
    payload.glow_color = updates.glow_color;
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select('id, email, is_pro, pro_expires_at, custom_title, glow_color')
    .single();

  if (error) throw error;
  return data;
}
