import React from 'react';
import { ChevronLeft, ShieldCheck, FileText } from 'lucide-react';

export default function LegalModal({ type, onClose, onSwitch }) {
  const isPrivacy = type === 'privacy';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white md:bg-[#2c1418]/18 md:p-6 md:backdrop-blur-md">
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-white md:h-[min(84vh,780px)] md:max-w-[680px] md:rounded-[32px] md:border md:border-[#2c1418]/10 md:shadow-[0_24px_80px_rgba(44,20,24,0.14)]">
        {/* Header */}
        <header
          className="flex items-center justify-between border-b border-[#2c1418]/8 px-4 pb-3 md:pt-5"
          style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="glass-btn flex h-10 w-10 items-center justify-center rounded-full text-[#2c1418]"
            aria-label="Back"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2 text-[#2c1418]">
            {isPrivacy ? (
              <ShieldCheck className="h-4 w-4 text-[#c82b1d]" />
            ) : (
              <FileText className="h-4 w-4 text-[#c82b1d]" />
            )}
            <h2 className="font-sacred text-lg tracking-wide">
              {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
            </h2>
          </div>

          <div className="w-10" />
        </header>

        {/* Switch tabs */}
        <div className="border-b border-[#2c1418]/8 px-5 py-2.5">
          <div className="mx-auto grid max-w-xs grid-cols-2 rounded-2xl border border-[#2c1418]/10 bg-[#faf7f2] p-1">
            <button
              type="button"
              onClick={() => onSwitch('privacy')}
              className={`rounded-xl py-1.5 text-xs font-medium transition ${
                isPrivacy ? 'bg-white text-[#2c1418] shadow-sm' : 'text-[#8a7370]'
              }`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onSwitch('terms')}
              className={`rounded-xl py-1.5 text-xs font-medium transition ${
                !isPrivacy ? 'bg-white text-[#2c1418] shadow-sm' : 'text-[#8a7370]'
              }`}
            >
              Terms &amp; Conditions
            </button>
          </div>
        </div>

        {/* Body */}
        <main
          className="quiet-scroll flex-1 overflow-y-auto px-6 py-6"
          style={{ paddingBottom: 'calc(var(--safe-bottom) + 2rem)' }}
        >
          <div className="mx-auto max-w-lg space-y-5 text-sm leading-relaxed text-[#3a2024]">
            <p className="text-xs tracking-widest uppercase text-[#8a7370]">
              Effective Date: December 22, 2026
            </p>

            {isPrivacy ? (
              <>
                <p>
                  <strong>Praise My Lord</strong> is built as a quiet, offline-first Christian
                  Prayer and King James Version (KJV) Bible application. We respect your privacy
                  and collect only the minimum information required when you choose to sign in or
                  subscribe.
                </p>

                <section className="space-y-2">
                  <h3 className="font-sacred text-lg text-[#2c1418]">1. Free Offline Use</h3>
                  <p>
                    You do not need an account to read the Bible, view prayers, listen to the
                    bundled hymn, bookmark verses, or use the prayer timer. All Bible bookmarks,
                    last-read chapters, font size, and reading preferences are stored solely on
                    your device using <code>localStorage</code>.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-sacred text-lg text-[#2c1418]">2. Account Information</h3>
                  <p>
                    If you choose to sign in using Email &amp; Password or Google OAuth via{' '}
                    <strong>Supabase</strong>, we store your email address, account ID, subscription
                    status (<code>is_pro</code>, <code>pro_expires_at</code>), custom screen title,
                    and halo glow preference in our secure database.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-sacred text-lg text-[#2c1418]">3. Custom Media Uploads</h3>
                  <p>
                    Pro subscribers who upload a custom image or MP3 audio track have those files
                    stored locally inside their browser (<code>IndexedDB</code>) so they remain
                    private and available offline. We do not sell, share, or publish your personal
                    files.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-sacred text-lg text-[#2c1418]">4. Payments</h3>
                  <p>
                    Optional Pro subscriptions are processed securely by{' '}
                    <strong>Razorpay</strong>. We do not store your credit/debit card numbers, UPI
                    PINs, or banking credentials on our servers.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-sacred text-lg text-[#2c1418]">
                    5. No AI, Ads, or Tracking
                  </h3>
                  <p>
                    Praise My Lord contains no AI chatbots, no targeted advertising, and no
                    third-party behavioral analytics or tracking scripts.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-sacred text-lg text-[#2c1418]">6. Data Deletion</h3>
                  <p>
                    You may clear local data at any time through your browser settings. To request
                    deletion of your signed-in account and profile record, please contact us using
                    the email associated with the service.
                  </p>
                </section>
              </>
            ) : (
              <>
                <p>
                  By accessing or using <strong>Praise My Lord</strong>, you agree to these Terms
                  &amp; Conditions. Please read them carefully.
                </p>

                <section className="space-y-2">
                  <h3 className="font-sacred text-lg text-[#2c1418]">1. Free Core Sanctuary</h3>
                  <p>
                    Core features — including the King James Version (KJV) Bible reader (public
                    domain), traditional static prayers, bundled hymn playback, bookmarks, and
                    silent prayer timer — are provided free of charge for personal, non-commercial
                    devotional use.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-sacred text-lg text-[#2c1418]">
                    2. Pro Customization Subscription
                  </h3>
                  <p>
                    Optional Pro Customization is billed monthly at{' '}
                    <strong>₹99 + 18% GST (₹116.82 total per month)</strong> via Razorpay
                    Subscriptions. Active Pro access unlocks custom portrait upload, custom MP3
                    hymn upload, custom screen title, and custom halo glow color while your
                    subscription remains active.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-sacred text-lg text-[#2c1418]">
                    3. Renewal, Cancellation &amp; Expiry
                  </h3>
                  <p>
                    Subscriptions renew monthly unless cancelled prior to the next billing date.
                    If a subscription expires or is cancelled, the app gracefully reverts to the
                    default logo, portrait, hymn, and title. Your saved Bible bookmarks and reading
                    history remain intact on your device.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-sacred text-lg text-[#2c1418]">4. Refunds</h3>
                  <p>
                    Subscription payments are generally non-refundable once the billing period has
                    started, except in cases of duplicate charges or verified technical billing
                    errors, which will be reviewed promptly upon request.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-sacred text-lg text-[#2c1418]">5. Acceptable Use</h3>
                  <p>
                    You agree not to misuse the app, attempt to bypass subscription verification,
                    or upload unlawful content for personal customization. You are responsible for
                    ensuring you have rights to any personal image or audio files you choose to use.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-sacred text-lg text-[#2c1418]">6. Disclaimer</h3>
                  <p>
                    Praise My Lord is provided &ldquo;as is&rdquo; without warranties of any kind.
                    Traditional prayers and scripture are offered for personal devotional reflection
                    and are not a substitute for professional medical, legal, or pastoral counsel.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-sacred text-lg text-[#2c1418]">7. Updates to Terms</h3>
                  <p>
                    We may update these terms occasionally to reflect service or legal changes.
                    Continued use of the app after updates constitutes acceptance of the revised
                    terms.
                  </p>
                </section>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
