// Supabase Edge Function: get-bible-audio
// Enforces server-side Premium entitlement for Telugu, Kannada, Tamil, Malayalam, and Hindi
// Bible audio recordings while keeping English permanently free.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const PREMIUM_LANGS = new Set(['te', 'kn', 'ta', 'ml', 'hi']);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { langCode = 'en', bookId = 'GEN', chapter = 1 } = await req.json().catch(() => ({}));
    const baseUrl = (Deno.env.get('BIBLE_AUDIO_STORAGE_URL') || '').replace(/\/$/, '');

    if (!baseUrl) {
      return new Response(
        JSON.stringify({ error: 'Audio storage URL is not configured on the server.' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (PREMIUM_LANGS.has(langCode)) {
      const authHeader = req.headers.get('Authorization');
      if (!authHeader) {
        return new Response(JSON.stringify({ error: 'Sign in required for Premium audio.' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
      const client = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
      });

      const {
        data: { user },
      } = await client.auth.getUser();
      if (!user) {
        return new Response(JSON.stringify({ error: 'Invalid session.' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: profile } = await client
        .from('profiles')
        .select('is_pro, pro_expires_at')
        .eq('id', user.id)
        .maybeSingle();

      const active =
        Boolean(profile?.is_pro) &&
        Boolean(profile?.pro_expires_at) &&
        new Date(profile.pro_expires_at).getTime() > Date.now();

      if (!active) {
        return new Response(JSON.stringify({ error: 'Active Premium subscription required.' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const url = `${baseUrl}/${langCode}/${String(bookId).toUpperCase()}/${Number(chapter)}.mp3`;
    return new Response(JSON.stringify({ url }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message || 'Server error.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
