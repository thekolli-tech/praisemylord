import React, { useState } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import { DEFAULT_TITLE, GLOW_PRESETS } from '../lib/supabase';

export default function EditNameModal({
  onClose,
  currentTitle,
  currentGlow,
  onSave,
}) {
  const [title, setTitle] = useState(currentTitle || DEFAULT_TITLE);
  const [glow, setGlow] = useState(currentGlow || GLOW_PRESETS[0].hex);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        custom_title: title.trim() || DEFAULT_TITLE,
        glow_color: glow,
      });
      onClose();
    } finally {
      setSaving(false);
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

        <h2 className="font-sacred text-2xl text-[#2c1418]">Edit Name</h2>
        <p className="mt-1 text-xs text-[#7a6360]">
          Customize your screen title and subtle halo glow.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#8a7370]">
              Title
            </label>
            <input
              type="text"
              maxLength={40}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Praise My Lord"
              className="w-full rounded-2xl border border-[#2c1418]/12 bg-[#faf7f2] px-4 py-3 text-sm text-[#2c1418] placeholder-[#8a7370] outline-none focus:border-[#c82b1d]/40"
            />
          </div>

          <div>
            <label className="mb-2 block text-[11px] font-medium uppercase tracking-widest text-[#8a7370]">
              Halo Glow
            </label>
            <div className="flex items-center justify-between gap-2">
              {GLOW_PRESETS.map((preset) => {
                const active = glow.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setGlow(preset.hex)}
                    title={preset.name}
                    aria-label={preset.name}
                    className={`h-9 w-9 rounded-full border-2 transition ${
                      active ? 'scale-110 border-[#2c1418]' : 'border-[#2c1418]/15 opacity-85'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#c82b1d] py-3 text-sm font-medium text-white shadow-[0_6px_20px_rgba(200,43,29,0.22)] transition active:scale-[0.98] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Save
          </button>
        </form>
      </div>
    </div>
  );
}
