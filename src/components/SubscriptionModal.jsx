import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  Crown,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

const STATUS_BADGES = {
  free: { label: 'Free', cls: 'bg-[#faf7f2] text-[#6b5350]' },
  pending: { label: 'Pending', cls: 'bg-amber-50 text-amber-800' },
  active: { label: 'Active', cls: 'bg-emerald-50 text-emerald-700' },
  payment_failed: { label: 'Payment Failed', cls: 'bg-red-50 text-red-700' },
  expired: { label: 'Expired', cls: 'bg-red-50 text-red-700' },
  cancelled: { label: 'Cancelled', cls: 'bg-[#faf7f2] text-[#7a6360]' },
};

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function SubscriptionModal({
  onClose,
  user,
  proActive,
  onOpenPaywall,
  onRefreshProfile,
}) {
  const [sub, setSub] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [{ data: subRow }, { data: txRows }] = await Promise.all([
        supabase
          .from('subscriptions')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('payment_transactions')
          .select('id, razorpay_payment_id, amount_paise, currency, status, paid_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(10),
      ]);
      setSub(subRow || null);
      setTransactions(Array.isArray(txRows) ? txRows : []);
    } catch {
      setError('Unable to load subscription details right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const handleCancel = async () => {
    if (!supabase || !sub) return;
    setCancelling(true);
    setError('');
    setMessage('');
    try {
      const { error: fnErr } = await supabase.functions.invoke('cancel-subscription');
      if (fnErr) throw fnErr;
      setMessage('Cancellation scheduled for the end of the current billing period.');
      await loadData();
      if (onRefreshProfile) await onRefreshProfile();
    } catch (err) {
      setError(
        err?.message ||
          'Unable to cancel automatically right now. Please cancel from your Razorpay receipt or contact support.'
      );
    } finally {
      setCancelling(false);
    }
  };

  const effectiveStatus = sub?.status || (proActive ? 'active' : 'free');
  const badge = STATUS_BADGES[effectiveStatus] || STATUS_BADGES.free;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white md:bg-[#2c1418]/18 md:p-6 md:backdrop-blur-md">
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-white md:h-[min(82vh,740px)] md:max-w-[520px] md:rounded-[32px] md:border md:border-[#2c1418]/10 md:shadow-[0_24px_80px_rgba(44,20,24,0.14)]">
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
            <Crown className="h-4 w-4 text-[#b8842d]" />
            <h2 className="font-sacred text-lg">Subscription</h2>
          </div>

          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="glass-btn flex h-10 w-10 items-center justify-center rounded-full text-[#2c1418]"
            aria-label="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </header>

        <main
          className="quiet-scroll flex-1 overflow-y-auto px-5 py-5"
          style={{ paddingBottom: 'calc(var(--safe-bottom) + 2rem)' }}
        >
          <div className="space-y-4">
            {/* Current Plan Card */}
            <div className="rounded-3xl border border-[#2c1418]/10 bg-[#fcfaf7] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-widest text-[#8a7370]">
                  Current Plan
                </span>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${badge.cls}`}>
                  {badge.label}
                </span>
              </div>

              <p className="font-sacred mt-2 text-2xl text-[#2c1418]">
                {proActive ? 'Praise My Lord Premium' : 'Free Sanctuary'}
              </p>

              <dl className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#8a7370]">Billing</dt>
                  <dd className="font-medium capitalize text-[#2c1418]">
                    {sub?.billing_cycle || '—'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#8a7370]">AutoPay Mandate</dt>
                  <dd className="font-medium capitalize text-[#2c1418]">
                    {(sub?.autopay_status || 'not_authorized').replace(/_/g, ' ')}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#8a7370]">Next Renewal</dt>
                  <dd className="font-medium text-[#2c1418]">
                    {formatDate(sub?.next_billing_at || sub?.current_end)}
                  </dd>
                </div>
              </dl>
            </div>

            {effectiveStatus === 'payment_failed' && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Your last recurring payment failed. Tap below to restore your Premium
                  subscription.
                </span>
              </div>
            )}

            {message && (
              <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
                {message}
              </p>
            )}

            {error && (
              <p className="rounded-2xl bg-red-50 px-4 py-3 text-xs text-red-700">
                {error}
              </p>
            )}

            {/* Actions */}
            <div className="space-y-2.5">
              {(!proActive || effectiveStatus === 'payment_failed') && (
                <button
                  type="button"
                  onClick={onOpenPaywall}
                  className="w-full rounded-2xl bg-[#c82b1d] py-3.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(200,43,29,0.22)] transition active:scale-[0.98]"
                >
                  {effectiveStatus === 'payment_failed' ? 'Restore Subscription' : 'Upgrade to Premium'}
                </button>
              )}

              {sub &&
                (sub.status === 'active' || sub.status === 'pending') &&
                !sub.cancel_at_cycle_end && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={cancelling}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#2c1418]/12 bg-white py-3 text-xs font-medium text-red-700 active:bg-red-50 disabled:opacity-60"
                  >
                    {cancelling ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <XCircle className="h-4 w-4" />
                    )}
                    Cancel Subscription
                  </button>
                )}
            </div>

            {/* Payment History */}
            <div>
              <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-widest text-[#8a7370]">
                Payment History
              </h3>
              {transactions.length === 0 ? (
                <p className="rounded-2xl border border-[#2c1418]/8 bg-[#fcfaf7] px-4 py-4 text-center text-xs text-[#8a7370]">
                  No payment records yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between rounded-2xl border border-[#2c1418]/8 bg-[#fcfaf7] px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[#2c1418]">
                          {tx.amount_paise ? `₹${(tx.amount_paise / 100).toFixed(2)}` : tx.currency}
                        </p>
                        <p className="text-[11px] text-[#8a7370]">{formatDate(tx.paid_at)}</p>
                      </div>
                      <span className="capitalize text-[#5e4644]">{tx.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
