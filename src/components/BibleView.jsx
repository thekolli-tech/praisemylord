import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import { isRedLetterVerse } from '../data/redLetter';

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

export default function BibleView({
  onClose,
  books,
  bibleSource,
  loadingBible,
  currentBook,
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
  const [selectorBook, setSelectorBook] = useState(currentBook);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const verseRefs = useRef({});
  const scrollRef = useRef(null);

  const activeBookObj = useMemo(
    () => books.find((b) => b.name === currentBook) || books[0],
    [books, currentBook]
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
  }, [activeBookObj?.name, activeChapterNum, highlightVerse]);

  const handleStepChapter = (delta) => {
    const bIdx = books.findIndex((b) => b.name === activeBookObj?.name);
    if (bIdx === -1) return;
    const cIdx = chapterNumbers.indexOf(activeChapterNum);
    const nextCIdx = cIdx + delta;

    if (nextCIdx >= 0 && nextCIdx < chapterNumbers.length) {
      onNavigate(activeBookObj.name, chapterNumbers[nextCIdx], null);
      return;
    }

    const nextBIdx = bIdx + delta;
    if (nextBIdx >= 0 && nextBIdx < books.length) {
      const nextBook = books[nextBIdx];
      const nextMap = getChaptersMap(nextBook);
      const nextNums = Object.keys(nextMap).map(Number).sort((a, b) => a - b);
      const targetChapter = delta > 0 ? nextNums[0] : nextNums[nextNums.length - 1];
      onNavigate(nextBook.name, targetChapter, null);
    }
  };

  const searchResults = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!searchOpen || trimmed.length < 2) return [];
    const results = [];
    for (let bi = 0; bi < books.length; bi++) {
      const book = books[bi];
      const cmap = getChaptersMap(book);
      const chKeys = Object.keys(cmap);
      for (let ci = 0; ci < chKeys.length; ci++) {
        const chNum = Number(chKeys[ci]);
        const chVerses = cmap[chKeys[ci]];
        for (let vi = 0; vi < chVerses.length; vi++) {
          const text = chVerses[vi];
          if (text.toLowerCase().includes(trimmed)) {
            results.push({
              book: book.name,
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
    () => books.find((b) => b.name === selectorBook) || activeBookObj,
    [books, selectorBook, activeBookObj]
  );
  const selectorChapters = useMemo(() => {
    const map = getChaptersMap(selectorBookObj);
    return Object.keys(map).map(Number).sort((a, b) => a - b);
  }, [selectorBookObj]);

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
              aria-label="Back"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectorBook(activeBookObj?.name || currentBook);
                setSelectorOpen(true);
              }}
              className="flex min-w-0 items-center gap-1.5 rounded-full border border-[#2c1418]/12 bg-[#faf7f2] px-4 py-2 text-sm font-medium text-[#2c1418] active:bg-[#f2ebe3]"
            >
              <span className="truncate font-sacred">
                {activeBookObj?.name} {activeChapterNum}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-[#c82b1d]" />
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

            <button
              type="button"
              onClick={onToggleRedLetter}
              className={`rounded-full border px-3 py-1 text-[11px] font-medium tracking-wide transition ${
                redLetter
                  ? 'border-[#c82b1d]/35 bg-[#c82b1d]/10 text-[#b02216]'
                  : 'border-[#2c1418]/12 bg-white text-[#7a6360]'
              }`}
              aria-pressed={redLetter}
            >
              Red-Letter
            </button>

            <span className="text-[10px] tracking-widest uppercase text-[#8a7370]">
              {loadingBible ? 'Loading' : bibleSource === 'full' ? 'KJV' : 'KJV Lite'}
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
                  placeholder="Search verses..."
                  autoFocus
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
          style={{ paddingBottom: 'calc(var(--safe-bottom) + 5rem)' }}
        >
          {searchOpen && query.trim().length >= 2 ? (
            <div className="mx-auto max-w-xl space-y-2.5">
              <p className="px-1 text-xs text-[#8a7370]">
                {searchResults.length === 0
                  ? 'No matches found.'
                  : `${searchResults.length}${searchResults.length === 80 ? '+' : ''} results`}
              </p>
              {searchResults.map((res, i) => (
                <button
                  key={`${res.book}-${res.chapter}-${res.verse}-${i}`}
                  type="button"
                  onClick={() => {
                    onNavigate(res.book, res.chapter, res.verse);
                    setSearchOpen(false);
                  }}
                  className="w-full rounded-2xl border border-[#2c1418]/8 bg-[#fcfaf7] p-4 text-left transition active:bg-[#f2ebe3]"
                >
                  <p className="text-xs font-semibold tracking-wide text-[#c82b1d]">
                    {res.book} {res.chapter}:{res.verse}
                  </p>
                  <p className="font-sacred mt-1 text-sm leading-relaxed text-[#3a2024]">
                    {res.text}
                  </p>
                </button>
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-xl">
              <h1 className="font-sacred mb-4 text-center text-2xl font-normal tracking-wide text-[#2c1418]">
                {activeBookObj?.name} {activeChapterNum}
              </h1>

              <div className="space-y-3" style={{ fontSize: `${fontSize}px`, lineHeight: 1.7 }}>
                {verses.map((text, idx) => {
                  const verseNum = idx + 1;
                  const key = `${activeBookObj?.name}|${activeChapterNum}|${verseNum}`;
                  const isSaved = bookmarkSet.has(key);
                  const isRed =
                    redLetter && isRedLetterVerse(activeBookObj?.name, activeChapterNum, verseNum);
                  const isHighlighted = highlightVerse === verseNum;

                  return (
                    <div
                      key={verseNum}
                      ref={(el) => {
                        verseRefs.current[verseNum] = el;
                      }}
                      onClick={() =>
                        onToggleBookmark({
                          book: activeBookObj.name,
                          chapter: activeChapterNum,
                          verse: verseNum,
                          text,
                        })
                      }
                      className={`font-sacred cursor-pointer rounded-xl px-3 py-1.5 transition ${
                        isHighlighted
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
            </div>
          )}
        </main>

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
              Prev
            </button>
            <span className="text-[11px] tracking-widest uppercase text-[#8a7370]">
              {activeBookObj?.name} {activeChapterNum}
            </span>
            <button
              type="button"
              onClick={() => handleStepChapter(1)}
              className="glass-btn flex items-center gap-1 rounded-full px-4 py-2 text-xs font-medium text-[#2c1418]"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Book & Chapter Selector Modal */}
        {selectorOpen && (
          <div className="fixed inset-0 z-50 flex flex-col bg-white/98 backdrop-blur-lg md:absolute">
            <div
              className="flex items-center justify-between border-b border-[#2c1418]/8 px-4 pb-3 md:pt-4"
              style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}
            >
              <h3 className="font-sacred text-lg text-[#2c1418]">Select Chapter</h3>
              <button
                type="button"
                onClick={() => setSelectorOpen(false)}
                className="glass-btn flex h-10 w-10 items-center justify-center rounded-full text-[#2c1418]"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-1 overflow-hidden">
              <div className="quiet-scroll w-[54%] overflow-y-auto border-r border-[#2c1418]/8 p-2">
                {books.map((book) => {
                  const isSelected = book.name === selectorBookObj?.name;
                  return (
                    <button
                      key={book.name}
                      type="button"
                      onClick={() => setSelectorBook(book.name)}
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
                <p className="mb-2.5 text-xs font-medium tracking-wider uppercase text-[#8a7370]">
                  {selectorBookObj?.name}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {selectorChapters.map((chNum) => {
                    const isCurrent =
                      selectorBookObj?.name === activeBookObj?.name && chNum === activeChapterNum;
                    return (
                      <button
                        key={chNum}
                        type="button"
                        onClick={() => {
                          onNavigate(selectorBookObj.name, chNum, null);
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
      </div>
    </div>
  );
}
