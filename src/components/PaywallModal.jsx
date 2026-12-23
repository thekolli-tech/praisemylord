import React, { useState } from 'react';
import { Check, CreditCard, Loader2, RefreshCw, Sparkles, X } from 'lucide-react';
import { RAZORPAY_KEY_ID, RAZORPAY_PLAN_ID } from '../lib/supabase';

const PRO_FEATURES = [
  'Custom Jesus photo',
  'Custom MP3 hymn',
  'Custom screen title',
  'Custom halo glow',
];

function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () =>
        reject(new Error('Failed to load Razorpay Checkout.'))
      );
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error('Failed to load Razorpay Checkout.'));
    document.body.appendChild(script);
  });
}

export default function PaywallModal({
  onClose,
  user,
  onRefreshStatus,
  refreshing,
  statusNotice,
  onOpenLegal,
}) {
  const [subscribing, setSubscribing] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  const isRazorpayConfigured =
    Boolean(RAZORPAY_KEY_ID) &&
    !RAZORPAY_KEY_ID.includes('your_key_id') &&
    Boolean(RAZORPAY_PLAN_ID) &&
    !RAZORPAY_PLAN_ID.includes('your_monthly_plan_id');

  const handleSubscribe = async () => {
    setCheckoutError('');
    if (!user?.id) {
      setCheckoutError('Please sign in first to start your subscription.');
      return;
    }
    if (!isRazorpayConfigured) {
      setCheckoutError(
        'Set VITE_RAZORPAY_KEY_ID and VITE_RAZORPAY_PLAN_ID in .env to enable checkout.'
      );
      return;
    }

    setSubscribing(true);
    try {
      const response = await fetch('/api/razorpay/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          email: user.email || '',
          planId: RAZORPAY_PLAN_ID,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error || 'Could not create Razorpay subscription.');
      }

      const subscriptionId = data?.subscription_id || data?.subscriptionId || data?.id;
      if (!subscriptionId) {
        throw new Error('Missing subscription ID from server.');
      }

      await loadRazorpayScript();

      const rzp = new window.Razorpay({
        key: RAZORPAY_KEY_ID,
        subscription_id: subscriptionId,
        name: 'Praise My Lord',
        description: 'Pro Customization (₹99 + 18% GST/month = ₹116.82)',
        prefill: {
          email: user.email || '',
        },
        notes: {
          user_id: user.id,
        },
        theme: {
          color: '#c82b1d',
        },
        handler: async () => {
          await onRefreshStatus();
        },
        modal: {
          ondismiss: () => {
            setSubscribing(false);
          },
        },
      });

      rzp.on('payment.failed', (resp) => {
        setCheckoutError(
          resp?.error?.description || 'Payment failed. Please try again.'
        );
        setSubscribing(false);
      });

      rzp.open();
    } catch (err) {
      setCheckoutError(err?.message || 'Unable to launch Razorpay Checkout.');
    } finally {
      setSubscribing(false);
    }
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

        <ul className="mt-4 space-y-2.5">
          {PRO_FEATURES.map((feat) => (
            <li key={feat} className="flex items-center gap-2.5 text-sm text-[#3a2024]">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#c7923e]/18 text-[#9e6e1f]">
                <Check className="h-3.5 w-3.5" />
              </span>
              <span>{feat}</span>
            </li>
          ))}
        </ul>

        <p className="mt-4 rounded-2xl border border-[#2c1418]/8 bg-[#fcfaf7] px-3.5 py-2.5 text-center text-xs text-[#7a6360]">
          Core Bible, Prayers &amp; default Sanctuary stay free forever.
        </p>

        {checkoutError && (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-center text-xs text-red-700">
            {checkoutError}
          </p>
        )}

        {statusNotice && (
          <p className="mt-3 rounded-xl bg-[#fcf6eb] px-3 py-2 text-center text-xs text-[#5e3d14]">
            {statusNotice}
          </p>
        )}

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={handleSubscribe}
            disabled={subscribing}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#c82b1d] py-3.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(200,43,29,0.22)] transition active:scale-[0.98] disabled:opacity-60"
          >
            {subscribing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CreditCard className="h-4 w-4" />
            )}
            {subscribing ? 'Opening Checkout...' : 'Subscribe with Razorpay'}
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

        {onOpenLegal && (
          <div className="mt-4 flex items-center justify-center gap-2 text-[10px] text-[#8a7370]">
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
