import React from 'react';
import { ChevronLeft, Cross, Smartphone, ShieldCheck, WifiOff } from 'lucide-react';

export default function AboutView({ onClose, bibleSource }) {
  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-black">
      {/* Header */}
      <header
        className="flex items-center justify-between border-b border-white/10 px-4 pb-3"
        style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}
      >
        <button
          type="button"
          onClick={onClose}
          className="glass-btn flex h-11 w-11 items-center justify-center rounded-full text-white/90"
          aria-label="Back to home"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>

        <h2 className="font-sacred text-lg tracking-wide text-amber-100">About</h2>
        <div className="w-11" />
      </header>

      <main
        className="quiet-scroll flex-1 overflow-y-auto px-5 py-6"
        style={{ paddingBottom: 'calc(var(--safe-bottom) + 2rem)' }}
      >
        <div className="mx-auto max-w-md space-y-5">
          {/* Identity Card */}
          <div className="liquid-glass rounded-3xl p-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-amber-200/30 bg-amber-200/10 text-amber-200">
              <Cross className="h-6 w-6" />
            </div>
            <h3 className="font-sacred text-2xl text-amber-50">Praise My Lord</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/70">
              A quiet, distraction-free Christian Prayer and King James Version Bible
              companion designed for daily reflection.
            </p>
            <p className="mt-3 text-[11px] tracking-widest uppercase text-white/40">
              Offline Bible: {bibleSource === 'full' ? 'Complete KJV (66 Books)' : 'Built-in Fallback Chapters'}
            </p>
          </div>

          {/* Android Install Instructions */}
          <div className="liquid-glass rounded-3xl p-5">
            <div className="mb-3 flex items-center gap-2.5 text-amber-200">
              <Smartphone className="h-5 w-5" />
              <h4 className="font-medium tracking-wide">Add to Android Home Screen</h4>
            </div>
            <ol className="space-y-2.5 text-sm leading-relaxed text-white/80">
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-amber-100">
                  1
                </span>
                <span>Open this app in <strong>Google Chrome</strong> on your Android phone.</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-amber-100">
                  2
                </span>
                <span>Tap the <strong>three-dot menu (⋮)</strong> in the top-right corner.</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-amber-100">
                  3
                </span>
                <span>Tap <strong>&ldquo;Add to Home screen&rdquo;</strong> or <strong>&ldquo;Install app&rdquo;</strong>.</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-amber-100">
                  4
                </span>
                <span>Confirm to launch full-screen anytime, even without internet.</span>
              </li>
            </ol>
          </div>

          {/* Offline & Privacy */}
          <div className="liquid-glass rounded-3xl p-5 space-y-3">
            <div className="flex items-start gap-3">
              <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-200/80" />
              <div>
                <h4 className="text-sm font-medium text-white/95">100% Offline-First</h4>
                <p className="mt-1 text-xs leading-relaxed text-white/65">
                  The portrait, hymn, bell chime, prayers, and KJV Bible are bundled locally.
                  Your bookmarks and last-read chapter stay only on this device.
                </p>
              </div>
            </div>
            <div className="h-px bg-white/10" />
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-200/80" />
              <div>
                <h4 className="text-sm font-medium text-white/95">Pure & Simple</h4>
                <p className="mt-1 text-xs leading-relaxed text-white/65">
                  No AI, no accounts, no ads, no tracking, and no external API calls.
                  Everyone shares the exact same quiet experience.
                </p>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-white/35">
            Scripture text: King James Version (Public Domain)
          </p>
        </div>
      </main>
    </div>
  );
}
