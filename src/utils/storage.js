const KEYS = {
  bookmarks: 'pml_bookmarks_v1',
  lastRead: 'pml_last_read_v1',
  fontSize: 'pml_font_size_v1',
  redLetter: 'pml_red_letter_v1',
  showHailMary: 'pml_show_hail_mary_v1',
  cachedProfile: 'pml_cached_profile_v1',
  bibleLanguage: 'pml_bible_lang_v1',
};

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function loadBookmarks() {
  const data = safeRead(KEYS.bookmarks, []);
  return Array.isArray(data) ? data : [];
}

export function saveBookmarks(bookmarks) {
  safeWrite(KEYS.bookmarks, bookmarks);
}

export function loadLastRead() {
  return safeRead(KEYS.lastRead, { book: 'John', chapter: 1, verse: null });
}

export function saveLastRead(lastRead) {
  safeWrite(KEYS.lastRead, lastRead);
}

export function loadFontSize() {
  const size = safeRead(KEYS.fontSize, 18);
  return typeof size === 'number' && size >= 14 && size <= 28 ? size : 18;
}

export function saveFontSize(size) {
  safeWrite(KEYS.fontSize, size);
}

export function loadRedLetter() {
  return safeRead(KEYS.redLetter, true) !== false;
}

export function saveRedLetter(enabled) {
  safeWrite(KEYS.redLetter, Boolean(enabled));
}

export function loadShowHailMary() {
  return safeRead(KEYS.showHailMary, true) !== false;
}

export function saveShowHailMary(enabled) {
  safeWrite(KEYS.showHailMary, Boolean(enabled));
}

export function loadCachedProfile() {
  return safeRead(KEYS.cachedProfile, null);
}

export function saveCachedProfile(profile) {
  if (!profile) {
    try {
      localStorage.removeItem(KEYS.cachedProfile);
    } catch {
      // Ignore
    }
    return;
  }
  safeWrite(KEYS.cachedProfile, profile);
}

export function loadBibleLanguage() {
  const code = safeRead(KEYS.bibleLanguage, 'en');
  return typeof code === 'string' ? code : 'en';
}

export function saveBibleLanguage(code) {
  safeWrite(KEYS.bibleLanguage, code || 'en');
}
