import React, { useState } from 'react';
import { CheckCircle2, Loader2, Mail, Monitor, Moon, Sun } from 'lucide-react';
import {
  classifyAuthError,
  getAuthRedirectUrl,
  getEmailVerifyRedirectUrl,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import { useTheme } from '../lib/theme';

export default function WelcomeScreen({ onOpenLegal, verifyState, onClearVerify }) {
  const { isDark, themeMode, setThemeMode } = useTheme();
  const [showEmail, setShowEmail] = useState(false);
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleGoogleAuth = async () => {
    if (!supabase || loading) return;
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
      setError(classifyAuthError(err));
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    if (!supabase || loading) return;
    setError('');
    setMessage('');
    setLoading(true);
    try {
      if (mode === 'signup') {
        const { error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: getEmailVerifyRedirectUrl() },
        });
        if (err) throw err;
        setPendingEmail(email.trim());
        setMessage('Verification link sent. Open your email and tap Verify to continue.');
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
      }
    } catch (err) {
      setError(classifyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!supabase || !pendingEmail || resending) return;
    setResending(true);
    setError('');
    try {
      const { error: err } = await supabase.auth.resend({
        type: 'signup',
        email: pendingEmail,
        options: { emailRedirectTo: getEmailVerifyRedirectUrl() },
      });
      if (err) throw err;
      setMessage('A fresh verification email has been sent.');
    } catch (err) {
      setError(classifyAuthError(err));
    } finally {
      setResending(false);
    }
  };

  const cycleTheme = () => {
    const order = ['system', 'light', 'dark'];
    setThemeMode(order[(order.indexOf(themeMode) + 1) % order.length]);
  };

  return (
    <div
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-6 py-10 transition-colors"
      style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}
    >
      {/* Subtle theme toggle in top-right */}
      <button
        type="button"
        onClick={cycleTheme}
        className="glass-btn fixed right-4 top-4 z-20 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium"
        style={{ marginTop: 'var(--safe-top)', color: 'var(--text-primary)' }}
        title="Switch theme"
      >
        {themeMode === 'system' ? (
          <Monitor className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold)' }} />
        ) : isDark ? (
          <Moon className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold)' }} />
        ) : (
          <Sun className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold)' }} />
        )}
        <span className="capitalize">{themeMode}</span>
      </button>

      {/* Subtle golden breathing halo */}
      <div className="halo-glow opacity-55" style={{ top: '32%' }} aria-hidden="true" />

      <div className="relative z-10 flex w-full max-w-sm flex-col items-center text-center">
        <img
          src={isDark ? '/jesus-dark.png' : '/logo.png'}
          alt="Praise My Lord"
          className={`h-auto object-contain select-none ${
            isDark ? 'w-44 rounded-3xl' : 'w-52 max-w-[70vw] mix-blend-multiply'
          }`}
          draggable={false}
        />

        <h1 className="font-sacred mt-3 text-3xl font-normal tracking-wide">
          Praise My Lord
        </h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          A quiet sanctuary for daily prayer, scripture, and stillness.
        </p>

        {/* Verification Feedback Banner */}
        {verifyState && (
          <div
            className={`mt-5 w-full rounded-2xl border p-4 text-left text-xs ${
              verifyState.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700'
                : 'border-red-500/30 bg-red-500/10 text-red-500'
            }`}
          >
            <div className="flex items-start gap-2">
              {verifyState.ok && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
              <span>
                {verifyState.ok
                  ? 'Email verified successfully! You may now continue.'
                  : verifyState.error}
              </span>
            </div>
            {onClearVerify && (
              <button
                type="button"
                onClick={onClearVerify}
                className="mt-2 text-[11px] underline opacity-80"
              >
                Dismiss
              </button>
            )}
          </div>
        )}

        {/* Auth Card */}
        <div className="mt-7 w-full space-y-3">
          {!isSupabaseConfigured ? (
            <div
              className="rounded-2xl border p-4 text-left text-xs leading-relaxed"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-secondary)',
              }}
            >
              <p className="font-medium">Supabase not connected yet</p>
              <p className="mt-1">
                Configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>{' '}
                to enable sign-in.
              </p>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={loading}
                className="glass-btn flex w-full items-center justify-center gap-3 rounded-2xl px-5 py-3.5 text-sm font-semibold shadow-sm transition active:scale-[0.98] disabled:opacity-60"
                style={{ color: 'var(--text-primary)' }}
              >
                {loading && !showEmail ? (
                  <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--accent)' }} />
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

              <button
                type="button"
                onClick={() => {
                  setShowEmail((prev) => !prev);
                  setError('');
                  setMessage('');
                }}
                className="pt-1 text-xs font-medium underline-offset-4 hover:underline"
                style={{ color: 'var(--text-muted)' }}
              >
                {showEmail ? 'Hide email sign in' : 'Use email instead'}
              </button>

              {showEmail && (
                <div
                  className="mt-2 rounded-3xl border p-4 text-left"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div
                    className="mb-3 grid grid-cols-2 rounded-xl border p-1"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signin');
                        setError('');
                        setMessage('');
                      }}
                      className={`rounded-lg py-1.5 text-xs font-medium transition ${
                        mode === 'signin' ? 'bg-white/15 font-semibold' : 'opacity-65'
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
                        mode === 'signup' ? 'bg-white/15 font-semibold' : 'opacity-65'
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
                      className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password (min. 6 characters)"
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />

                    <button
                      type="submit"
                      disabled={loading}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#c82b1d] py-2.5 text-sm font-medium text-white transition active:scale-[0.98] disabled:opacity-60"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Mail className="h-4 w-4" />
                      )}
                      {mode === 'signin' ? 'Sign In' : 'Create Account'}
                    </button>
                  </form>

                  {pendingEmail && (
                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={resending}
                      className="mt-3 w-full text-center text-xs underline opacity-80 disabled:opacity-40"
                    >
                      {resending ? 'Sending...' : 'Resend verification email'}
                    </button>
                  )}
                </div>
              )}

              {error && (
                <p className="rounded-xl bg-red-500/12 px-3 py-2 text-xs text-red-500">
                  {error}
                </p>
              )}
              {message && (
                <p className="rounded-xl bg-emerald-500/12 px-3 py-2 text-xs text-emerald-600">
                  {message}
                </p>
              )}
            </>
          )}
        </div>

        {/* Quiet legal links */}
        <div
          className="mt-8 flex items-center justify-center gap-2 text-[10px] tracking-wide"
          style={{ color: 'var(--text-muted)' }}
        >
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="hover:underline"
          >
            Privacy Policy
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenLegal('terms')}
            className="hover:underline"
          >
            Terms &amp; Conditions
          </button>
        </div>
      </div>
    </div>
  );
}
