import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { RAZORPAY_PAYMENT_LINK, supabase } from '../lib/supabase';

const PRO_FEATURES = [
  'Telugu, Kannada, Tamil, Malayalam & Hindi Bibles',
  'Offline downloads for all 6 languages',
  'Custom Jesus photo & MP3 hymn',
  'Custom screen title & halo glow',
];

const MONTHLY_PRICE_LABEL =
  import.meta.env.VITE_MONTHLY_PRICE_LABEL || '₹99 + 18% GST / month (₹116.82 total)';
const ANNUAL_PRICE_LABEL =
  import.meta.env.VITE_ANNUAL_PRICE_LABEL || 'Annual plan (configured on Razorpay)';

export default function PaywallModal({
  onClose,
  user,
  onRefreshStatus,
  refreshing,
  statusNotice,
  onOpenLegal,
}) {
  const [billingCycle, setBillingCycle] = useState('monthly'); // 'monthly' | 'annual'
  const [startingCheckout, setStartingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  const handleSubscribe = async () => {
    setCheckoutError('');
    if (!user) {
      setCheckoutError('Please sign in first.');
      return;
    }

    setStartingCheckout(true);
    try {
      // 1. Prefer secure backend Razorpay Subscriptions Edge Function (AutoPay mandate)
      if (supabase) {
        const { data, error } = await supabase.functions.invoke('create-subscription', {
          body: { billingCycle },
        });
        if (!error && data?.short_url) {
          window.open(data.short_url, '_blank', 'noopener,noreferrer');
          return;
        }
      }

      // 2. Fallback to configured Razorpay.me payment link (never fakes success)
      window.open(RAZORPAY_PAYMENT_LINK, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setCheckoutError(err?.message || 'Unable to open checkout. Please try again.');
    } finally {
      setStartingCheckout(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#2c1418]/28 p-4 backdrop-blur-sm sm:items-center">
      <div className="relative max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-[28px] border border-[#2c1418]/10 bg-white p-6 shadow-[0_20px_60px_rgba(44,20,24,0.16)]">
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
          Unlock Premium
        </h2>

        {/* Billing Cycle Toggle (Monthly AutoPay default) */}
        <div className="mt-4 grid grid-cols-2 rounded-2xl border border-[#2c1418]/10 bg-[#faf7f2] p-1">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`rounded-xl py-2 text-xs font-medium transition ${
              billingCycle === 'monthly'
                ? 'bg-white text-[#2c1418] shadow-sm'
                : 'text-[#8a7370]'
            }`}
          >
            Monthly AutoPay
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('annual')}
            className={`rounded-xl py-2 text-xs font-medium transition ${
              billingCycle === 'annual'
                ? 'bg-white text-[#2c1418] shadow-sm'
                : 'text-[#8a7370]'
            }`}
          >
            Annual
          </button>
        </div>

        <p className="mt-3 text-sm font-medium text-[#2c1418]">
          {billingCycle === 'monthly' ? MONTHLY_PRICE_LABEL : ANNUAL_PRICE_LABEL}
        </p>

        <ul className="mt-3.5 space-y-2">
          {PRO_FEATURES.map((feat) => (
            <li key={feat} className="flex items-center gap-2.5 text-xs text-[#3a2024]">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#c7923e]/18 text-[#9e6e1f]">
                <Check className="h-3 w-3" />
              </span>
              <span>{feat}</span>
            </li>
          ))}
        </ul>

        <div className="mt-4 rounded-2xl border border-[#c7923e]/30 bg-[#fcf6eb] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#4a3222]">
          <p className="flex items-start gap-1.5">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b8842d]" />
            <span>
              Recurring billing requires your explicit AutoPay authorization on Razorpay.
              Cancel anytime before renewal.
            </span>
          </p>
          <p className="mt-1.5 text-[#5e3d14]">
            If using direct payment, enter <strong>₹116.82</strong> and add{' '}
            <strong className="break-all">{user?.email || 'your email'}</strong> in the note.
          </p>
        </div>

        {checkoutError && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{checkoutError}</span>
          </div>
        )}

        {statusNotice && (
          <p className="mt-3 rounded-xl bg-[#fcf6eb] px-3 py-2 text-center text-xs text-[#5e3d14]">
            {statusNotice}
          </p>
        )}

        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={handleSubscribe}
            disabled={startingCheckout}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#c82b1d] py-3.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(200,43,29,0.22)] transition active:scale-[0.98] disabled:opacity-60"
          >
            {startingCheckout ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ExternalLink className="h-4 w-4" />
            )}
            <span>
              {billingCycle === 'monthly'
                ? 'Continue to Razorpay'
                : 'Select Annual Plan'}
            </span>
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

        <p className="mt-3 text-center text-[10px] text-[#8a7370]">
          English Bible, Prayers &amp; default Sanctuary stay free forever.
        </p>

        {onOpenLegal && (
          <div className="mt-2.5 flex items-center justify-center gap-2 text-[10px] text-[#8a7370]">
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
