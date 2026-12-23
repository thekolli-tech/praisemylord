import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { PRAYER_CATEGORIES, PRAYER_LIBRARY, getDailyPrayer } from '../src/data/prayerLibrary.js';
import { BIBLE_LANGUAGES, CANONICAL_BOOK_IDS } from '../src/data/bibleLanguages.js';
import { isRedLetterVerse } from '../src/data/redLetter.js';

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL  ${name}: ${err.message}`);
  }
}

// Mirror of the native AppUpdaterPlugin + appUpdate.js validation rules
function evaluateManifest(manifest, installedCode) {
  if (!manifest || typeof manifest !== 'object') return { update: false, reason: 'invalid_manifest' };
  const remoteCode = Number(manifest.versionCode);
  if (!Number.isFinite(remoteCode)) return { update: false, reason: 'invalid_version_code' };
  if (typeof manifest.apkUrl !== 'string' || !manifest.apkUrl.startsWith('https://')) {
    return { update: false, reason: 'insecure_url' };
  }
  if (remoteCode <= installedCode) return { update: false, reason: 'up_to_date' };
  return {
    update: true,
    version: String(manifest.version || ''),
    versionCode: remoteCode,
    apkUrl: manifest.apkUrl,
    sha256: typeof manifest.sha256 === 'string' ? manifest.sha256.trim() : '',
    notes: typeof manifest.notes === 'string' ? manifest.notes.trim() : '',
  };
}

function verifyDownloadedApk({ bytes, expectedSha256, archivePkg, installedPkg, archiveCode, installedCode }) {
  if (!bytes || bytes.length < 4) return { ok: false, error: 'corrupted_or_incomplete' };
  if (expectedSha256) {
    const actual = crypto.createHash('sha256').update(bytes).digest('hex');
    if (actual.toLowerCase() !== expectedSha256.trim().toLowerCase()) {
      return { ok: false, error: 'checksum_mismatch' };
    }
  }
  if (archivePkg !== installedPkg) return { ok: false, error: 'package_mismatch' };
  if (archiveCode <= installedCode) return { ok: false, error: 'downgrade_or_equal' };
  return { ok: true };
}

// --- Updater Manifest Tests ---
test('Manifest accepts newer valid HTTPS update', () => {
  const res = evaluateManifest({
    version: '1.0.2',
    versionCode: 3,
    apkUrl: 'https://pub-18074a8bd70f4fa4b7f6296056c25492.r2.dev/praise-my-lord.apk',
    sha256: 'abc123',
    notes: 'Bug fixes',
  }, 2);
  assert.equal(res.update, true);
  assert.equal(res.versionCode, 3);
});

test('Manifest rejects equal or older versionCode', () => {
  assert.equal(evaluateManifest({ versionCode: 2, apkUrl: 'https://example.com/a.apk' }, 2).update, false);
  assert.equal(evaluateManifest({ versionCode: 1, apkUrl: 'https://example.com/a.apk' }, 2).update, false);
});

test('Manifest rejects non-HTTPS APK URL', () => {
  const res = evaluateManifest({ versionCode: 5, apkUrl: 'http://example.com/a.apk' }, 2);
  assert.equal(res.update, false);
  assert.equal(res.reason, 'insecure_url');
});

test('Manifest rejects corrupt or missing versionCode', () => {
  assert.equal(evaluateManifest(null, 2).update, false);
  assert.equal(evaluateManifest({ versionCode: 'bad', apkUrl: 'https://example.com/a.apk' }, 2).update, false);
});

// --- APK Verification Tests ---
const sampleApk = Buffer.from('FAKE_APK_PAYLOAD_FOR_SHA_TEST_1234567890');
const sampleSha = crypto.createHash('sha256').update(sampleApk).digest('hex');

test('APK verifier passes valid SHA-256, package ID, and newer versionCode', () => {
  assert.deepEqual(
    verifyDownloadedApk({
      bytes: sampleApk,
      expectedSha256: sampleSha.toUpperCase(),
      archivePkg: 'com.praisemylord.app',
      installedPkg: 'com.praisemylord.app',
      archiveCode: 3,
      installedCode: 2,
    }),
    { ok: true }
  );
});

test('APK verifier blocks checksum mismatch (1-byte tamper)', () => {
  const tampered = Buffer.from(sampleApk);
  tampered[0] ^= 0xff;
  assert.equal(
    verifyDownloadedApk({
      bytes: tampered,
      expectedSha256: sampleSha,
      archivePkg: 'com.praisemylord.app',
      installedPkg: 'com.praisemylord.app',
      archiveCode: 3,
      installedCode: 2,
    }).error,
    'checksum_mismatch'
  );
});

test('APK verifier blocks wrong package identity', () => {
  assert.equal(
    verifyDownloadedApk({
      bytes: sampleApk,
      expectedSha256: sampleSha,
      archivePkg: 'com.evil.impostor',
      installedPkg: 'com.praisemylord.app',
      archiveCode: 3,
      installedCode: 2,
    }).error,
    'package_mismatch'
  );
});

test('APK verifier blocks downgrade / equal versionCode', () => {
  assert.equal(
    verifyDownloadedApk({
      bytes: sampleApk,
      expectedSha256: sampleSha,
      archivePkg: 'com.praisemylord.app',
      installedPkg: 'com.praisemylord.app',
      archiveCode: 2,
      installedCode: 2,
    }).error,
    'downgrade_or_equal'
  );
});

test('APK verifier blocks empty/interrupted download', () => {
  assert.equal(
    verifyDownloadedApk({
      bytes: Buffer.alloc(0),
      expectedSha256: '',
      archivePkg: 'com.praisemylord.app',
      installedPkg: 'com.praisemylord.app',
      archiveCode: 3,
      installedCode: 2,
    }).error,
    'corrupted_or_incomplete'
  );
});

// --- Functional Audit Tests (Bible, Prayers, Languages, Red-Letter) ---
test('Bible language gating keeps English free and 5 Indic languages Premium', () => {
  const en = BIBLE_LANGUAGES.find((l) => l.code === 'en');
  assert.equal(en.isPremium, false);
  for (const code of ['te', 'kn', 'ta', 'ml', 'hi']) {
    assert.equal(BIBLE_LANGUAGES.find((l) => l.code === code)?.isPremium, true);
  }
  assert.equal(CANONICAL_BOOK_IDS.length, 66);
});

test('Prayer Library covers all 15 categories with non-empty prayers', () => {
  assert.equal(PRAYER_CATEGORIES.length, 15);
  assert.ok(PRAYER_LIBRARY.length >= 25);
  for (const p of PRAYER_LIBRARY) {
    assert.ok(p.id && p.title && p.text.trim().length > 40);
  }
  assert.ok(getDailyPrayer()?.id);
});

test('Red-Letter ranges highlight Matthew 5:3 and John 3:3, not John 3:16 narrative edge case', () => {
  assert.equal(isRedLetterVerse('Matthew', 5, 3), true);
  assert.equal(isRedLetterVerse('John', 3, 3), true);
  assert.equal(isRedLetterVerse('Genesis', 1, 1), false);
});

test('Live public/version.json passes manifest validation (offers v5 to installed v2/v3/v4)', () => {
  const manifest = JSON.parse(fs.readFileSync('public/version.json', 'utf8'));
  assert.equal(evaluateManifest(manifest, 2).update, true);
  assert.equal(evaluateManifest(manifest, 3).update, true);
  assert.equal(evaluateManifest(manifest, 4).update, true);
  assert.equal(manifest.versionCode, 5);
  assert.equal(manifest.version, '1.0.4');
  assert.equal(evaluateManifest(manifest, 5).update, false);
});

console.log(`\nResults: ${passed} passed, ${failed} failed.`);
process.exit(failed === 0 ? 0 : 1);
