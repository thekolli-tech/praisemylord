// Keep in sync with package.json and android/app/build.gradle
export const APP_VERSION = '1.0.0';
export const APP_VERSION_CODE = 1;

const REMOTE_VERSION_URL =
  'https://raw.githubusercontent.com/thekolli-tech/praisemylord/main/public/version.json';

/**
 * Checks GitHub for a newer Android APK release.
 * Silently returns null if offline, on error, or already up to date.
 */
export async function checkForAppUpdate() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  try {
    const res = await fetch(`${REMOTE_VERSION_URL}?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;

    const remote = await res.json();
    const remoteCode = Number(remote?.versionCode);
    if (!Number.isFinite(remoteCode) || remoteCode <= APP_VERSION_CODE) {
      return null;
    }

    if (!remote?.apkUrl || typeof remote.apkUrl !== 'string') {
      return null;
    }

    return {
      version: String(remote.version || ''),
      versionCode: remoteCode,
      apkUrl: remote.apkUrl,
      notes: typeof remote.notes === 'string' ? remote.notes.trim() : '',
    };
  } catch {
    return null;
  }
}
