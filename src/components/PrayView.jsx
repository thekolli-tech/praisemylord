import React, { useMemo, useState } from 'react';
import { ChevronLeft, Cross } from 'lucide-react';
import { PRAYERS } from '../data/prayers';

export default function PrayView({
  onClose,
  showHailMary,
  onToggleHailMary,
  portraitSrc = '/jesus.png',
  appTitle = 'Praise My Lord',
  glowStyle,
  isCustomImage = false,
}) {
  const visiblePrayers = useMemo(
    () => PRAYERS.filter((p) => (p.optional ? showHailMary : true)),
    [showHailMary]
  );

  const [selectedId, setSelectedId] = useState(visiblePrayers[0]?.id || 'lords-prayer');

  const activePrayer = useMemo(() => {
    return visiblePrayers.find((p) => p.id === selectedId) || visiblePrayers[0];
  }, [visiblePrayers, selectedId]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-white md:bg-[#2c1418]/18 md:p-6 md:backdrop-blur-md">
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-white md:h-[min(82vh,760px)] md:max-w-[920px] md:flex-row md:rounded-[32px] md:border md:border-[#2c1418]/10 md:shadow-[0_24px_80px_rgba(44,20,24,0.14)]">
        {/* Desktop side portrait pane */}
        <div className="relative hidden w-[38%] shrink-0 overflow-hidden border-r border-[#2c1418]/8 bg-white md:flex md:items-end md:justify-center">
          <div className="halo-glow opacity-55" style={{ top: '44%', ...glowStyle }} />
          <img
            src={portraitSrc}
            alt="Jesus Christ"
            className={`relative z-10 max-w-full select-none ${
              isCustomImage
                ? 'h-[82%] rounded-2xl object-contain self-center'
                : 'h-full object-contain object-bottom mix-blend-multiply'
            }`}
            draggable={false}
          />
          <div className="portrait-vignette pointer-events-none absolute inset-0 z-20" />
        </div>

        {/* Mobile subtle watermark background */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden md:hidden">
          <div className="halo-glow opacity-35" style={{ top: '34%', ...glowStyle }} />
          <img
            src={portraitSrc}
            alt="Jesus Christ"
            className="mx-auto h-full w-auto object-contain object-top opacity-[0.14] select-none"
            draggable={false}
          />
        </div>

        {/* Prayer content column */}
        <div className="relative z-10 flex min-w-0 flex-1 flex-col bg-white/80">
          {/* Header */}
          <header
            className="flex items-center justify-between px-4 pb-3 md:pt-5"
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

            <div className="flex min-w-0 items-center gap-2 text-[#2c1418]">
              <Cross className="h-4 w-4 shrink-0 text-[#c82b1d]" />
              <span className="truncate font-sacred text-lg tracking-wide">{appTitle}</span>
            </div>

            <button
              type="button"
              onClick={onToggleHailMary}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-medium tracking-wide transition ${
                showHailMary
                  ? 'border-[#c82b1d]/30 bg-[#c82b1d]/10 text-[#9e2116]'
                  : 'border-[#2c1418]/12 bg-white text-[#6b5350]'
              }`}
              aria-pressed={showHailMary}
            >
              Hail Mary
            </button>
          </header>

          {/* Prayer tabs */}
          <div className="px-4 pb-2">
            <div className="quiet-scroll flex gap-2 overflow-x-auto pb-2">
              {visiblePrayers.map((prayer) => {
                const isActive = prayer.id === activePrayer?.id;
                return (
                  <button
                    key={prayer.id}
                    type="button"
                    onClick={() => setSelectedId(prayer.id)}
                    className={`shrink-0 rounded-full border px-4 py-2 text-xs font-medium tracking-wide transition ${
                      isActive
                        ? 'border-[#c82b1d]/35 bg-[#c82b1d]/10 text-[#9e2116]'
                        : 'border-[#2c1418]/10 bg-[#faf7f2] text-[#5e4644] active:bg-[#f2ebe3]'
                    }`}
                  >
                    {prayer.title}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prayer reading body */}
          <main
            className="quiet-scroll flex-1 overflow-y-auto px-6 pt-3 md:pb-8"
            style={{ paddingBottom: 'calc(var(--safe-bottom) + 2rem)' }}
          >
            {activePrayer && (
              <div className="mx-auto max-w-md rounded-3xl border border-[#2c1418]/8 bg-[#fcfaf7] px-6 py-7 shadow-[0_6px_28px_rgba(44,20,24,0.05)]">
                <h2 className="font-sacred text-center text-2xl font-normal tracking-wide text-[#2c1418]">
                  {activePrayer.title}
                </h2>
                <p className="mt-1 text-center text-xs tracking-widest uppercase text-[#8a7370]">
                  {activePrayer.subtitle}
                </p>

                <div className="mx-auto my-5 h-px w-16 bg-gradient-to-r from-transparent via-[#c7923e]/50 to-transparent" />

                <div className="font-sacred space-y-2 text-center text-[19px] leading-relaxed text-[#3a2024]">
                  {activePrayer.lines.map((line, idx) =>
                    line === '' ? (
                      <div key={idx} className="h-2.5" />
                    ) : (
                      <p
                        key={idx}
                        className={
                          line === 'Amen.' || line.endsWith('Amen.')
                            ? 'pt-1 italic text-[#9e2116]'
                            : ''
                        }
                      >
                        {line}
                      </p>
                    )
                  )}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
