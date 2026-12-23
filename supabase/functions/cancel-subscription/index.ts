// Supabase Edge Function: cancel-subscription
// Cancels the authenticated user's active Razorpay subscription at end of current billing cycle.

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
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Authentication required.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const rzpKeyId = Deno.env.get('RAZORPAY_KEY_ID');
    const rzpSecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authErr,
    } = await userClient.auth.getUser();
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Invalid session.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!rzpKeyId || !rzpSecret) {
      return new Response(
        JSON.stringify({ error: 'Razorpay credentials not configured on server.' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: subRow } = await admin
      .from('subscriptions')
      .select('id, razorpay_subscription_id, status')
      .eq('user_id', user.id)
      .in('status', ['active', 'pending', 'payment_failed'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!subRow?.razorpay_subscription_id) {
      return new Response(JSON.stringify({ error: 'No active subscription found.' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const authToken = btoa(`${rzpKeyId}:${rzpSecret}`);
    const rzpRes = await fetch(
      `https://api.razorpay.com/v1/subscriptions/${subRow.razorpay_subscription_id}/cancel`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ cancel_at_cycle_end: 1 }),
      }
    );

    const data = await rzpRes.json();
    if (!rzpRes.ok) {
      return new Response(
        JSON.stringify({ error: data?.error?.description || 'Cancellation failed.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    await admin
      .from('subscriptions')
      .update({
        cancel_at_cycle_end: true,
        autopay_status: 'cancellation_scheduled',
        cancelled_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', subRow.id);

    return new Response(JSON.stringify({ status: 'cancellation_scheduled' }), {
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
