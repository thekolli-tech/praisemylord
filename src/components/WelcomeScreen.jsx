import React, { useState } from 'react';
import { Loader2, Mail } from 'lucide-react';
import { getAuthRedirectUrl, isSupabaseConfigured, supabase } from '../lib/supabase';

export default function WelcomeScreen({ onOpenLegal }) {
  const [showEmail, setShowEmail] = useState(false);
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleGoogleAuth = async () => {
    if (!supabase) return;
    setError('');
    setMessage('');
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
      setError(err?.message || 'Google sign-in failed. Please try again.');
      setLoading(false);
    }
  };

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
        setMessage('Account created. Check your email to confirm, then sign in.');
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
      }
    } catch (err) {
      setError(err?.message || 'Unable to sign in. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center bg-white px-6 py-10 text-[#2c1418]">
      {/* Subtle golden breathing halo */}
      <div className="halo-glow opacity-55" style={{ top: '34%' }} aria-hidden="true" />

      <div className="relative z-10 flex w-full max-w-sm flex-col items-center text-center">
        {/* Centered logo */}
        <img
          src="/logo.png"
          alt="Praise My Lord"
          className="h-auto w-52 max-w-[70vw] object-contain mix-blend-multiply select-none"
          draggable={false}
        />

        <h1 className="font-sacred mt-3 text-3xl font-normal tracking-wide text-[#2c1418]">
          Praise My Lord
        </h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#7a6360]">
          A quiet sanctuary for daily prayer, scripture, and stillness.
        </p>

        {/* Auth Card */}
        <div className="mt-8 w-full space-y-3">
          {!isSupabaseConfigured ? (
            <div className="rounded-2xl border border-[#c7923e]/35 bg-[#fcf6eb] p-4 text-left text-xs leading-relaxed text-[#5e3d14]">
              <p className="font-medium">Supabase not connected yet</p>
              <p className="mt-1">
                Copy <code className="rounded bg-white px-1 py-0.5">.env.example</code> to{' '}
                <code className="rounded bg-white px-1 py-0.5">.env</code> and configure{' '}
                <code className="rounded bg-white px-1 py-0.5">VITE_SUPABASE_URL</code> and{' '}
                <code className="rounded bg-white px-1 py-0.5">VITE_SUPABASE_ANON_KEY</code>.
              </p>
            </div>
          ) : (
            <>
              {/* Prominent Continue with Google button */}
              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={loading}
                className="flex w-full items-center justify-center gap-3 rounded-2xl border border-[#2c1418]/14 bg-white px-5 py-3.5 text-sm font-semibold text-[#2c1418] shadow-[0_8px_24px_rgba(44,20,24,0.08)] transition active:scale-[0.98] disabled:opacity-60"
              >
                {loading && !showEmail ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#c82b1d]" />
                ) : (
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
                    />
                  </svg>
                )}
                <span>Continue with Google</span>
              </button>

              {/* Subtle toggle for Email Sign In / Sign Up backup */}
              <button
                type="button"
                onClick={() => {
                  setShowEmail((prev) => !prev);
                  setError('');
                  setMessage('');
                }}
                className="pt-1 text-xs font-medium text-[#7a6360] underline-offset-4 transition hover:text-[#2c1418] hover:underline"
              >
                {showEmail ? 'Hide email sign in' : 'Use email instead'}
              </button>

              {showEmail && (
                <div className="mt-2 rounded-3xl border border-[#2c1418]/10 bg-[#fcfaf7] p-4 text-left shadow-sm">
                  <div className="mb-3 grid grid-cols-2 rounded-xl border border-[#2c1418]/10 bg-white p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signin');
                        setError('');
                        setMessage('');
                      }}
                      className={`rounded-lg py-1.5 text-xs font-medium transition ${
                        mode === 'signin'
                          ? 'bg-[#c82b1d]/10 text-[#9e2116]'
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
                      className={`rounded-lg py-1.5 text-xs font-medium transition ${
                        mode === 'signup'
                          ? 'bg-[#c82b1d]/10 text-[#9e2116]'
                          : 'text-[#8a7370]'
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>

                  <form onSubmit={handleEmailAuth} className="space-y-2.5">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email address"
                      autoComplete="email"
                      className="w-full rounded-xl border border-[#2c1418]/12 bg-white px-3.5 py-2.5 text-sm text-[#2c1418] placeholder-[#8a7370] outline-none focus:border-[#c82b1d]/40"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password (min. 6 characters)"
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      className="w-full rounded-xl border border-[#2c1418]/12 bg-white px-3.5 py-2.5 text-sm text-[#2c1418] placeholder-[#8a7370] outline-none focus:border-[#c82b1d]/40"
                    />

                    <button
                      type="submit"
                      disabled={loading}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#c82b1d] py-2.5 text-sm font-medium text-white shadow-[0_6px_18px_rgba(200,43,29,0.20)] transition active:scale-[0.98] disabled:opacity-60"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Mail className="h-4 w-4" />
                      )}
                      {mode === 'signin' ? 'Sign In' : 'Create Account'}
                    </button>
                  </form>
                </div>
              )}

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
            </>
          )}
        </div>

        {/* Quiet legal links */}
        <div className="mt-8 flex items-center justify-center gap-2 text-[10px] tracking-wide text-[#8a7370]">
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
      </div>
    </div>
  );
}
