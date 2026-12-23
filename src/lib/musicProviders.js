// Provider Adapter Architecture for Praise My Lord Christian Music Library.
// No scraping, no audio extraction, no unofficial APIs, no fake tracks.
// Adding an authorized provider later requires credentials/config only.

import { isMusicLanguagePremium } from '../data/musicCatalog.js';

export const PROVIDER_IDS = {
  DIRECT_LICENSED: 'direct_licensed',
  JAMENDO_COMMERCIAL: 'jamendo_commercial',
  YOUTUBE_FREE_EMBED: 'youtube_free_embed',
  TUNED_GLOBAL: 'tuned_global',
  SEVEN_DIGITAL: '7digital',
};

export function getProviderAvailability(env = {}) {
  return {
    [PROVIDER_IDS.DIRECT_LICENSED]: {
      configured: Boolean(env.supabaseConfigured),
      supportsPaywall: true,
      supportsBackground: true,
      reason: env.supabaseConfigured
        ? 'Backend entitlement gate ready (awaiting licensed track rows in music_tracks).'
        : 'Supabase backend not configured.',
    },
    [PROVIDER_IDS.JAMENDO_COMMERCIAL]: {
      configured:
        Boolean(env.VITE_JAMENDO_CLIENT_ID) &&
        String(env.VITE_JAMENDO_COMMERCIAL_LICENSE) === 'true',
      supportsPaywall: true,
      supportsBackground: true,
      reason:
        Boolean(env.VITE_JAMENDO_CLIENT_ID) &&
        String(env.VITE_JAMENDO_COMMERCIAL_LICENSE) === 'true'
          ? 'Commercial Jamendo client configured.'
          : 'Requires paid Jamendo Licensing contract + VITE_JAMENDO_CLIENT_ID + VITE_JAMENDO_COMMERCIAL_LICENSE=true.',
    },
    [PROVIDER_IDS.YOUTUBE_FREE_EMBED]: {
      configured: Boolean(env.VITE_YOUTUBE_API_KEY),
      supportsPaywall: false,
      supportsBackground: false,
      reason: env.VITE_YOUTUBE_API_KEY
        ? 'Free foreground English video embed only (no paywall, no background audio).'
        : 'Optional free English foreground video only — requires VITE_YOUTUBE_API_KEY.',
    },
    [PROVIDER_IDS.TUNED_GLOBAL]: {
      configured: Boolean(env.TUNED_GLOBAL_API_KEY),
      supportsPaywall: true,
      supportsBackground: true,
      reason: 'Requires B2B enterprise SaaS contract with Tuned Global.',
    },
    [PROVIDER_IDS.SEVEN_DIGITAL]: {
      configured: Boolean(env.SEVEN_DIGITAL_API_KEY),
      supportsPaywall: true,
      supportsBackground: true,
      reason: 'Requires B2B platform + per-stream royalty contract with 7digital.',
    },
  };
}

/**
 * Validates whether a requested provider/language pair is legally permitted.
 */
export function validatePlaybackPolicy({ provider, languageCode, proActive }) {
  const premiumLang = isMusicLanguagePremium(languageCode);

  if (provider === PROVIDER_IDS.YOUTUBE_FREE_EMBED && premiumLang) {
    return {
      allowed: false,
      code: 'paywall_prohibited_by_provider',
      message:
        'YouTube Terms of Service prohibit placing embedded playback behind a paid subscription paywall.',
    };
  }

  if (premiumLang && !proActive) {
    return {
      allowed: false,
      code: 'premium_required',
      message: 'An active Premium subscription is required for this language.',
    };
  }

  return { allowed: true, code: 'ok', message: '' };
}

/**
 * Direct licensed track adapter: delegates entitlement + stream resolution
 * strictly to the server-side `get-music-stream` Edge Function.
 */
export async function resolveDirectLicensedStream({ supabaseClient, track, proActive }) {
  if (!track?.id) {
    return { ok: false, status: 400, error: 'Missing track ID.' };
  }
  const policy = validatePlaybackPolicy({
    provider: track.provider || PROVIDER_IDS.DIRECT_LICENSED,
    languageCode: track.language_code,
    proActive,
  });
  if (!policy.allowed) {
    return { ok: false, status: 403, code: policy.code, error: policy.message };
  }
  if (!supabaseClient) {
    return { ok: false, status: 503, error: 'Streaming backend is not configured.' };
  }

  const { data, error } = await supabaseClient.functions.invoke('get-music-stream', {
    body: { trackId: track.id },
  });

  if (error || !data?.streamUrl) {
    return {
      ok: false,
      status: error?.status || 403,
      error: data?.error || error?.message || 'Unable to authorize stream.',
    };
  }

  return {
    ok: true,
    status: 200,
    streamUrl: data.streamUrl,
    provider: data.provider || PROVIDER_IDS.DIRECT_LICENSED,
    licenseType: data.licenseType,
    licenseSource: data.licenseSource,
  };
}

/**
 * Jamendo Commercial adapter: refuses to operate unless BOTH a client ID
 * and explicit commercial licensing flag are enabled.
 */
export function resolveJamendoConfig(env = {}) {
  if (!env.VITE_JAMENDO_CLIENT_ID) {
    return { ready: false, error: 'VITE_JAMENDO_CLIENT_ID is not configured.' };
  }
  if (String(env.VITE_JAMENDO_COMMERCIAL_LICENSE) !== 'true') {
    return {
      ready: false,
      error:
        'Non-commercial Jamendo tier cannot be used inside a paid commercial app. Enable only after securing a Jamendo Licensing commercial contract.',
    };
  }
  return { ready: true, clientId: env.VITE_JAMENDO_CLIENT_ID };
}
