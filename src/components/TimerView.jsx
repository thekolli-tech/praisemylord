import React from 'react';
import { Bell, ChevronLeft, Pause, Play, RotateCcw } from 'lucide-react';

const PRESETS = [5, 10, 15];

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function TimerView({
  onClose,
  selectedMinutes,
  remainingSeconds,
  isRunning,
  isFinished,
  onSelectMinutes,
  onToggleRun,
  onReset,
  onRingBell,
}) {
  const totalSeconds = selectedMinutes * 60;
  const progress = totalSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds)) : 0;
  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-white md:bg-[#2c1418]/18 md:p-6 md:backdrop-blur-md">
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-white md:h-[min(80vh,700px)] md:max-w-[520px] md:rounded-[32px] md:border md:border-[#2c1418]/10 md:shadow-[0_24px_80px_rgba(44,20,24,0.14)]">
        {/* Subtle halo behind timer */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="halo-glow opacity-40" style={{ top: '48%' }} />
        </div>

        {/* Header */}
        <header
          className="relative z-10 flex items-center justify-between px-4 pb-3 md:pt-5"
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

          <h2 className="font-sacred text-lg tracking-wide text-[#2c1418]">Prayer Timer</h2>
          <div className="w-10" />
        </header>

        <main
          className="relative z-10 flex flex-1 flex-col items-center justify-center px-6"
          style={{ paddingBottom: 'calc(var(--safe-bottom) + 2rem)' }}
        >
          {/* Duration selector */}
          <div className="mb-10 flex gap-3">
            {PRESETS.map((min) => {
              const active = selectedMinutes === min;
              return (
                <button
                  key={min}
                  type="button"
                  onClick={() => onSelectMinutes(min)}
                  className={`rounded-full border px-5 py-2 text-sm font-medium transition ${
                    active
                      ? 'border-[#c82b1d]/35 bg-[#c82b1d]/10 text-[#9e2116]'
                      : 'border-[#2c1418]/10 bg-[#faf7f2] text-[#5e4644] active:bg-[#f2ebe3]'
                  }`}
                >
                  {min} min
                </button>
              );
            })}
          </div>

          {/* Circular Countdown Ring */}
          <div className="relative flex h-56 w-56 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 220 220">
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="rgba(44,20,24,0.08)"
                strokeWidth="4.5"
              />
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="#c82b1d"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{ transition: isRunning ? 'stroke-dashoffset 1s linear' : 'stroke-dashoffset 250ms ease' }}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-sacred text-5xl tracking-wider text-[#2c1418] tabular-nums">
                {formatTime(remainingSeconds)}
              </span>
              <span className="mt-2 text-xs tracking-widest uppercase text-[#8a7370]">
                {isFinished ? 'Amen' : isRunning ? 'Be Still' : 'Ready'}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="mt-10 flex items-center gap-4">
            <button
              type="button"
              onClick={onReset}
              className="glass-btn flex h-14 w-14 items-center justify-center rounded-full text-[#5e4644]"
              aria-label="Reset timer"
            >
              <RotateCcw className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={onToggleRun}
              className="flex h-16 w-16 items-center justify-center rounded-full border border-[#c82b1d]/30 bg-[#c82b1d] text-white shadow-[0_8px_24px_rgba(200,43,29,0.28)] transition active:scale-95"
              aria-label={isRunning ? 'Pause timer' : 'Start timer'}
            >
              {isRunning ? <Pause className="h-7 w-7" /> : <Play className="ml-0.5 h-7 w-7" />}
            </button>

            <button
              type="button"
              onClick={onRingBell}
              className="glass-btn flex h-14 w-14 items-center justify-center rounded-full text-[#5e4644]"
              aria-label="Test bell"
            >
              <Bell className="h-5 w-5" />
            </button>
          </div>

          <p className="mt-8 max-w-xs text-center text-xs leading-relaxed text-[#8a7370]">
            “Be still, and know that I am God.” — Psalm 46:10
          </p>
        </main>
      </div>
    </div>
  );
}
