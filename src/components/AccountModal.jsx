import React from 'react';
import {
  Crown,
  Download,
  LogOut,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { GLOW_PRESETS } from '../lib/supabase';
import { APP_VERSION } from '../lib/appUpdate';
import { useTheme } from '../lib/theme';

export default function AccountModal({
  onClose,
  user,
  profile,
  proActive,
  refreshing,
  onRefreshStatus,
  onOpenPaywall,
  onOpenSubscription,
  glowColor,
  onSelectGlow,
  onResetCustomizations,
  onSignOut,
  onCheckUpdates,
  checkingUpdate,
  updateNotice,
}) {
  const { themeMode, setThemeMode } = useTheme();
  const expiryLabel = profile?.pro_expires_at
    ? new Date(profile.pro_expires_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : null;

  const isExpired = Boolean(profile?.is_pro && !proActive);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-4 backdrop-blur-sm sm:items-center"
      style={{ backgroundColor: 'var(--bg-backdrop)' }}
    >
      <div
        className="relative w-full max-w-sm rounded-[28px] border p-6 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-page)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#2c1418]/5 text-[#6b5350] active:bg-[#2c1418]/10"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-sm font-semibold uppercase ${
              proActive
                ? 'border-[#b8842d]/45 bg-[#f7efe2] text-[#5e3d14]'
                : 'border-[#2c1418]/12 bg-[#faf7f2] text-[#2c1418]'
            }`}
          >
            {(user?.email || 'U').charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[#2c1418]">
              {user?.email || 'Signed In'}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs">
              {proActive ? (
                <span className="inline-flex items-center gap-1 text-[#9e6e1f]">
                  <Crown className="h-3.5 w-3.5" />
                  Pro Active{expiryLabel ? ` · ${expiryLabel}` : ''}
                </span>
              ) : isExpired ? (
                <span className="text-red-700">
                  Expired{expiryLabel ? ` (${expiryLabel})` : ''}
                </span>
              ) : (
                <span className="text-[#8a7370]">Free Tier</span>
              )}
            </div>
          </div>
        </div>

        {/* Appearance: Light / Dark / System Default */}
        <div
          className="mt-4 rounded-2xl border p-3"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <p
            className="mb-2 text-[10px] font-medium uppercase tracking-widest"
            style={{ color: 'var(--text-muted)' }}
          >
            Appearance
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'light', label: 'Light', Icon: Sun },
              { id: 'dark', label: 'Dark', Icon: Moon },
              { id: 'system', label: 'System', Icon: Monitor },
            ].map(({ id, label, Icon }) => {
              const active = themeMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setThemeMode(id)}
                  className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-medium transition ${
                    active ? 'glass-btn-active font-semibold' : ''
                  }`}
                  style={{
                    borderColor: active ? 'var(--btn-active-border)' : 'var(--border-subtle)',
                    backgroundColor: active ? undefined : 'var(--bg-input)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold)' }} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {proActive && (
          <div className="mt-5 rounded-2xl border border-[#2c1418]/8 bg-[#fcfaf7] p-3.5">
            <p className="mb-2.5 text-[11px] font-medium uppercase tracking-widest text-[#8a7370]">
              Halo Glow
            </p>
            <div className="flex items-center justify-between gap-2">
              {GLOW_PRESETS.map((preset) => {
                const active = glowColor?.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => onSelectGlow(preset.hex)}
                    title={preset.name}
                    aria-label={preset.name}
                    className={`h-8 w-8 rounded-full border-2 transition ${
                      active ? 'scale-110 border-[#2c1418]' : 'border-[#2c1418]/15 opacity-85'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-5 space-y-2.5">
          {!proActive && (
            <button
              type="button"
              onClick={onOpenPaywall}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#c82b1d] py-3 text-sm font-medium text-white shadow-[0_6px_20px_rgba(200,43,29,0.22)] transition active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4" />
              Upgrade Pro
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSubscription}
            className="glass-btn flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-medium text-[#2c1418]"
          >
            <Crown className="h-3.5 w-3.5 text-[#b8842d]" />
            Manage Subscription
          </button>

          <button
            type="button"
            onClick={onRefreshStatus}
            disabled={refreshing}
            className="glass-btn flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-medium text-[#2c1418] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Status
          </button>

          {proActive && (
            <button
              type="button"
              onClick={onResetCustomizations}
              className="glass-btn flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-medium text-[#5e4644]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Default
            </button>
          )}

          <button
            type="button"
            onClick={onCheckUpdates}
            disabled={checkingUpdate}
            className="glass-btn flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-medium text-[#2c1418] disabled:opacity-60"
          >
            <Download className={`h-3.5 w-3.5 text-[#b8842d] ${checkingUpdate ? 'animate-pulse' : ''}`} />
            {checkingUpdate ? 'Checking...' : 'Check for Updates'}
          </button>

          {updateNotice && (
            <p className="text-center text-[11px] text-[#7a6360]">{updateNotice}</p>
          )}

          <button
            type="button"
            onClick={onSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#2c1418]/10 bg-[#faf7f2] py-2.5 text-xs font-medium text-red-700 active:bg-red-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        <p className="mt-4 text-center text-[10px] tracking-widest uppercase text-[#8a7370]">
          v{APP_VERSION}
        </p>
      </div>
    </div>
  );
}
