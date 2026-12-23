import React, { useState } from 'react';
import { Loader2, Mail, X } from 'lucide-react';
import { getAuthRedirectUrl, isSupabaseConfigured, supabase } from '../lib/supabase';

export default function AuthModal({ onClose, reason }) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setError('');
    setMessage('');
    setLoading(true);
    try {
      if (mode === 'signup') {
        const { error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        setMessage('Account created! Check your email to confirm, or sign in now.');
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        onClose();
      }
    } catch (err) {
      setError(err?.message || 'Unable to sign in. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    if (!supabase) return;
    setError('');
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: getAuthRedirectUrl(),
        },
      });
      if (err) throw err;
    } catch (err) {
      setError(err?.message || 'Google sign-in failed.');
      setLoading(false);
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

        <h2 className="font-sacred text-2xl text-[#2c1418]">
          {mode === 'signin' ? 'Sign In' : 'Sign Up'}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#7a6360]">
          {reason || 'Sign in to manage optional Pro customization.'}
        </p>

        {!isSupabaseConfigured ? (
          <div className="mt-5 rounded-2xl border border-[#c7923e]/35 bg-[#fcf6eb] p-4 text-xs leading-relaxed text-[#5e3d14]">
            <p className="font-medium">Supabase not connected yet</p>
            <p className="mt-1">
              Copy <code className="rounded bg-white px-1 py-0.5">.env.example</code> to{' '}
              <code className="rounded bg-white px-1 py-0.5">.env</code> and add your Supabase keys.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 rounded-2xl border border-[#2c1418]/10 bg-[#faf7f2] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                  setMessage('');
                }}
                className={`rounded-xl py-2 text-xs font-medium transition ${
                  mode === 'signin'
                    ? 'bg-white text-[#2c1418] shadow-sm'
                    : 'text-[#8a7370]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                  setMessage('');
                }}
                className={`rounded-xl py-2 text-xs font-medium transition ${
                  mode === 'signup'
                    ? 'bg-white text-[#2c1418] shadow-sm'
                    : 'text-[#8a7370]'
                }`}
              >
                Sign Up
              </button>
            </div>

            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={loading}
              className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-2xl border border-[#2c1418]/12 bg-white py-3 text-sm font-medium text-[#2c1418] shadow-sm transition active:scale-[0.98] disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-4 flex items-center gap-3 text-[11px] uppercase tracking-widest text-[#8a7370]">
              <div className="h-px flex-1 bg-[#2c1418]/10" />
              <span>or</span>
              <div className="h-px flex-1 bg-[#2c1418]/10" />
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                autoComplete="email"
                className="w-full rounded-2xl border border-[#2c1418]/12 bg-[#faf7f2] px-4 py-3 text-sm text-[#2c1418] placeholder-[#8a7370] outline-none focus:border-[#c82b1d]/40"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min. 6 characters)"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                className="w-full rounded-2xl border border-[#2c1418]/12 bg-[#faf7f2] px-4 py-3 text-sm text-[#2c1418] placeholder-[#8a7370] outline-none focus:border-[#c82b1d]/40"
              />

              {error && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </p>
              )}
              {message && (
                <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#c82b1d] py-3 text-sm font-medium text-white shadow-[0_6px_20px_rgba(200,43,29,0.22)] transition active:scale-[0.98] disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                {mode === 'signin' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
