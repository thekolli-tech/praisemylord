// Supabase Edge Function: create-subscription
// Creates a real Razorpay recurring subscription (monthly or annual) with AutoPay mandate.
// Secrets required: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
//   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_MONTHLY_PLAN_ID, RAZORPAY_ANNUAL_PLAN_ID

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

    const { billingCycle = 'monthly' } = await req.json().catch(() => ({}));
    const cycle = billingCycle === 'annual' ? 'annual' : 'monthly';
    const planId =
      cycle === 'annual'
        ? Deno.env.get('RAZORPAY_ANNUAL_PLAN_ID')
        : Deno.env.get('RAZORPAY_MONTHLY_PLAN_ID');

    if (!rzpKeyId || !rzpSecret || !planId) {
      return new Response(
        JSON.stringify({ error: 'Razorpay subscription plans are not yet configured on the server.' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authToken = btoa(`${rzpKeyId}:${rzpSecret}`);
    const rzpRes = await fetch('https://api.razorpay.com/v1/subscriptions', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        plan_id: planId,
        total_count: cycle === 'annual' ? 5 : 60,
        customer_notify: 1,
        notes: {
          user_id: user.id,
          email: user.email || '',
          billing_cycle: cycle,
        },
      }),
    });

    const sub = await rzpRes.json();
    if (!rzpRes.ok || !sub?.id) {
      return new Response(
        JSON.stringify({ error: sub?.error?.description || 'Failed to create Razorpay subscription.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const admin = createClient(supabaseUrl, serviceKey);
    await admin.from('subscriptions').insert({
      user_id: user.id,
      razorpay_subscription_id: sub.id,
      razorpay_plan_id: planId,
      billing_cycle: cycle,
      status: 'pending',
      autopay_status: 'awaiting_authorization',
    });

    return new Response(
      JSON.stringify({
        subscription_id: sub.id,
        short_url: sub.short_url,
        billing_cycle: cycle,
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
