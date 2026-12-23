// Efficient per-language offline Bible store using IndexedDB.
// Ensures only the active translation is loaded into memory and
// enforces Premium entitlement checks before returning locked translations.

import { getLanguageConfig } from '../data/bibleLanguages';

const DB_NAME = 'pml_bibles_v1';
const STORE_NAME = 'translations';

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getCachedBible(code) {
  try {
    const db = await openDb();
    const result = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(code);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return Array.isArray(result) && result.length >= 60 ? result : null;
  } catch {
    return null;
  }
}

export async function setCachedBible(code, books) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(books, code);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore quota/private-mode errors gracefully
  }
}

export async function getDownloadedLanguageCodes() {
  try {
    const db = await openDb();
    const keys = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAllKeys();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return new Set(keys.map(String));
  } catch {
    return new Set();
  }
}

/**
 * Loads a Bible translation for the given language code.
 * - English ('en') is always free and available.
 * - Premium languages ('te', 'kn', 'ta', 'ml', 'hi') strictly require active entitlement.
 */
export async function loadBibleTranslation(code, { hasPremiumAccess = false } = {}) {
  const cfg = getLanguageConfig(code);

  if (cfg.isPremium && !hasPremiumAccess) {
    throw new Error('PREMIUM_REQUIRED');
  }

  // 1. Try IndexedDB offline cache first
  const cached = await getCachedBible(cfg.code);
  if (cached) {
    return { books: cached, source: 'offline-cache' };
  }

  // 2. Fetch local/bundled JSON asset and persist into IndexedDB for offline use
  const res = await fetch(cfg.dataUrl);
  if (!res.ok) {
    throw new Error(`Unable to load ${cfg.englishName} Bible (HTTP ${res.status}).`);
  }
  const data = await res.json();
  if (!Array.isArray(data) || data.length < 60) {
    throw new Error(`Incomplete ${cfg.englishName} Bible dataset.`);
  }

  await setCachedBible(cfg.code, data);
  return { books: data, source: 'full' };
}
