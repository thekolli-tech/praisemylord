// Supabase Edge Function: get-music-stream
// Resolves an authorized streaming URL for a published, licensed music track.
// Security rules:
//   - Checks track exists, is_published = true, and rights_permit_streaming = true.
//   - English ('en') tracks stay FREE permanently.
//   - All other languages require valid JWT + active profiles.is_pro with pro_expires_at in the future.
//   - Never returns stream_url for unlicensed or unauthorized requests.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { trackId } = await req.json().catch(() => ({}));
    if (!trackId || typeof trackId !== 'string') {
      return new Response(JSON.stringify({ error: 'trackId is required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const admin = createClient(supabaseUrl, serviceKey);

    const { data: track, error: trackErr } = await admin
      .from('music_tracks')
      .select(
        'id, title, artist, language_code, provider, provider_track_id, stream_url, artwork_url, duration_seconds, license_type, license_source, rights_permit_streaming, is_published'
      )
      .eq('id', trackId)
      .maybeSingle();

    if (trackErr || !track || !track.is_published) {
      return new Response(JSON.stringify({ error: 'Track not found.' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!track.rights_permit_streaming || !track.stream_url) {
      return new Response(
        JSON.stringify({ error: 'Streaming rights are not active for this track.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if the track's language is premium
    const { data: lang } = await admin
      .from('music_languages')
      .select('is_premium')
      .eq('code', track.language_code)
      .maybeSingle();

    const requiresPremium = lang ? Boolean(lang.is_premium) : track.language_code !== 'en';
    const authHeader = req.headers.get('Authorization');
    let authenticatedUserId: string | null = null;

    if (authHeader) {
      const userClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const {
        data: { user },
      } = await userClient.auth.getUser();
      authenticatedUserId = user?.id || null;
    }

    if (requiresPremium) {
      if (!authenticatedUserId) {
        return new Response(
          JSON.stringify({ error: 'Sign in required for Premium music.' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: profile } = await admin
        .from('profiles')
        .select('is_pro, pro_expires_at')
        .eq('id', authenticatedUserId)
        .maybeSingle();

      const active =
        Boolean(profile?.is_pro) &&
        Boolean(profile?.pro_expires_at) &&
        new Date(profile.pro_expires_at).getTime() > Date.now();

      if (!active) {
        return new Response(
          JSON.stringify({ error: 'Active Premium subscription required.' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    if (authenticatedUserId) {
      await admin.from('music_recently_played').insert({
        user_id: authenticatedUserId,
        track_id: track.id,
      });
    }

    return new Response(
      JSON.stringify({
        id: track.id,
        title: track.title,
        artist: track.artist,
        provider: track.provider,
        streamUrl: track.stream_url,
        artworkUrl: track.artwork_url,
        durationSeconds: track.duration_seconds,
        licenseType: track.license_type,
        licenseSource: track.license_source,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message || 'Server error.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
