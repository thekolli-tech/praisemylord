import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL  ${name}: ${err.message}`);
  }
}

// Mirror of verifySignature() in supabase/functions/razorpay-webhook/index.ts
function verifySignature(bodyText, signature, secret) {
  if (!secret || typeof signature !== 'string') return false;
  const computed = crypto.createHmac('sha256', secret).update(bodyText).digest('hex');
  if (computed.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i++) {
    diff |= computed.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return diff === 0;
}

// Mirror of state transitions in supabase/functions/razorpay-webhook/index.ts
function createMockStore() {
  return {
    webhookEvents: new Set(),
    subscriptions: new Map([
      [
        'sub_test_001',
        {
          id: 'db_sub_1',
          user_id: 'user_test_1',
          razorpay_subscription_id: 'sub_test_001',
          billing_cycle: 'monthly',
          status: 'pending',
          autopay_status: 'awaiting_authorization',
          current_start: null,
          current_end: null,
          next_billing_at: null,
          cancelled_at: null,
        },
      ],
    ]),
    profiles: new Map([
      ['user_test_1', { id: 'user_test_1', is_pro: false, pro_expires_at: null }],
    ]),
    transactions: new Map(),
  };
}

function handleWebhook(store, { rawBody, signature, eventId, secret }) {
  if (!secret) return { status: 500, body: 'Webhook secret missing' };
  if (!verifySignature(rawBody, signature || '', secret)) {
    return { status: 400, body: 'Invalid signature' };
  }

  const event = JSON.parse(rawBody);
  const resolvedEventId = eventId || `${event.event}_${event.created_at}`;
  if (store.webhookEvents.has(resolvedEventId)) {
    return { status: 200, body: 'Duplicate event ignored' };
  }

  const subEntity = event?.payload?.subscription?.entity;
  const payEntity = event?.payload?.payment?.entity;
  const rzpSubId = subEntity?.id || payEntity?.subscription_id || null;
  const eventName = event.event;

  if (rzpSubId && store.subscriptions.has(rzpSubId)) {
    const sub = store.subscriptions.get(rzpSubId);
    if (subEntity?.current_start) {
      sub.current_start = new Date(subEntity.current_start * 1000).toISOString();
    }
    if (subEntity?.current_end) {
      sub.current_end = new Date(subEntity.current_end * 1000).toISOString();
    }
    if (subEntity?.charge_at) {
      sub.next_billing_at = new Date(subEntity.charge_at * 1000).toISOString();
    }

    if (eventName === 'subscription.authenticated') {
      sub.autopay_status = 'authorized';
    } else if (eventName === 'subscription.activated' || eventName === 'subscription.charged') {
      sub.status = 'active';
      sub.autopay_status = 'active';
    } else if (
      eventName === 'subscription.pending' ||
      eventName === 'subscription.halted' ||
      eventName === 'payment.failed'
    ) {
      sub.status = 'payment_failed';
    } else if (eventName === 'subscription.cancelled') {
      sub.status = 'cancelled';
      sub.autopay_status = 'cancelled';
      sub.cancelled_at = new Date().toISOString();
    } else if (eventName === 'subscription.completed') {
      sub.status = 'expired';
      sub.autopay_status = 'completed';
    }

    const profile = store.profiles.get(sub.user_id);
    if (eventName === 'subscription.activated' || eventName === 'subscription.charged') {
      profile.is_pro = true;
      profile.pro_expires_at = sub.current_end;
    } else if (eventName === 'subscription.completed' || eventName === 'subscription.halted') {
      profile.is_pro = false;
    }

    if (payEntity?.id) {
      store.transactions.set(payEntity.id, {
        user_id: sub.user_id,
        subscription_id: sub.id,
        razorpay_payment_id: payEntity.id,
        amount_paise: payEntity.amount || null,
        currency: payEntity.currency || 'INR',
        status: payEntity.status || eventName,
      });
    }
  }

  store.webhookEvents.add(resolvedEventId);
  return { status: 200, body: 'OK' };
}

function sign(body, secret) {
  return crypto.createHmac('sha256', secret).update(body).digest('hex');
}

const TEST_SECRET = 'whsec_local_unit_test_only_not_a_real_secret';

await test('GST calculation matches ₹99 + 18% GST = ₹116.82 (11682 paise) without double tax', () => {
  const basePaise = 9900;
  const gstPaise = Math.round(basePaise * 0.18);
  const totalPaise = basePaise + gstPaise;
  assert.equal(gstPaise, 1782);
  assert.equal(totalPaise, 11682);
  assert.equal((totalPaise / 100).toFixed(2), '116.82');
});

await test('Webhook rejects missing secret with HTTP 500', () => {
  const store = createMockStore();
  const res = handleWebhook(store, { rawBody: '{}', signature: '', eventId: 'e1', secret: '' });
  assert.equal(res.status, 500);
});

await test('Webhook rejects missing, invalid, wrong-secret, and tampered signatures with HTTP 400', () => {
  const store = createMockStore();
  const payload = JSON.stringify({ event: 'subscription.activated', created_at: 1700000000 });
  const validSig = sign(payload, TEST_SECRET);

  assert.equal(handleWebhook(store, { rawBody: payload, signature: '', eventId: 'e1', secret: TEST_SECRET }).status, 400);
  assert.equal(handleWebhook(store, { rawBody: payload, signature: 'deadbeef', eventId: 'e2', secret: TEST_SECRET }).status, 400);
  assert.equal(handleWebhook(store, { rawBody: payload, signature: sign(payload, 'wrong'), eventId: 'e3', secret: TEST_SECRET }).status, 400);
  assert.equal(handleWebhook(store, { rawBody: payload + ' ', signature: validSig, eventId: 'e4', secret: TEST_SECRET }).status, 400);
  assert.equal(store.webhookEvents.size, 0);
  assert.equal(store.profiles.get('user_test_1').is_pro, false);
});

await test('Lifecycle: authenticated -> activated -> duplicate ignored -> charged renewal -> failed -> halted -> cancelled -> completed', () => {
  const store = createMockStore();
  const t1Start = 1798000000;
  const t1End = t1Start + 30 * 86400;
  const t2End = t1End + 30 * 86400;

  // 1. Mandate authorized (must NOT unlock Pro before activation/charge)
  const authBody = JSON.stringify({
    event: 'subscription.authenticated',
    created_at: t1Start,
    payload: { subscription: { entity: { id: 'sub_test_001' } } },
  });
  assert.equal(handleWebhook(store, { rawBody: authBody, signature: sign(authBody, TEST_SECRET), eventId: 'evt_auth', secret: TEST_SECRET }).status, 200);
  assert.equal(store.subscriptions.get('sub_test_001').autopay_status, 'authorized');
  assert.equal(store.profiles.get('user_test_1').is_pro, false);

  // 2. Activated + first payment ₹116.82 (11682 paise)
  const actBody = JSON.stringify({
    event: 'subscription.activated',
    created_at: t1Start + 10,
    payload: {
      subscription: { entity: { id: 'sub_test_001', current_start: t1Start, current_end: t1End, charge_at: t1End } },
      payment: { entity: { id: 'pay_test_1', subscription_id: 'sub_test_001', amount: 11682, currency: 'INR', status: 'captured', created_at: t1Start + 10 } },
    },
  });
  assert.equal(handleWebhook(store, { rawBody: actBody, signature: sign(actBody, TEST_SECRET), eventId: 'evt_act', secret: TEST_SECRET }).status, 200);
  assert.equal(store.profiles.get('user_test_1').is_pro, true);
  assert.equal(store.profiles.get('user_test_1').pro_expires_at, new Date(t1End * 1000).toISOString());
  assert.equal(store.transactions.get('pay_test_1').amount_paise, 11682);

  // 3. Duplicate delivery (idempotency)
  const dupRes = handleWebhook(store, { rawBody: actBody, signature: sign(actBody, TEST_SECRET), eventId: 'evt_act', secret: TEST_SECRET });
  assert.equal(dupRes.status, 200);
  assert.equal(dupRes.body, 'Duplicate event ignored');
  assert.equal(store.transactions.size, 1);

  // 4. Monthly renewal charge
  const renBody = JSON.stringify({
    event: 'subscription.charged',
    created_at: t1End,
    payload: {
      subscription: { entity: { id: 'sub_test_001', current_start: t1End, current_end: t2End, charge_at: t2End } },
      payment: { entity: { id: 'pay_test_2', subscription_id: 'sub_test_001', amount: 11682, currency: 'INR', status: 'captured', created_at: t1End } },
    },
  });
  assert.equal(handleWebhook(store, { rawBody: renBody, signature: sign(renBody, TEST_SECRET), eventId: 'evt_ren', secret: TEST_SECRET }).status, 200);
  assert.equal(store.profiles.get('user_test_1').is_pro, true);
  assert.equal(store.profiles.get('user_test_1').pro_expires_at, new Date(t2End * 1000).toISOString());
  assert.equal(store.transactions.size, 2);

  // 5. Payment failed
  const failBody = JSON.stringify({
    event: 'payment.failed',
    created_at: t2End + 60,
    payload: { payment: { entity: { id: 'pay_test_fail', subscription_id: 'sub_test_001', amount: 11682, currency: 'INR', status: 'failed' } } },
  });
  assert.equal(handleWebhook(store, { rawBody: failBody, signature: sign(failBody, TEST_SECRET), eventId: 'evt_fail', secret: TEST_SECRET }).status, 200);
  assert.equal(store.subscriptions.get('sub_test_001').status, 'payment_failed');

  // 6. Halted revokes Pro
  const haltBody = JSON.stringify({
    event: 'subscription.halted',
    created_at: t2End + 3600,
    payload: { subscription: { entity: { id: 'sub_test_001' } } },
  });
  assert.equal(handleWebhook(store, { rawBody: haltBody, signature: sign(haltBody, TEST_SECRET), eventId: 'evt_halt', secret: TEST_SECRET }).status, 200);
  assert.equal(store.profiles.get('user_test_1').is_pro, false);

  // 7. Cancelled updates status & autopay_status without wiping cycle end
  const canBody = JSON.stringify({
    event: 'subscription.cancelled',
    created_at: t2End + 7200,
    payload: { subscription: { entity: { id: 'sub_test_001' } } },
  });
  assert.equal(handleWebhook(store, { rawBody: canBody, signature: sign(canBody, TEST_SECRET), eventId: 'evt_can', secret: TEST_SECRET }).status, 200);
  assert.equal(store.subscriptions.get('sub_test_001').status, 'cancelled');
  assert.equal(store.subscriptions.get('sub_test_001').autopay_status, 'cancelled');
  assert.ok(store.subscriptions.get('sub_test_001').cancelled_at);

  // 8. Completed expires subscription and revokes Pro
  const compBody = JSON.stringify({
    event: 'subscription.completed',
    created_at: t2End + 10800,
    payload: { subscription: { entity: { id: 'sub_test_001' } } },
  });
  assert.equal(handleWebhook(store, { rawBody: compBody, signature: sign(compBody, TEST_SECRET), eventId: 'evt_comp', secret: TEST_SECRET }).status, 200);
  assert.equal(store.subscriptions.get('sub_test_001').status, 'expired');
  assert.equal(store.subscriptions.get('sub_test_001').autopay_status, 'completed');
  assert.equal(store.profiles.get('user_test_1').is_pro, false);
});

await test('Source audit: razorpay-webhook verifies HMAC before DB writes and checks webhook_events first', () => {
  const src = fs.readFileSync(path.join(process.cwd(), 'supabase/functions/razorpay-webhook/index.ts'), 'utf8');
  const sigIdx = src.indexOf('verifySignature(rawBody, signature, secret)');
  const err400Idx = src.indexOf("status: 400");
  const parseIdx = src.indexOf('JSON.parse(rawBody)');
  const dedupIdx = src.indexOf("from('webhook_events')");
  const updateSubIdx = src.indexOf("from('subscriptions')");
  assert.ok(sigIdx > 0 && err400Idx > sigIdx, 'Signature check must return HTTP 400');
  assert.ok(parseIdx > err400Idx, 'JSON.parse must happen AFTER signature check');
  assert.ok(dedupIdx > parseIdx && dedupIdx < updateSubIdx, 'Idempotency check must happen BEFORE DB mutations');
});

console.log(`\nResults: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
