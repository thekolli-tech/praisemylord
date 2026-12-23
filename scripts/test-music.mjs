import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  isMusicLanguagePremium,
  MUSIC_CATEGORIES,
  MUSIC_LANGUAGES,
  STREAMING_PROVIDER_MATRIX,
} from '../src/data/musicCatalog.js';
import {
  getProviderAvailability,
  PROVIDER_IDS,
  resolveDirectLicensedStream,
  resolveJamendoConfig,
  validatePlaybackPolicy,
} from '../src/lib/musicProviders.js';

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

await test('Music catalog defines 6 languages (English free, 5 Indic Premium)', () => {
  assert.equal(MUSIC_LANGUAGES.length, 6);
  assert.equal(isMusicLanguagePremium('en'), false);
  for (const code of ['te', 'hi', 'ta', 'kn', 'ml']) {
    assert.equal(isMusicLanguagePremium(code), true, `${code} must be Premium`);
  }
});

await test('Music catalog defines all 11 required categories (+ All filter)', () => {
  const realCats = MUSIC_CATEGORIES.filter((c) => c.slug !== 'all');
  assert.equal(realCats.length, 11);
  assert.equal(STREAMING_PROVIDER_MATRIX.length, 6);
});

await test('YouTubeFreeEmbedAdapter refuses paid/premium Indic languages', () => {
  const te = validatePlaybackPolicy({
    provider: PROVIDER_IDS.YOUTUBE_FREE_EMBED,
    languageCode: 'te',
    proActive: true,
  });
  assert.equal(te.allowed, false);
  assert.equal(te.code, 'paywall_prohibited_by_provider');

  const en = validatePlaybackPolicy({
    provider: PROVIDER_IDS.YOUTUBE_FREE_EMBED,
    languageCode: 'en',
    proActive: false,
  });
  assert.equal(en.allowed, true);
});

await test('JamendoCommercialAdapter refuses unconfigured or non-commercial usage', () => {
  assert.equal(resolveJamendoConfig({}).ready, false);
  assert.equal(resolveJamendoConfig({ VITE_JAMENDO_CLIENT_ID: 'abc' }).ready, false);
  assert.equal(
    resolveJamendoConfig({
      VITE_JAMENDO_CLIENT_ID: 'abc',
      VITE_JAMENDO_COMMERCIAL_LICENSE: 'true',
    }).ready,
    true
  );
});

await test('DirectLicensedAdapter enforces premium gating and missing track ID rejection', async () => {
  const missing = await resolveDirectLicensedStream({ supabaseClient: null, track: null, proActive: true });
  assert.equal(missing.ok, false);
  assert.equal(missing.status, 400);

  const locked = await resolveDirectLicensedStream({
    supabaseClient: null,
    track: { id: 't1', language_code: 'hi' },
    proActive: false,
  });
  assert.equal(locked.ok, false);
  assert.equal(locked.status, 403);
  assert.equal(locked.code, 'premium_required');

  const unconfigured = await resolveDirectLicensedStream({
    supabaseClient: null,
    track: { id: 't2', language_code: 'en' },
    proActive: false,
  });
  assert.equal(unconfigured.ok, false);
  assert.equal(unconfigured.status, 503);
});

await test('Provider availability marks B2B/unlicensed providers disabled by default', () => {
  const avail = getProviderAvailability({ supabaseConfigured: true });
  assert.equal(avail[PROVIDER_IDS.DIRECT_LICENSED].configured, true);
  assert.equal(avail[PROVIDER_IDS.JAMENDO_COMMERCIAL].configured, false);
  assert.equal(avail[PROVIDER_IDS.TUNED_GLOBAL].configured, false);
  assert.equal(avail[PROVIDER_IDS.SEVEN_DIGITAL].configured, false);
});

await test('Source audit: get-music-stream checks rights, 401, 403, and pro_expires_at', () => {
  const src = fs.readFileSync(
    path.join(process.cwd(), 'supabase/functions/get-music-stream/index.ts'),
    'utf8'
  );
  assert.ok(src.includes('rights_permit_streaming'), 'Must check rights_permit_streaming');
  assert.ok(src.includes('is_published'), 'Must check is_published');
  assert.ok(src.includes('status: 401'), 'Must return 401 for missing JWT on premium track');
  assert.ok(src.includes('status: 403'), 'Must return 403 for inactive/expired subscription');
  assert.ok(src.includes('pro_expires_at'), 'Must check pro_expires_at expiry');
});

await test('Zero fabricated song URLs exist in music UI or catalog config', () => {
  const catalogSrc = fs.readFileSync(path.join(process.cwd(), 'src/data/musicCatalog.js'), 'utf8');
  const viewSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/MusicView.jsx'), 'utf8');
  assert.equal(/https?:\/\/.*\.mp3/i.test(catalogSrc), false);
  assert.equal(/https?:\/\/.*\.mp3/i.test(viewSrc), false);
});

console.log(`\nResults: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
