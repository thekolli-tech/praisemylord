import React, { useEffect } from 'react';
import { Music, X } from 'lucide-react';

export default function ComingSoonModal({ onClose }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2c1418]/28 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="songs-coming-soon-title"
    >
      <div
        className="relative w-full max-w-sm rounded-[28px] border border-[#2c1418]/10 bg-white/95 p-6 text-center shadow-[0_20px_60px_rgba(44,20,24,0.16)] backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#2c1418]/5 text-[#6b5350] active:bg-[#2c1418]/10"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#b8842d]/14 text-[#b8842d]">
          <Music className="h-6 w-6" />
        </div>

        <h2
          id="songs-coming-soon-title"
          className="font-sacred text-2xl leading-snug text-[#2c1418]"
        >
          Songs — Coming Soon
        </h2>

        <p className="mt-2.5 text-sm leading-relaxed text-[#6b5350]">
          A peaceful collection of worship songs and hymns is being prepared for you.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-2xl bg-[#c82b1d] py-3.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(200,43,29,0.22)] transition active:scale-[0.98]"
        >
          Got It
        </button>
      </div>
    </div>
  );
}
