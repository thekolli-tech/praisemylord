// Client for the Free Use Bible API (https://bible.helloao.org).
// Provides 1,500+ public-domain and open-license Bible translations across hundreds
// of languages with NO API key and local caching for offline re-reading.
//
// NOTE: Copyrighted commercial translations (NIV, ESV, NKJV, NLT, NASB, CSB, etc.)
// require publisher licensing (e.g., API.Bible, Crossway, Biblica) and are NOT
// redistributed here without permission.

const API_BASE = 'https://bible.helloao.org/api';
const CATALOG_CACHE_KEY = 'pml_world_bible_catalog_v1';
const CHAPTER_CACHE_PREFIX = 'pml_wb_ch_';

export const FEATURED_ENGLISH_VERSIONS = [
  { id: 'BSB', shortName: 'BSB', name: 'Berean Standard Bible' },
  { id: 'ENGWEBP', shortName: 'WEB', name: 'World English Bible' },
  { id: 'eng_asv', shortName: 'ASV', name: 'American Standard Version (1901)' },
  { id: 'eng_bbe', shortName: 'BBE', name: 'Bible in Basic English' },
  { id: 'eng_dby', shortName: 'DBY', name: 'Darby Translation' },
  { id: 'eng_dra', shortName: 'DRA', name: 'Douay-Rheims Bible' },
  { id: 'eng_cpb', shortName: 'KJV', name: 'King James Version (Cambridge)' },
  { id: 'eng_fbv', shortName: 'FBV', name: 'Free Bible Version' },
];

export const LICENSED_ONLY_VERSIONS = [
  { code: 'NIV', name: 'New International Version', publisher: 'Biblica / Zondervan' },
  { code: 'ESV', name: 'English Standard Version', publisher: 'Crossway' },
  { code: 'NKJV', name: 'New King James Version', publisher: 'Thomas Nelson' },
  { code: 'NLT', name: 'New Living Translation', publisher: 'Tyndale House' },
  { code: 'NASB', name: 'New American Standard Bible', publisher: 'Lockman Foundation' },
  { code: 'CSB', name: 'Christian Standard Bible', publisher: 'Holman' },
];

export async function fetchAvailableTranslations() {
  try {
    const cached = localStorage.getItem(CATALOG_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed?.items) && parsed.items.length > 100) {
        return parsed.items;
      }
    }
  } catch {
    // Ignore cache read error
  }

  const res = await fetch(`${API_BASE}/available_translations.json`);
  if (!res.ok) {
    throw new Error(`Unable to load Bible catalog (HTTP ${res.status}).`);
  }
  const data = await res.json();
  const items = Array.isArray(data?.translations) ? data.translations : [];

  try {
    localStorage.setItem(
      CATALOG_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), items })
    );
  } catch {
    // Ignore storage quota errors
  }

  return items;
}

export async function fetchTranslationBooks(translationId) {
  const res = await fetch(`${API_BASE}/${encodeURIComponent(translationId)}/books.json`);
  if (!res.ok) {
    throw new Error(`Unable to load books for ${translationId}.`);
  }
  const data = await res.json();
  return Array.isArray(data?.books) ? data.books : [];
}

function flattenContentItem(item) {
  if (typeof item === 'string') return item;
  if (item && typeof item === 'object') {
    if (typeof item.text === 'string') return item.text;
    if (Array.isArray(item.content)) return item.content.map(flattenContentItem).join('');
  }
  return '';
}

export async function fetchTranslationChapter(translationId, bookId, chapterNum) {
  const cacheKey = `${CHAPTER_CACHE_PREFIX}${translationId}_${bookId}_${chapterNum}`;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch {
    // Ignore cache miss
  }

  const res = await fetch(
    `${API_BASE}/${encodeURIComponent(translationId)}/${encodeURIComponent(
      bookId
    )}/${Number(chapterNum)}.json`
  );
  if (!res.ok) {
    throw new Error(`Unable to load ${bookId} ${chapterNum} (HTTP ${res.status}).`);
  }
  const data = await res.json();
  const rawContent = Array.isArray(data?.chapter?.content) ? data.chapter.content : [];

  const blocks = [];
  for (const item of rawContent) {
    if (item?.type === 'heading' && Array.isArray(item.content)) {
      blocks.push({ type: 'heading', text: item.content.map(flattenContentItem).join(' ').trim() });
    } else if (item?.type === 'verse' && Array.isArray(item.content)) {
      const text = item.content
        .map(flattenContentItem)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (text) {
        blocks.push({ type: 'verse', number: item.number, text });
      }
    }
  }

  const result = {
    translationId,
    translationName: data?.translation?.name || translationId,
    shortName: data?.translation?.shortName || translationId,
    bookName: data?.book?.commonName || data?.book?.name || bookId,
    bookId,
    chapter: Number(chapterNum),
    numberOfChapters: data?.book?.numberOfChapters || 1,
    blocks,
    licenseUrl: data?.translation?.licenseUrl || '',
  };

  try {
    localStorage.setItem(cacheKey, JSON.stringify(result));
  } catch {
    // Ignore storage quota
  }

  return result;
}
