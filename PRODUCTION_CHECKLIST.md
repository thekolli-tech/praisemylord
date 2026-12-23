# Praise My Lord — Production Deployment Checklist

- **App ID / Package**: `com.praisemylord.app`
- **Repository**: `https://github.com/thekolli-tech/praisemylord`
- **Current Version**: `1.0.1` (`versionCode: 2`)
- **Build Environment**: Node.js `24` + Eclipse Temurin JDK `21`

## Phase 1 — Supabase
- [ ] Run `supabase/schema.sql` in **Supabase Dashboard → SQL Editor** (safe, idempotent; preserves existing rows).
- [ ] Verify tables exist with RLS enabled: `profiles`, `subscriptions`, `payment_transactions`, `webhook_events`.
- [ ] Authenticate Supabase CLI (`npx supabase login`) and link your project (`npx supabase link --project-ref <ref>`).
- [ ] Deploy all 4 Edge Functions:
  ```powershell
  npx supabase functions deploy create-subscription
  npx supabase functions deploy cancel-subscription
  npx supabase functions deploy razorpay-webhook --no-verify-jwt
  npx supabase functions deploy get-bible-audio --no-verify-jwt
  ```
- [ ] Add Redirect URLs under **Authentication → URL Configuration**:
  - `com.praisemylord.app://login-callback`
  - `com.praisemylord.app://verify-email`

## Phase 2 — Razorpay (TEST MODE First)
- [ ] Create Monthly & Annual subscription plans in **Razorpay Dashboard → Subscriptions → Plans** (Test Mode first).
- [ ] Set Supabase Edge Function secrets:
  - `RAZORPAY_KEY_ID`
  - `RAZORPAY_KEY_SECRET`
  - `RAZORPAY_WEBHOOK_SECRET`
  - `RAZORPAY_MONTHLY_PLAN_ID`
  - `RAZORPAY_ANNUAL_PLAN_ID`
- [ ] Register webhook URL in **Razorpay Dashboard → Webhooks**:
  - `https://<project-ref>.supabase.co/functions/v1/razorpay-webhook`
  - Events: `subscription.authenticated`, `subscription.activated`, `subscription.charged`, `subscription.pending`, `subscription.halted`, `subscription.cancelled`, `subscription.completed`, `payment.failed`
- [ ] Verify test-mode subscription creation, explicit AutoPay authorization, renewal, failed payment, duplicate webhook idempotency, and cancellation before enabling live mode.

## Phase 3 — Cloudflare R2 (Independent APK Hosting)
- [ ] Create a Cloudflare R2 bucket (e.g., `praisemylord-updates`) and attach a public custom HTTPS domain (e.g., `https://updates.yourdomain.com`).
- [ ] Add GitHub Actions Repository Secrets:
  - `R2_ACCOUNT_ID`
  - `R2_ACCESS_KEY_ID`
  - `R2_SECRET_ACCESS_KEY`
  - `R2_BUCKET`
  - `R2_PUBLIC_URL`
  - `VITE_UPDATE_MANIFEST_URL` (e.g., `https://updates.yourdomain.com/version.json`)
- [ ] Verify `praise-my-lord.apk` uploads **before** `version.json` and that `sha256` matches.

## Phase 4 — Permanent Android Release Signing Key
- [ ] Generate a permanent keystore **outside the repository** and back it up securely:
  ```powershell
  keytool -genkeypair -v -keystore "$env:USERPROFILE\.android\praisemylord-release.keystore" -alias praisemylord -keyalg RSA -keysize 2048 -validity 10000
  ```
- [ ] Record its **SHA-1** and **SHA-256** fingerprints and add them to **Google Cloud Console → OAuth Android Client** (`com.praisemylord.app`) and `public/.well-known/assetlinks.json`.
- [ ] Encode keystore to base64 and store in GitHub Actions Secrets:
  - `ANDROID_KEYSTORE_BASE64`
  - `ANDROID_KEYSTORE_PASSWORD`
  - `ANDROID_KEY_ALIAS`
  - `ANDROID_KEY_PASSWORD`
- [ ] Never commit `.keystore`, `.jks`, or passwords to git.

## Phase 5 — Google Auth & Email Verification Testing
- [ ] Install APK on a physical Android device.
- [ ] Test Gmail signup → tap verification link (warm & cold start) → opens app directly.
- [ ] Test expired/reused verification link & Resend Verification Email.
- [ ] Test Google Sign-In, cancellation, logout, and session persistence across app restart.

## Phase 6 — Full On-Device QA
- [ ] Free user: English Bible & Audio work; other 5 languages locked.
- [ ] Premium user: Telugu, Kannada, Tamil, Malayalam, Hindi Bibles & Voice customization unlock and work offline.
- [ ] Native Bible Audio: screen-off playback, notification Play/Pause/Prev/Next, speed (`0.5x`–`2x`), headphone disconnect pause, incoming call interruption, resume on restart.
- [ ] Themes: Light, Dark (matching reference), System Default live switching + Android status/navigation bars.
- [ ] Self-update: Install `versionCode 2`, publish `versionCode 3` to R2, verify download → SHA-256 check → Package Installer upgrade preserves bookmarks & session.
