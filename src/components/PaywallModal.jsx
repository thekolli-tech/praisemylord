import React from 'react';
import { Check, ExternalLink, RefreshCw, Sparkles, X } from 'lucide-react';
import { RAZORPAY_PAYMENT_LINK } from '../lib/supabase';

const PRO_FEATURES = [
  'Custom Jesus photo',
  'Custom MP3 hymn',
  'Custom screen title',
  'Custom halo glow',
];

export default function PaywallModal({
  onClose,
  user,
  onRefreshStatus,
  refreshing,
  statusNotice,
  onOpenLegal,
}) {
  const handlePay = () => {
    window.open(RAZORPAY_PAYMENT_LINK, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#2c1418]/28 p-4 backdrop-blur-sm sm:items-center">
      <div className="relative w-full max-w-sm rounded-[28px] border border-[#2c1418]/10 bg-white p-6 shadow-[0_20px_60px_rgba(44,20,24,0.16)]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#2c1418]/5 text-[#6b5350] active:bg-[#2c1418]/10"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#c82b1d]/10 text-[#c82b1d]">
          <Sparkles className="h-5 w-5" />
        </div>

        <h2 className="font-sacred text-2xl leading-snug text-[#2c1418]">
          Unlock Personal Customization
        </h2>

        <p className="mt-2 text-sm font-medium text-[#2c1418]">
          ₹99 + 18% GST / month{' '}
          <span className="font-normal text-[#7a6360]">(₹116.82 total)</span>
        </p>

        <ul className="mt-4 space-y-2">
          {PRO_FEATURES.map((feat) => (
            <li key={feat} className="flex items-center gap-2.5 text-sm text-[#3a2024]">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#c7923e]/18 text-[#9e6e1f]">
                <Check className="h-3.5 w-3.5" />
              </span>
              <span>{feat}</span>
            </li>
          ))}
        </ul>

        <div className="mt-4 rounded-2xl border border-[#c7923e]/30 bg-[#fcf6eb] px-3.5 py-3 text-xs leading-relaxed text-[#4a3222]">
          <p>
            • Enter <strong>₹116.82</strong> on the payment page.
          </p>
          <p className="mt-1">
            • Add your signed-in email{' '}
            (<strong className="break-all">{user?.email || 'your email'}</strong>) in the
            payment note/purpose so we can activate Pro on your account.
          </p>
        </div>

        {statusNotice && (
          <p className="mt-3 rounded-xl bg-[#fcf6eb] px-3 py-2 text-center text-xs text-[#5e3d14]">
            {statusNotice}
          </p>
        )}

        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={handlePay}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#c82b1d] py-3.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(200,43,29,0.22)] transition active:scale-[0.98]"
          >
            <span>Pay ₹116.82 via Razorpay</span>
            <ExternalLink className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onRefreshStatus}
            disabled={refreshing}
            className="glass-btn flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-medium text-[#2c1418] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Checking Status...' : 'Refresh Subscription Status'}
          </button>
        </div>

        <p className="mt-3 text-center text-[11px] text-[#8a7370]">
          Core Bible, Prayers &amp; default Sanctuary stay free forever.
        </p>

        {onOpenLegal && (
          <div className="mt-3 flex items-center justify-center gap-2 text-[10px] text-[#8a7370]">
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-[#2c1418] hover:underline"
            >
              Privacy Policy
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-[#2c1418] hover:underline"
            >
              Terms &amp; Conditions
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
