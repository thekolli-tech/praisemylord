import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Globe,
  Headphones,
  Lock,
  Search,
  Share2,
  X,
} from 'lucide-react';
import { isRedLetterVerse } from '../data/redLetter';
import {
  BIBLE_LANGUAGES,
  BIBLE_UI,
  CANONICAL_BOOK_IDS,
  getBookCanonicalId,
  getLanguageConfig,
} from '../data/bibleLanguages';
import { getDownloadedLanguageCodes } from '../lib/bibleStore';
import WorldBibleModal from './WorldBibleModal';

function getChaptersMap(book) {
  if (!book) return {};
  if (Array.isArray(book.chapters)) {
    const map = {};
    book.chapters.forEach((verses, idx) => {
      map[String(idx + 1)] = verses;
    });
    return map;
  }
  return book.chapters || {};
}

// Map canonical ID to English name for Red-Letter verse lookup across all 6 languages
const BOOK_ID_TO_EN_NAME = {
  MAT: 'Matthew',
  MRK: 'Mark',
  LUK: 'Luke',
  JHN: 'John',
  ACT: 'Acts',
  REV: 'Revelation',
};

export default function BibleView({
  onClose,
  books,
  bibleSource,
  loadingBible,
  bibleError,
  languageCode = 'en',
  onSelectLanguage,
  hasPremiumAccess = false,
  onOpenPaywall,
  onOpenAudio,
  currentBook,
  currentBookId,
  currentChapter,
  highlightVerse,
  onNavigate,
  bookmarks,
  onToggleBookmark,
  fontSize,
  onChangeFontSize,
  redLetter,
  onToggleRedLetter,
}) {
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [selectorBookId, setSelectorBookId] = useState(currentBookId || 'JHN');
  const [langOpen, setLangOpen] = useState(false);
  const [worldOpen, setWorldOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedVerse, setSelectedVerse] = useState(null); // { book, bookId, chapter, verse, text }
  const [copiedVerse, setCopiedVerse] = useState(false);
  const [downloadedCodes, setDownloadedCodes] = useState(() => new Set(['en']));

  const verseRefs = useRef({});
  const scrollRef = useRef(null);

  const langCfg = useMemo(() => getLanguageConfig(languageCode), [languageCode]);
  const ui = BIBLE_UI[langCfg.code] || BIBLE_UI.en;

  useEffect(() => {
    if (!langOpen) return;
    getDownloadedLanguageCodes().then((set) => {
      set.add('en');
      setDownloadedCodes(set);
    });
  }, [langOpen]);

  // Resolve active book using stable canonical bookId first, then English/native name
  const activeBookObj = useMemo(() => {
    if (currentBookId) {
      const byId = books.find((b) => getBookCanonicalId(b) === currentBookId);
      if (byId) return byId;
    }
    return books.find((b) => b.name === currentBook) || books[0];
  }, [books, currentBookId, currentBook]);

  const activeBookCanonicalId = useMemo(
    () => getBookCanonicalId(activeBookObj),
    [activeBookObj]
  );

  const chaptersMap = useMemo(() => getChaptersMap(activeBookObj), [activeBookObj]);
  const chapterNumbers = useMemo(
    () => Object.keys(chaptersMap).map(Number).sort((a, b) => a - b),
    [chaptersMap]
  );

  const activeChapterNum = chaptersMap[String(currentChapter)]
    ? currentChapter
    : chapterNumbers[0] || 1;

  const verses = chaptersMap[String(activeChapterNum)] || [];

  const bookmarkSet = useMemo(() => {
    const set = new Set();
    bookmarks.forEach((bm) => {
      if (bm.bookId) {
        set.add(`${bm.bookId}|${bm.chapter}|${bm.verse}`);
      }
      set.add(`${bm.book}|${bm.chapter}|${bm.verse}`);
    });
    return set;
  }, [bookmarks]);

  useEffect(() => {
    if (highlightVerse && verseRefs.current[highlightVerse]) {
      verseRefs.current[highlightVerse].scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    } else if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
    setSelectedVerse(null);
  }, [activeBookCanonicalId, activeChapterNum, highlightVerse, languageCode]);

  const handleStepChapter = (delta) => {
    const bIdx = books.findIndex(
      (b) => getBookCanonicalId(b) === activeBookCanonicalId || b.name === activeBookObj?.name
    );
    if (bIdx === -1) return;
    const cIdx = chapterNumbers.indexOf(activeChapterNum);
    const nextCIdx = cIdx + delta;

    if (nextCIdx >= 0 && nextCIdx < chapterNumbers.length) {
      onNavigate(activeBookObj.name, chapterNumbers[nextCIdx], null, activeBookCanonicalId);
      return;
    }

    const nextBIdx = bIdx + delta;
    if (nextBIdx >= 0 && nextBIdx < books.length) {
      const nextBook = books[nextBIdx];
      const nextMap = getChaptersMap(nextBook);
      const nextNums = Object.keys(nextMap).map(Number).sort((a, b) => a - b);
      const targetChapter = delta > 0 ? nextNums[0] : nextNums[nextNums.length - 1];
      onNavigate(nextBook.name, targetChapter, null, getBookCanonicalId(nextBook));
    }
  };

  // Language-aware local keyword search across all 66 books
  const searchResults = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!searchOpen || trimmed.length < 2) return [];
    const results = [];
    for (let bi = 0; bi < books.length; bi++) {
      const book = books[bi];
      const bid = getBookCanonicalId(book);
      const cmap = getChaptersMap(book);
      const chKeys = Object.keys(cmap);
      for (let ci = 0; ci < chKeys.length; ci++) {
        const chNum = Number(chKeys[ci]);
        const chVerses = cmap[chKeys[ci]];
        for (let vi = 0; vi < chVerses.length; vi++) {
          const text = chVerses[vi];
          if (text && text.toLowerCase().includes(trimmed)) {
            results.push({
              book: book.name,
              bookId: bid,
              chapter: chNum,
              verse: vi + 1,
              text,
            });
            if (results.length >= 80) return results;
          }
        }
      }
    }
    return results;
  }, [books, query, searchOpen]);

  const selectorBookObj = useMemo(
    () =>
      books.find((b) => getBookCanonicalId(b) === selectorBookId) || activeBookObj,
    [books, selectorBookId, activeBookObj]
  );

  const selectorChapters = useMemo(() => {
    const map = getChaptersMap(selectorBookObj);
    return Object.keys(map).map(Number).sort((a, b) => a - b);
  }, [selectorBookObj]);

  const handleCopyVerse = async () => {
    if (!selectedVerse) return;
    const formatted = `${selectedVerse.book} ${selectedVerse.chapter}:${selectedVerse.verse}\n"${selectedVerse.text}"`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedVerse(true);
      window.setTimeout(() => setCopiedVerse(false), 1500);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  const handleShareVerse = async () => {
    if (!selectedVerse) return;
    const formatted = `${selectedVerse.book} ${selectedVerse.chapter}:${selectedVerse.verse}\n"${selectedVerse.text}"\n— Praise My Lord`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${selectedVerse.book} ${selectedVerse.chapter}:${selectedVerse.verse}`,
          text: formatted,
        });
        return;
      } catch {
        // User cancelled or share unavailable — fall through to copy
      }
    }
    handleCopyVerse();
  };

  const handleLanguagePick = (targetLang) => {
    if (targetLang.isPremium && !hasPremiumAccess) {
      setLangOpen(false);
      if (onOpenPaywall) onOpenPaywall();
      return;
    }
    setLangOpen(false);
    setQuery('');
    setSearchOpen(false);
    if (onSelectLanguage) onSelectLanguage(targetLang.code);
  };

  const redLetterBookName = BOOK_ID_TO_EN_NAME[activeBookCanonicalId] || activeBookObj?.name;

  const isSelectedBookmarked = selectedVerse
    ? bookmarkSet.has(`${selectedVerse.bookId}|${selectedVerse.chapter}|${selectedVerse.verse}`) ||
      bookmarkSet.has(`${selectedVerse.book}|${selectedVerse.chapter}|${selectedVerse.verse}`)
    : false;

  // Split OT / NT for cleaner book browsing
  const otBooks = useMemo(
    () => books.filter((b) => CANONICAL_BOOK_IDS.indexOf(getBookCanonicalId(b)) < 39),
    [books]
  );
  const ntBooks = useMemo(
    () => books.filter((b) => CANONICAL_BOOK_IDS.indexOf(getBookCanonicalId(b)) >= 39),
    [books]
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-white md:bg-[#2c1418]/18 md:p-6 md:backdrop-blur-md">
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-white md:h-[min(86vh,820px)] md:max-w-[920px] md:rounded-[32px] md:border md:border-[#2c1418]/10 md:shadow-[0_24px_80px_rgba(44,20,24,0.14)]">
        {/* Top bar */}
        <header
          className="border-b border-[#2c1418]/8 bg-white/95 px-3 pb-2.5 backdrop-blur-md md:pt-4"
          style={{ paddingTop: 'calc(var(--safe-top) + 0.65rem)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClose}
              className="glass-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#2c1418]"
              aria-label={ui.back}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectorBookId(activeBookCanonicalId || 'JHN');
                setSelectorOpen(true);
              }}
              className="flex min-w-0 items-center gap-1.5 rounded-full border border-[#2c1418]/12 bg-[#faf7f2] px-4 py-2 text-sm font-medium text-[#2c1418] active:bg-[#f2ebe3]"
              style={{ fontFamily: langCfg.fontFamily }}
            >
              <span className="truncate">
                {activeBookObj?.name} {activeChapterNum}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-[#c82b1d]" />
            </button>

            <div className="flex shrink-0 items-center gap-1.5">
              {/* Language Selector Trigger */}
              <button
                type="button"
                onClick={() => setLangOpen(true)}
                className="glass-btn flex h-10 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#2c1418]"
                aria-label={ui.selectLanguage}
                style={{ fontFamily: langCfg.fontFamily }}
              >
                <Globe className="h-4 w-4 text-[#b8842d]" />
                <span>{langCfg.shortLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => setSearchOpen((prev) => !prev)}
                className={`glass-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  searchOpen ? 'glass-btn-active text-[#9e2116]' : 'text-[#2c1418]'
                }`}
                aria-label="Search"
              >
                {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Reader controls row */}
          <div className="mt-2.5 flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeFontSize(Math.max(14, fontSize - 2))}
                className="rounded-full border border-[#2c1418]/10 bg-[#faf7f2] px-3 py-1 text-xs font-medium text-[#2c1418] active:bg-[#f2ebe3]"
                aria-label="Decrease font size"
              >
                A-
              </button>
              <span className="w-7 text-center text-[11px] text-[#8a7370]">{fontSize}</span>
              <button
                type="button"
                onClick={() => onChangeFontSize(Math.min(28, fontSize + 2))}
                className="rounded-full border border-[#2c1418]/10 bg-[#faf7f2] px-3 py-1 text-xs font-medium text-[#2c1418] active:bg-[#f2ebe3]"
                aria-label="Increase font size"
              >
                A+
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setWorldOpen(true)}
                className="flex items-center gap-1 rounded-full border border-[#b8842d]/30 bg-[#fcf6eb] px-2.5 py-1 text-[11px] font-medium text-[#7d5717] active:bg-[#f5ebd6]"
                aria-label="Browse all Bible versions"
              >
                <Globe className="h-3 w-3" />
                <span>Versions</span>
              </button>

              <button
                type="button"
                onClick={onToggleRedLetter}
              className={`rounded-full border px-3 py-1 text-[11px] font-medium tracking-wide transition ${
                redLetter
                  ? 'border-[#c82b1d]/35 bg-[#c82b1d]/10 text-[#b02216]'
                  : 'border-[#2c1418]/12 bg-white text-[#7a6360]'
              }`}
              style={{ fontFamily: langCfg.fontFamily }}
              aria-pressed={redLetter}
            >
              {ui.redLetter}
            </button>
            </div>

            {onOpenAudio && (
              <button
                type="button"
                onClick={onOpenAudio}
                className="glass-btn flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                <Headphones className="h-3 w-3" style={{ color: 'var(--accent-gold)' }} />
                <span>Listen</span>
              </button>
            )}

            <span className="text-[10px] tracking-wider uppercase text-[#8a7370]">
              {loadingBible ? ui.loading : bibleSource === 'fallback' ? 'KJV Lite' : langCfg.nativeName}
            </span>
          </div>

          {/* Inline search bar */}
          {searchOpen && (
            <div className="mt-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7370]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={ui.searchPlaceholder}
                  autoFocus
                  style={{ fontFamily: langCfg.fontFamily }}
                  className="w-full rounded-2xl border border-[#2c1418]/12 bg-[#faf7f2] py-2.5 pl-9 pr-9 text-sm text-[#2c1418] placeholder-[#8a7370] outline-none focus:border-[#c82b1d]/40"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a7370]"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </header>

        {/* Main Content */}
        <main
          ref={scrollRef}
          className="quiet-scroll flex-1 overflow-y-auto px-4 py-4 md:px-10"
          style={{
            paddingBottom: selectedVerse
              ? 'calc(var(--safe-bottom) + 9rem)'
              : 'calc(var(--safe-bottom) + 5rem)',
          }}
        >
          {bibleError && (
            <div className="mx-auto mb-4 max-w-xl rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {bibleError}
            </div>
          )}

          {searchOpen && query.trim().length >= 2 ? (
            <div className="mx-auto max-w-xl space-y-2.5" style={{ fontFamily: langCfg.fontFamily }}>
              <p className="px-1 text-xs text-[#8a7370]">
                {searchResults.length === 0
                  ? ui.noResults
                  : `${searchResults.length}${searchResults.length === 80 ? '+' : ''} ${ui.results}`}
              </p>
              {searchResults.map((res, i) => (
                <button
                  key={`${res.bookId}-${res.chapter}-${res.verse}-${i}`}
                  type="button"
                  onClick={() => {
                    onNavigate(res.book, res.chapter, res.verse, res.bookId);
                    setSearchOpen(false);
                  }}
                  className="w-full rounded-2xl border border-[#2c1418]/8 bg-[#fcfaf7] p-4 text-left transition active:bg-[#f2ebe3]"
                >
                  <p className="text-xs font-semibold tracking-wide text-[#c82b1d]">
                    {res.book} {res.chapter}:{res.verse}
                  </p>
                  <p
                    className="mt-1.5 text-sm text-[#3a2024]"
                    style={{ lineHeight: langCfg.lineHeight }}
                  >
                    {res.text}
                  </p>
                </button>
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-xl">
              <h1
                className="mb-1.5 text-center text-2xl font-normal tracking-wide text-[#2c1418]"
                style={{ fontFamily: langCfg.fontFamily, lineHeight: 1.5 }}
              >
                {activeBookObj?.name} {activeChapterNum}
              </h1>

              <p className="mb-5 text-center text-[11px] text-[#8a7370]">
                {ui.tapHint}
              </p>

              <div
                className="space-y-3"
                style={{
                  fontSize: `${fontSize}px`,
                  lineHeight: langCfg.lineHeight,
                  fontFamily: langCfg.fontFamily,
                }}
              >
                {verses.map((text, idx) => {
                  const verseNum = idx + 1;
                  if (!text) return null;
                  const isSaved =
                    bookmarkSet.has(`${activeBookCanonicalId}|${activeChapterNum}|${verseNum}`) ||
                    bookmarkSet.has(`${activeBookObj?.name}|${activeChapterNum}|${verseNum}`);
                  const isRed =
                    redLetter && isRedLetterVerse(redLetterBookName, activeChapterNum, verseNum);
                  const isHighlighted = highlightVerse === verseNum;
                  const isSelected = selectedVerse?.verse === verseNum;

                  return (
                    <div
                      key={verseNum}
                      ref={(el) => {
                        verseRefs.current[verseNum] = el;
                      }}
                      onClick={() => {
                        setCopiedVerse(false);
                        setSelectedVerse((prev) =>
                          prev?.verse === verseNum
                            ? null
                            : {
                                book: activeBookObj.name,
                                bookId: activeBookCanonicalId,
                                chapter: activeChapterNum,
                                verse: verseNum,
                                text,
                              }
                        );
                      }}
                      className={`cursor-pointer rounded-xl px-3 py-2 transition ${
                        isSelected
                          ? 'bg-[#f7e7c8]/75 ring-1 ring-[#c7923e]/60'
                          : isHighlighted
                          ? 'bg-[#f7e7c8] ring-1 ring-[#c7923e]/50'
                          : isSaved
                          ? 'bg-[#fcf2e3]'
                          : 'active:bg-[#faf5ee]'
                      }`}
                    >
                      <span className="mr-2 align-super text-[0.62em] font-sans font-semibold text-[#b8842d]">
                        {verseNum}
                      </span>
                      <span className={isRed ? 'text-[#b52317]' : 'text-[#2c1418]'}>{text}</span>
                      {isSaved && (
                        <Bookmark className="ml-2 inline h-3.5 w-3.5 fill-[#c82b1d] text-[#c82b1d] align-baseline" />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* License attribution */}
              <p className="mt-8 border-t border-[#2c1418]/8 pt-4 text-center text-[10px] leading-relaxed text-[#8a7370]">
                {langCfg.attribution}
              </p>
            </div>
          )}
        </main>

        {/* Verse Action Bar (Bookmark / Copy / Share) */}
        {selectedVerse && !searchOpen && (
          <div
            className="absolute inset-x-3 bottom-14 z-20 mx-auto flex max-w-md items-center justify-between gap-2 rounded-2xl border border-[#2c1418]/12 bg-white/95 px-3 py-2.5 shadow-[0_12px_36px_rgba(44,20,24,0.14)] backdrop-blur-xl"
            style={{ marginBottom: 'var(--safe-bottom)' }}
          >
            <button
              type="button"
              onClick={() => onToggleBookmark(selectedVerse)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#faf7f2] py-2 text-xs font-medium text-[#2c1418] active:bg-[#f2ebe3]"
            >
              <Bookmark
                className={`h-4 w-4 ${
                  isSelectedBookmarked ? 'fill-[#c82b1d] text-[#c82b1d]' : 'text-[#6d453b]'
                }`}
              />
              <span>{isSelectedBookmarked ? ui.bookmarked : ui.bookmark}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyVerse}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#faf7f2] py-2 text-xs font-medium text-[#2c1418] active:bg-[#f2ebe3]"
            >
              {copiedVerse ? (
                <Check className="h-4 w-4 text-emerald-700" />
              ) : (
                <Copy className="h-4 w-4 text-[#6d453b]" />
              )}
              <span>{copiedVerse ? ui.copied : ui.copy}</span>
            </button>

            <button
              type="button"
              onClick={handleShareVerse}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#c82b1d] py-2 text-xs font-medium text-white active:opacity-90"
            >
              <Share2 className="h-4 w-4" />
              <span>{ui.share}</span>
            </button>
          </div>
        )}

        {/* Bottom Prev / Next Chapter bar */}
        {!searchOpen && (
          <div
            className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between border-t border-[#2c1418]/8 bg-white/95 px-4 pt-2.5 backdrop-blur-md md:pb-3"
            style={{ paddingBottom: 'calc(var(--safe-bottom) + 0.65rem)' }}
          >
            <button
              type="button"
              onClick={() => handleStepChapter(-1)}
              className="glass-btn flex items-center gap-1 rounded-full px-4 py-2 text-xs font-medium text-[#2c1418]"
            >
              <ChevronLeft className="h-4 w-4" />
              {ui.prev}
            </button>
            <span
              className="truncate px-2 text-[11px] text-[#8a7370]"
              style={{ fontFamily: langCfg.fontFamily }}
            >
              {activeBookObj?.name} {activeChapterNum}
            </span>
            <button
              type="button"
              onClick={() => handleStepChapter(1)}
              className="glass-btn flex items-center gap-1 rounded-full px-4 py-2 text-xs font-medium text-[#2c1418]"
            >
              {ui.next}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Language Selector Modal */}
        {langOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#2c1418]/28 p-4 backdrop-blur-sm sm:items-center md:absolute"
            onClick={() => setLangOpen(false)}
          >
            <div
              className="relative w-full max-w-sm rounded-[28px] border border-[#2c1418]/10 bg-white p-5 shadow-[0_20px_60px_rgba(44,20,24,0.16)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#2c1418]">
                  <Globe className="h-4 w-4 text-[#b8842d]" />
                  <h3 className="font-sacred text-lg">{ui.selectLanguage}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLangOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2c1418]/5 text-[#6b5350]"
                  aria-label={ui.close}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2">
                {BIBLE_LANGUAGES.map((lang) => {
                  const locked = lang.isPremium && !hasPremiumAccess;
                  const active = lang.code === langCfg.code;
                  const isOffline = downloadedCodes.has(lang.code);

                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleLanguagePick(lang)}
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                        active
                          ? 'border-[#c82b1d]/40 bg-[#c82b1d]/8 text-[#2c1418]'
                          : 'border-[#2c1418]/10 bg-[#fcfaf7] text-[#2c1418] active:bg-[#f2ebe3]'
                      }`}
                    >
                      <div>
                        <p
                          className="text-base font-medium"
                          style={{ fontFamily: lang.fontFamily }}
                        >
                          {lang.nativeName}
                        </p>
                        <p className="text-[11px] text-[#8a7370]">
                          {lang.englishName} · {lang.versionLabel}
                          {!locked && isOffline ? ` · ${ui.offlineReady}` : ''}
                        </p>
                      </div>

                      {locked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#fcf6eb] px-2.5 py-1 text-[10px] font-semibold text-[#9e6e1f] ring-1 ring-[#c7923e]/35">
                          <Lock className="h-3 w-3" />
                          Premium
                        </span>
                      ) : active ? (
                        <Check className="h-4 w-4 text-[#c82b1d]" />
                      ) : !lang.isPremium ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700">
                          {ui.freeBadge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Book & Chapter Selector Modal */}
        {selectorOpen && (
          <div className="fixed inset-0 z-50 flex flex-col bg-white/98 backdrop-blur-lg md:absolute">
            <div
              className="flex items-center justify-between border-b border-[#2c1418]/8 px-4 pb-3 md:pt-4"
              style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}
            >
              <h3 className="font-sacred text-lg text-[#2c1418]">{ui.selectChapter}</h3>
              <button
                type="button"
                onClick={() => setSelectorOpen(false)}
                className="glass-btn flex h-10 w-10 items-center justify-center rounded-full text-[#2c1418]"
                aria-label={ui.close}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-1 overflow-hidden">
              <div
                className="quiet-scroll w-[54%] overflow-y-auto border-r border-[#2c1418]/8 p-2"
                style={{ fontFamily: langCfg.fontFamily }}
              >
                {otBooks.length > 0 && (
                  <p className="px-3 py-1.5 text-[10px] font-semibold tracking-wider uppercase text-[#8a7370]">
                    {ui.oldTestament}
                  </p>
                )}
                {otBooks.map((book) => {
                  const bid = getBookCanonicalId(book);
                  const isSelected = bid === getBookCanonicalId(selectorBookObj);
                  return (
                    <button
                      key={bid || book.name}
                      type="button"
                      onClick={() => setSelectorBookId(bid)}
                      className={`mb-1 w-full rounded-xl px-3 py-2.5 text-left text-sm transition ${
                        isSelected
                          ? 'bg-[#c82b1d]/10 font-medium text-[#9e2116]'
                          : 'text-[#4a3230] active:bg-[#f5efe8]'
                      }`}
                    >
                      {book.name}
                    </button>
                  );
                })}

                {ntBooks.length > 0 && (
                  <p className="mt-2 px-3 py-1.5 text-[10px] font-semibold tracking-wider uppercase text-[#8a7370]">
                    {ui.newTestament}
                  </p>
                )}
                {ntBooks.map((book) => {
                  const bid = getBookCanonicalId(book);
                  const isSelected = bid === getBookCanonicalId(selectorBookObj);
                  return (
                    <button
                      key={bid || book.name}
                      type="button"
                      onClick={() => setSelectorBookId(bid)}
                      className={`mb-1 w-full rounded-xl px-3 py-2.5 text-left text-sm transition ${
                        isSelected
                          ? 'bg-[#c82b1d]/10 font-medium text-[#9e2116]'
                          : 'text-[#4a3230] active:bg-[#f5efe8]'
                      }`}
                    >
                      {book.name}
                    </button>
                  );
                })}
              </div>

              <div
                className="quiet-scroll w-[46%] overflow-y-auto p-3"
                style={{ paddingBottom: 'calc(var(--safe-bottom) + 2rem)' }}
              >
                <p
                  className="mb-2.5 text-xs font-medium text-[#8a7370]"
                  style={{ fontFamily: langCfg.fontFamily }}
                >
                  {selectorBookObj?.name}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {selectorChapters.map((chNum) => {
                    const isCurrent =
                      getBookCanonicalId(selectorBookObj) === activeBookCanonicalId &&
                      chNum === activeChapterNum;
                    return (
                      <button
                        key={chNum}
                        type="button"
                        onClick={() => {
                          onNavigate(
                            selectorBookObj.name,
                            chNum,
                            null,
                            getBookCanonicalId(selectorBookObj)
                          );
                          setSelectorOpen(false);
                        }}
                        className={`rounded-xl border py-2.5 text-sm font-medium transition ${
                          isCurrent
                            ? 'border-[#c82b1d]/40 bg-[#c82b1d]/10 text-[#9e2116]'
                            : 'border-[#2c1418]/10 bg-[#faf7f2] text-[#2c1418] active:bg-[#f0e8de]'
                        }`}
                      >
                        {chNum}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {worldOpen && (
          <WorldBibleModal onClose={() => setWorldOpen(false)} fontSize={fontSize} />
        )}
      </div>
    </div>
  );
}
