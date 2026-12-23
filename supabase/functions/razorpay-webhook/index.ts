// Supabase Edge Function: razorpay-webhook
// Verifies X-Razorpay-Signature (HMAC-SHA256), deduplicates via webhook_events,
// and updates subscriptions, payment_transactions, and profiles.is_pro / pro_expires_at.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

async function verifySignature(bodyText: string, signature: string, secret: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(bodyText));
  const computed = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  if (computed.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i++) {
    diff |= computed.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return diff === 0;
}

Deno.serve(async (req) => {
  try {
    const secret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    if (!secret) {
      return new Response('Webhook secret missing', { status: 500 });
    }

    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature') || '';
    const valid = await verifySignature(rawBody, signature, secret);
    if (!valid) {
      return new Response('Invalid signature', { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const eventId = req.headers.get('x-razorpay-event-id') || `${event.event}_${event.created_at}`;
    const admin = createClient(supabaseUrl, serviceKey);

    // Idempotency: ignore already-processed webhook events
    const { data: existingEvent } = await admin
      .from('webhook_events')
      .select('event_id')
      .eq('event_id', eventId)
      .maybeSingle();
    if (existingEvent) {
      return new Response('Duplicate event ignored', { status: 200 });
    }

    const subEntity = event?.payload?.subscription?.entity;
    const payEntity = event?.payload?.payment?.entity;
    const rzpSubId = subEntity?.id || payEntity?.subscription_id || null;
    const userId = subEntity?.notes?.user_id || payEntity?.notes?.user_id || null;

    if (rzpSubId) {
      const eventName = event.event;
      const updates: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };

      if (subEntity?.current_start) {
        updates.current_start = new Date(subEntity.current_start * 1000).toISOString();
      }
      if (subEntity?.current_end) {
        updates.current_end = new Date(subEntity.current_end * 1000).toISOString();
      }
      if (subEntity?.charge_at) {
        updates.next_billing_at = new Date(subEntity.charge_at * 1000).toISOString();
      }

      if (eventName === 'subscription.authenticated') {
        updates.autopay_status = 'authorized';
      } else if (eventName === 'subscription.activated' || eventName === 'subscription.charged') {
        updates.status = 'active';
        updates.autopay_status = 'active';
      } else if (eventName === 'subscription.pending' || eventName === 'subscription.halted' || eventName === 'payment.failed') {
        updates.status = 'payment_failed';
      } else if (eventName === 'subscription.cancelled') {
        updates.status = 'cancelled';
        updates.autopay_status = 'cancelled';
        updates.cancelled_at = new Date().toISOString();
      } else if (eventName === 'subscription.completed') {
        updates.status = 'expired';
        updates.autopay_status = 'completed';
      }

      const { data: subRow } = await admin
        .from('subscriptions')
        .update(updates)
        .eq('razorpay_subscription_id', rzpSubId)
        .select('id, user_id, current_end, status')
        .maybeSingle();

      const resolvedUserId = subRow?.user_id || userId;
      if (resolvedUserId) {
        if (eventName === 'subscription.activated' || eventName === 'subscription.charged') {
          const expiresAt = updates.current_end || subRow?.current_end || null;
          await admin
            .from('profiles')
            .update({ is_pro: true, pro_expires_at: expiresAt })
            .eq('id', resolvedUserId);
        } else if (eventName === 'subscription.completed' || eventName === 'subscription.halted') {
          await admin
            .from('profiles')
            .update({ is_pro: false })
            .eq('id', resolvedUserId);
        }

        if (payEntity?.id) {
          await admin.from('payment_transactions').upsert(
            {
              user_id: resolvedUserId,
              subscription_id: subRow?.id || null,
              razorpay_payment_id: payEntity.id,
              amount_paise: payEntity.amount || null,
              currency: payEntity.currency || 'INR',
              status: payEntity.status || eventName,
              paid_at: payEntity.created_at
                ? new Date(payEntity.created_at * 1000).toISOString()
                : new Date().toISOString(),
              raw_event: event,
            },
            { onConflict: 'razorpay_payment_id' }
          );
        }
      }
    }

    await admin.from('webhook_events').insert({
      event_id: eventId,
      event_type: event.event || 'unknown',
    });

    return new Response('OK', { status: 200 });
  } catch (err) {
    return new Response(err?.message || 'Webhook error', { status: 500 });
  }
});
