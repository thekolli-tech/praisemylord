import { createClient } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const RAZORPAY_PAYMENT_LINK =
  import.meta.env.VITE_RAZORPAY_PAYMENT_LINK ||
  'https://razorpay.me/@genemaxitsolutionprivatelimit';

// Native Android/iOS deep-link callbacks registered in AndroidManifest.xml
export const NATIVE_AUTH_REDIRECT_URL = 'com.praisemylord.app://login-callback';
export const NATIVE_EMAIL_VERIFY_URL = 'com.praisemylord.app://verify-email';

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

export function getEmailVerifyRedirectUrl() {
  if (isNativeApp()) {
    return NATIVE_EMAIL_VERIFY_URL;
  }
  return typeof window !== 'undefined' ? window.location.origin : NATIVE_EMAIL_VERIFY_URL;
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
 * Maps raw Supabase / network errors into clear, honest user-facing categories.
 */
export function classifyAuthError(err) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'No internet connection. Please check your network and try again.';
  }
  const msg = String(err?.message || err || '').toLowerCase();
  if (!msg) return 'Server not responding. Please try again shortly.';
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('timeout')) {
    return 'Server unavailable right now. Please check your internet or try again shortly.';
  }
  if (msg.includes('invalid login credentials')) {
    return 'Invalid email or password. Please check your details.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Please verify your email address using the link we sent you before signing in.';
  }
  if (msg.includes('already registered')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (msg.includes('expired') || msg.includes('otp_expired')) {
    return 'This verification link has expired. Request a new verification email.';
  }
  if (msg.includes('cancel')) {
    return 'Google sign-in was cancelled.';
  }
  if (msg.includes('provider is not enabled') || msg.includes('redirect')) {
    return 'Google authentication configuration is incomplete. Please contact support.';
  }
  return err?.message || 'Unable to complete sign-in. Please try again.';
}

/**
 * Listen for Supabase OAuth AND email-verification deep links on native Android APKs:
 *   com.praisemylord.app://login-callback?code=...
 *   com.praisemylord.app://verify-email?token_hash=...&type=signup
 * Handles both cold-start (getLaunchUrl) and already-running (appUrlOpen).
 */
export function initNativeAuthListener(onSessionReady, onVerificationResult) {
  if (!supabase || !isNativeApp()) {
    return () => {};
  }

  let listenerHandle = null;
  let active = true;

  const handleIncomingUrl = async (url) => {
    if (!active || !url) return;

    try {
      const parsed = new URL(url);
      const tokenHash = parsed.searchParams.get('token_hash');
      const otpType = parsed.searchParams.get('type') || 'signup';
      const code = parsed.searchParams.get('code');

      // 1. Email verification token link
      if (tokenHash) {
        const { data, error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: otpType,
        });
        if (error) {
          onVerificationResult?.({ ok: false, error: classifyAuthError(error) });
        } else {
          onVerificationResult?.({ ok: true, session: data?.session || null });
          if (data?.session && onSessionReady) onSessionReady(data.session);
        }
        return;
      }

      const isKnownCallback =
        url.startsWith(NATIVE_AUTH_REDIRECT_URL) ||
        url.startsWith(NATIVE_EMAIL_VERIFY_URL);
      if (!isKnownCallback) return;

      // 2. PKCE code exchange
      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          if (url.startsWith(NATIVE_EMAIL_VERIFY_URL)) {
            onVerificationResult?.({ ok: false, error: classifyAuthError(error) });
          }
        } else if (data?.session) {
          if (url.startsWith(NATIVE_EMAIL_VERIFY_URL)) {
            onVerificationResult?.({ ok: true, session: data.session });
          }
          if (onSessionReady) onSessionReady(data.session);
        }
        return;
      }

      // 3. Implicit grant hash parameters fallback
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
  };

  // Cold-start launch URL
  CapApp.getLaunchUrl()
    .then((launch) => {
      if (launch?.url) handleIncomingUrl(launch.url);
    })
    .catch(() => {});

  // Already-running app URL
  CapApp.addListener('appUrlOpen', ({ url }) => {
    handleIncomingUrl(url);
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
