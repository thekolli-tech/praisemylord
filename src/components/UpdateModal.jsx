import React, { useState } from 'react';
import { AlertCircle, Download, Loader2, ShieldCheck, X } from 'lucide-react';
import { downloadAndInstallUpdate } from '../lib/appUpdate';

export default function UpdateModal({ updateInfo, onLater }) {
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [indeterminate, setIndeterminate] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  if (!updateInfo) return null;

  const handleUpdateNow = async () => {
    setErrorMessage('');
    setStatusMessage('Downloading update...');
    setDownloading(true);
    setProgress(0);
    setIndeterminate(false);

    try {
      const result = await downloadAndInstallUpdate(
        updateInfo.apkUrl,
        (evt) => {
          if (typeof evt?.progress === 'number' && evt.progress >= 0) {
            setIndeterminate(false);
            setProgress(evt.progress);
            setStatusMessage(
              evt.progress >= 100
                ? 'Verifying APK...'
                : `Downloading update... ${evt.progress}%`
            );
          } else {
            setIndeterminate(true);
            setStatusMessage('Downloading update...');
          }
        },
        updateInfo.sha256 || ''
      );

      if (result?.status === 'permission_required') {
        setStatusMessage(
          'Allow "Install unknown apps" in Settings, then tap Update Now again.'
        );
      } else if (result?.status === 'installer_launched') {
        setStatusMessage('Installer opened. Confirm to complete the update.');
      } else {
        onLater();
      }
    } catch (err) {
      setStatusMessage('');
      setErrorMessage(
        err?.message || 'Could not download the update. Please check your connection and try again.'
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#2c1418]/28 p-4 backdrop-blur-sm sm:items-center">
      <div className="relative w-full max-w-sm rounded-[28px] border border-[#2c1418]/10 bg-white/95 p-6 shadow-[0_20px_60px_rgba(44,20,24,0.16)] backdrop-blur-xl">
        <button
          type="button"
          onClick={onLater}
          disabled={downloading}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#2c1418]/5 text-[#6b5350] active:bg-[#2c1418]/10 disabled:opacity-40"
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

        {/* Download Progress */}
        {downloading && (
          <div className="mt-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#2c1418]/10">
              <div
                className={`h-full rounded-full bg-[#c82b1d] transition-all duration-200 ${
                  indeterminate ? 'w-1/2 animate-pulse' : ''
                }`}
                style={indeterminate ? undefined : { width: `${progress}%` }}
              />
            </div>
            <p className="mt-1.5 text-center text-[11px] font-medium text-[#6b5350]">
              {statusMessage}
            </p>
          </div>
        )}

        {!downloading && statusMessage && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#c7923e]/30 bg-[#fcf6eb] px-3.5 py-2.5 text-xs text-[#5e3d14]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#b8842d]" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={handleUpdateNow}
            disabled={downloading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#c82b1d] py-3.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(200,43,29,0.22)] transition active:scale-[0.98] disabled:opacity-70"
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>{downloading ? 'Downloading...' : 'Update Now'}</span>
          </button>

          <button
            type="button"
            onClick={onLater}
            disabled={downloading}
            className="glass-btn flex w-full items-center justify-center rounded-2xl py-3 text-xs font-medium text-[#2c1418] disabled:opacity-50"
          >
            Later
          </button>
        </div>

        <p className="mt-3 text-center text-[10px] text-[#8a7370]">
          Updates safely over HTTPS · Your bookmarks and data stay intact
        </p>
      </div>
    </div>
  );
}
