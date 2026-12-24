import { Capacitor, registerPlugin } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';

// Keep in sync with package.json, public/version.json, and android/app/build.gradle
export const APP_VERSION = '1.0.5';
export const APP_VERSION_CODE = 6;

const REMOTE_VERSION_URL =
  import.meta.env.VITE_UPDATE_MANIFEST_URL ||
  'https://pub-18074a8bd70f4fa4b7f6296056c25492.r2.dev/version.json';
const GITHUB_LATEST_RELEASE_URL =
  'https://api.github.com/repos/thekolli-tech/praisemylord/releases/latest';

const AppUpdater = registerPlugin('AppUpdater');

function isNativeAndroid() {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

async function getInstalledVersionCode() {
  if (isNativeAndroid()) {
    try {
      const info = await CapApp.getInfo();
      const code = Number(info?.build);
      if (Number.isFinite(code) && code > 0) {
        return code;
      }
    } catch {
      // Fall back to compiled constant
    }
  }
  return APP_VERSION_CODE;
}

/**
 * Checks GitHub (public/version.json, falling back to latest GitHub Release)
 * for a newer Android APK release. Silently returns null if offline or up to date.
 */
export async function checkForAppUpdate() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  const installedCode = await getInstalledVersionCode();

  // 1. Primary source: public/version.json on main
  try {
    const res = await fetch(`${REMOTE_VERSION_URL}?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const remote = await res.json();
      const remoteCode = Number(remote?.versionCode);
      if (
        Number.isFinite(remoteCode) &&
        remoteCode > installedCode &&
        typeof remote?.apkUrl === 'string' &&
        remote.apkUrl.startsWith('https://')
      ) {
        return {
          version: String(remote.version || ''),
          versionCode: remoteCode,
          apkUrl: remote.apkUrl.includes('?')
            ? `${remote.apkUrl}&v=${remoteCode}`
            : `${remote.apkUrl}?v=${remoteCode}`,
          sha256: typeof remote.sha256 === 'string' ? remote.sha256.trim() : '',
          notes: typeof remote.notes === 'string' ? remote.notes.trim() : '',
        };
      }
      if (Number.isFinite(remoteCode) && remoteCode <= installedCode) {
        return null;
      }
    }
  } catch {
    // Fall through to GitHub Releases API check
  }

  // 2. Fallback source: GitHub Releases latest API
  try {
    const res = await fetch(GITHUB_LATEST_RELEASE_URL, {
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return null;

    const release = await res.json();
    const asset = Array.isArray(release?.assets)
      ? release.assets.find((a) => a?.name === 'praise-my-lord.apk')
      : null;

    if (!asset?.browser_download_url?.startsWith('https://')) {
      return null;
    }

    const tag = String(release?.tag_name || '').replace(/^v/i, '');
    if (!tag || tag === APP_VERSION) {
      return null;
    }

    return {
      version: tag,
      versionCode: installedCode + 1,
      apkUrl: asset.browser_download_url,
      notes: typeof release?.body === 'string' ? release.body.trim().slice(0, 280) : '',
    };
  } catch {
    return null;
  }
}

/**
 * On Android native APK: downloads securely over HTTPS with progress events,
 * verifies package ID + versionCode, checks unknown-source install permission,
 * and launches Android's standard Package Installer without touching user data.
 *
 * On web/PWA: opens the HTTPS APK URL in the system browser/downloader.
 */
export async function downloadAndInstallUpdate(apkUrl, onProgress, expectedSha256 = '') {
  if (!apkUrl || !apkUrl.startsWith('https://')) {
    throw new Error('Invalid update link. HTTPS is required.');
  }

  if (!isNativeAndroid()) {
    window.open(apkUrl, '_blank', 'noopener,noreferrer');
    return { status: 'opened_browser' };
  }

  const listener = await AppUpdater.addListener('downloadProgress', (event) => {
    if (onProgress) onProgress(event);
  });

  const cacheBustedUrl = apkUrl.includes('?')
    ? `${apkUrl}&t=${Date.now()}`
    : `${apkUrl}?t=${Date.now()}`;

  try {
    return await AppUpdater.downloadAndInstall({ apkUrl: cacheBustedUrl, expectedSha256 });
  } finally {
    await listener.remove().catch(() => {});
  }
}
