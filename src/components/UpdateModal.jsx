import React from 'react';
import { Download, X } from 'lucide-react';

export default function UpdateModal({ updateInfo, onLater }) {
  if (!updateInfo) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#2c1418]/28 p-4 backdrop-blur-sm sm:items-center">
      <div className="relative w-full max-w-sm rounded-[28px] border border-[#2c1418]/10 bg-white/95 p-6 shadow-[0_20px_60px_rgba(44,20,24,0.16)] backdrop-blur-xl">
        <button
          type="button"
          onClick={onLater}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#2c1418]/5 text-[#6b5350] active:bg-[#2c1418]/10"
          aria-label="Later"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#b8842d]/14 text-[#b8842d]">
          <Download className="h-5 w-5" />
        </div>

        <h2 className="font-sacred text-2xl leading-snug text-[#2c1418]">
          Update Available
        </h2>
        <p className="mt-1 text-sm font-medium text-[#b8842d]">
          Version {updateInfo.version} is ready
        </p>

        {updateInfo.notes && (
          <p className="mt-4 rounded-2xl border border-[#2c1418]/8 bg-[#fcfaf7] px-4 py-3 text-xs leading-relaxed text-[#4a3230]">
            {updateInfo.notes}
          </p>
        )}

        <div className="mt-5 space-y-2.5">
          <a
            href={updateInfo.apkUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onLater}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#c82b1d] py-3.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(200,43,29,0.22)] transition active:scale-[0.98]"
          >
            <Download className="h-4 w-4" />
            Download Update
          </a>

          <button
            type="button"
            onClick={onLater}
            className="glass-btn flex w-full items-center justify-center rounded-2xl py-3 text-xs font-medium text-[#2c1418]"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
}
