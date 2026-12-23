import fs from 'fs';
import path from 'path';

let failures = 0;
function check(label, cond, detail = '') {
  if (cond) {
    console.log(`PASS  ${label}${detail ? ' — ' + detail : ''}`);
  } else {
    failures++;
    console.error(`FAIL  ${label}${detail ? ' — ' + detail : ''}`);
  }
}

// 1. Version parity across package.json, version.json, appUpdate.js, build.gradle
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const ver = JSON.parse(fs.readFileSync('public/version.json', 'utf8'));
const appUpd = fs.readFileSync('src/lib/appUpdate.js', 'utf8');
const gradle = fs.readFileSync('android/app/build.gradle', 'utf8');

const mVer = appUpd.match(/APP_VERSION\s*=\s*'([^']+)'/)?.[1];
const mCode = Number(appUpd.match(/APP_VERSION_CODE\s*=\s*(\d+)/)?.[1]);
const gVer = gradle.match(/versionName\s+"([^"]+)"/)?.[1];
const gCode = Number(gradle.match(/versionCode\s+(\d+)/)?.[1]);

check('Version name parity', pkg.version === ver.version && ver.version === mVer && mVer === gVer,
  `pkg=${pkg.version} manifest=${ver.version} js=${mVer} gradle=${gVer}`);
check('Version code parity', ver.versionCode === mCode && mCode === gCode,
  `manifest=${ver.versionCode} js=${mCode} gradle=${gCode}`);
check('Manifest has minSupportedVersionCode', Number.isInteger(ver.minSupportedVersionCode),
  String(ver.minSupportedVersionCode));
check('Manifest points to R2 HTTPS endpoint', ver.apkUrl === 'https://pub-18074a8bd70f4fa4b7f6296056c25492.r2.dev/praise-my-lord.apk',
  ver.apkUrl);

// 2. Package ID parity
const capCfg = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
const manifestXml = fs.readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
check('Package ID is com.praisemylord.app',
  capCfg.appId === 'com.praisemylord.app' && gradle.includes('applicationId "com.praisemylord.app"'));
check('Deep links registered (login-callback & verify-email)',
  manifestXml.includes('android:host="login-callback"') && manifestXml.includes('android:host="verify-email"'));
check('Foreground media service & permissions declared',
  manifestXml.includes('android:name=".BibleAudioService"') &&
  manifestXml.includes('FOREGROUND_SERVICE_MEDIA_PLAYBACK') &&
  manifestXml.includes('REQUEST_INSTALL_PACKAGES'));

// 3. Assetlinks contains permanent release fingerprint
const assetlinks = JSON.parse(fs.readFileSync('public/.well-known/assetlinks.json', 'utf8'));
const fps = assetlinks?.[0]?.target?.sha256_cert_fingerprints || [];
check('assetlinks.json includes release SHA-256',
  fps.includes('E7:88:93:5A:D0:DA:05:EB:A9:BC:8C:6D:CB:42:3E:69:CA:D1:E7:6F:3F:72:E5:19:C7:DB:0C:A4:61:3C:FC:2F'));

// 4. All 6 Bible datasets valid (66 books, 1189 chapters, 0 stray backslashes)
for (const [code, file] of [
  ['en', 'public/bible-kjv.json'],
  ['te', 'public/bibles/te.json'],
  ['kn', 'public/bibles/kn.json'],
  ['ta', 'public/bibles/ta.json'],
  ['ml', 'public/bibles/ml.json'],
  ['hi', 'public/bibles/hi.json'],
]) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const chCount = data.reduce((s, b) => s + b.chapters.length, 0);
  const bad = data.reduce((s, b) => s + b.chapters.reduce((cs, ch) => cs + ch.filter(v => String(v).includes('\\')).length, 0), 0);
  check(`Bible ${code.toUpperCase()} integrity`, data.length === 66 && chCount === 1189 && bad === 0,
    `books=${data.length} chapters=${chCount} stray_backslash=${bad}`);
}

// 5. Secret leak scan across src/, public/, and dist/
const secretPatterns = [/sb_secret_[A-Za-z0-9_-]{10,}/, /SUPABASE_SERVICE_ROLE_KEY/, /RAZORPAY_KEY_SECRET/, /BEGIN [A-Z ]*PRIVATE KEY/];
const leaks = [];
function scanDir(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) scanDir(full);
    else if (/\.(js|jsx|ts|tsx|json|html|css)$/.test(entry.name) && entry.size < 2_000_000) {
      const txt = fs.readFileSync(full, 'utf8');
      for (const re of secretPatterns) {
        if (re.test(txt)) leaks.push(`${full} matched ${re}`);
      }
    }
  }
}
scanDir('src');
scanDir('public');
scanDir('dist');
check('Zero secret leaks in src/public/dist', leaks.length === 0, leaks.join('; '));

console.log(failures === 0 ? '\nALL QA CHECKS PASSED!' : `\n${failures} CHECK(S) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
