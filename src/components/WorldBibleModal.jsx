import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Globe,
  Info,
  Loader2,
  Search,
} from 'lucide-react';
import {
  FEATURED_ENGLISH_VERSIONS,
  LICENSED_ONLY_VERSIONS,
  fetchAvailableTranslations,
  fetchTranslationBooks,
  fetchTranslationChapter,
} from '../lib/worldBibles';

export default function WorldBibleModal({ onClose, fontSize = 17 }) {
  const [stage, setStage] = useState('versions'); // 'versions' | 'reader'
  const [translations, setTranslations] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [query, setQuery] = useState('');

  // Reader state
  const [activeTrans, setActiveTrans] = useState(null);
  const [books, setBooks] = useState([]);
  const [activeBookId, setActiveBookId] = useState('JHN');
  const [activeChapter, setActiveChapter] = useState(3);
  const [chapterData, setChapterData] = useState(null);
  const [loadingChapter, setLoadingChapter] = useState(false);
  const [readerError, setReaderError] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    let active = true;
    fetchAvailableTranslations()
      .then((list) => {
        if (active) setTranslations(list);
      })
      .catch((err) => {
        if (active) setCatalogError(err?.message || 'Unable to load translations.');
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openVersion = async (trans) => {
    setActiveTrans(trans);
    setStage('reader');
    setReaderError('');
    setLoadingChapter(true);
    try {
      const bList = await fetchTranslationBooks(trans.id);
      setBooks(bList);
      const defaultBook =
        bList.find((b) => b.id === 'JHN') || bList.find((b) => b.id === 'GEN') || bList[0];
      const nextBookId = defaultBook?.id || 'GEN';
      const nextCh = defaultBook?.id === 'JHN' ? 3 : 1;
      setActiveBookId(nextBookId);
      setActiveChapter(nextCh);
      const ch = await fetchTranslationChapter(trans.id, nextBookId, nextCh);
      setChapterData(ch);
    } catch (err) {
      setReaderError(err?.message || 'Unable to load this Bible version.');
    } finally {
      setLoadingChapter(false);
    }
  };

  const loadChapter = async (bookId, chNum) => {
    if (!activeTrans) return;
    setReaderError('');
    setLoadingChapter(true);
    setActiveBookId(bookId);
    setActiveChapter(chNum);
    try {
      const ch = await fetchTranslationChapter(activeTrans.id, bookId, chNum);
      setChapterData(ch);
    } catch (err) {
      setReaderError(err?.message || 'Unable to load chapter.');
    } finally {
      setLoadingChapter(false);
    }
  };

  const filteredTranslations = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? translations.filter(
          (t) =>
            t.name?.toLowerCase().includes(q) ||
            t.shortName?.toLowerCase().includes(q) ||
            t.englishName?.toLowerCase().includes(q) ||
            t.languageEnglishName?.toLowerCase().includes(q) ||
            t.language?.toLowerCase().includes(q) ||
            t.id?.toLowerCase().includes(q)
        )
      : translations;
    return list.slice(0, 80);
  }, [translations, query]);

  const activeBookMeta = books.find((b) => b.id === activeBookId) || null;
  const maxChapter = activeBookMeta?.numberOfChapters || chapterData?.numberOfChapters || 1;

  const handleCopyVerse = async (v) => {
    const text = `${chapterData?.bookName || activeBookId} ${activeChapter}:${v.number} (${
      activeTrans?.shortName || activeTrans?.id
    })\n${v.text}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(v.number);
      setTimeout(() => setCopiedId(null), 1200);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white md:bg-[#2c1418]/18 md:p-6 md:backdrop-blur-md">
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-white md:h-[min(88vh,820px)] md:max-w-[760px] md:rounded-[32px] md:border md:border-[#2c1418]/10 md:shadow-[0_24px_80px_rgba(44,20,24,0.14)]">
        {/* Header */}
        <header
          className="flex items-center justify-between border-b border-[#2c1418]/8 px-4 pb-3 md:pt-5"
          style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}
        >
          <button
            type="button"
            onClick={() => {
              if (stage === 'reader') setStage('versions');
              else onClose();
            }}
            className="glass-btn flex h-10 w-10 items-center justify-center rounded-full text-[#2c1418]"
            aria-label="Back"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="flex min-w-0 items-center gap-2 text-[#2c1418]">
            <Globe className="h-4 w-4 shrink-0 text-[#b8842d]" />
            <h2 className="truncate font-sacred text-lg">
              {stage === 'reader'
                ? `${activeTrans?.shortName || activeTrans?.id} · ${
                    chapterData?.bookName || activeBookId
                  } ${activeChapter}`
                : 'World Bible Versions'}
            </h2>
          </div>

          <div className="w-10" aria-hidden="true" />
        </header>

        {stage === 'versions' ? (
          <main
            className="quiet-scroll flex-1 overflow-y-auto px-4 py-4"
            style={{ paddingBottom: 'calc(var(--safe-bottom) + 2rem)' }}
          >
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7370]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 1,500+ versions (BSB, WEB, ASV, Spanish, Hindi...)"
                className="w-full rounded-2xl border border-[#2c1418]/10 bg-[#faf7f2] py-2.5 pl-10 pr-4 text-xs text-[#2c1418] outline-none placeholder:text-[#9c8784]"
              />
            </div>

            {/* Featured Free Public-Domain English Versions */}
            {!query.trim() && (
              <section className="mb-5">
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#8a7370]">
                  Popular Free English Versions
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {FEATURED_ENGLISH_VERSIONS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => openVersion(v)}
                      className="rounded-2xl border border-[#2c1418]/10 bg-[#fcfaf7] px-3 py-2.5 text-left transition active:bg-[#f2ebe3]"
                    >
                      <p className="text-xs font-bold text-[#c82b1d]">{v.shortName}</p>
                      <p className="mt-0.5 truncate text-[11px] text-[#4a3230]">{v.name}</p>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* All 1,500+ Public-Domain / Open-License Versions */}
            <section className="mb-5">
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#8a7370]">
                {loadingCatalog
                  ? 'Loading Global Catalog…'
                  : `All Open-License Bibles (${translations.length.toLocaleString()})`}
              </h3>
              {catalogError && (
                <p className="mb-3 rounded-2xl bg-red-50 px-4 py-2.5 text-xs text-red-700">
                  {catalogError}
                </p>
              )}
              {loadingCatalog ? (
                <div className="flex items-center justify-center py-8 text-[#8a7370]">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              ) : (
                <div className="space-y-1.5">
                  {filteredTranslations.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => openVersion(t)}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#2c1418]/8 bg-white px-3.5 py-2.5 text-left transition active:bg-[#faf7f2]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#2c1418]">
                          {t.shortName} — {t.englishName || t.name}
                        </p>
                        <p className="truncate text-[10px] text-[#8a7370]">
                          {t.languageEnglishName || t.languageName || t.language} ·{' '}
                          {t.numberOfBooks || 66} books
                        </p>
                      </div>
                      <BookOpen className="h-4 w-4 shrink-0 text-[#b8842d]" />
                    </button>
                  ))}
                  {translations.length > 80 && !query.trim() && (
                    <p className="pt-2 text-center text-[11px] text-[#8a7370]">
                      Showing first 80 of {translations.length.toLocaleString()} translations —
                      use search to find any language or version.
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* Honest Copyright Notice for NIV, ESV, NKJV, etc. */}
            {!query.trim() && (
              <section className="rounded-3xl border border-[#2c1418]/10 bg-[#fcfaf7] p-4">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#7d5717]">
                  <Info className="h-4 w-4 shrink-0" />
                  <span>About Copyrighted Translations (NIV, ESV, NKJV, NLT)</span>
                </div>
                <p className="text-[11px] leading-relaxed text-[#5e4644]">
                  Translations below are copyrighted and require a paid publisher license before
                  they can be added to Praise My Lord. All public-domain &amp; open-license
                  versions above are completely free to read.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {LICENSED_ONLY_VERSIONS.map((v) => (
                    <span
                      key={v.code}
                      className="rounded-full border border-[#2c1418]/10 bg-white px-2.5 py-1 text-[10px] font-medium text-[#6b5350]"
                    >
                      {v.code} · {v.publisher}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </main>
        ) : (
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Book & Chapter Bar */}
            <div className="flex items-center gap-2 border-b border-[#2c1418]/8 bg-[#faf7f2] px-4 py-2">
              <select
                value={activeBookId}
                onChange={(e) => loadChapter(e.target.value, 1)}
                className="min-w-0 flex-1 rounded-xl border border-[#2c1418]/12 bg-white px-2.5 py-1.5 text-xs font-medium text-[#2c1418] outline-none"
              >
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.commonName || b.name}
                  </option>
                ))}
              </select>

              <select
                value={activeChapter}
                onChange={(e) => loadChapter(activeBookId, Number(e.target.value))}
                className="w-20 rounded-xl border border-[#2c1418]/12 bg-white px-2 py-1.5 text-xs font-medium text-[#2c1418] outline-none"
              >
                {Array.from({ length: maxChapter }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    Ch {n}
                  </option>
                ))}
              </select>
            </div>

            {/* Chapter Content */}
            <main
              className="quiet-scroll flex-1 overflow-y-auto px-5 py-5"
              style={{ paddingBottom: 'calc(var(--safe-bottom) + 5rem)' }}
            >
              {loadingChapter ? (
                <div className="flex items-center justify-center py-14 text-[#8a7370]">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : readerError ? (
                <p className="rounded-2xl bg-red-50 px-4 py-3 text-xs text-red-700">
                  {readerError}
                </p>
              ) : (
                <div className="space-y-3" style={{ fontSize: `${fontSize}px`, lineHeight: 1.78 }}>
                  {chapterData?.blocks?.map((blk, i) =>
                    blk.type === 'heading' ? (
                      <h3
                        key={`h-${i}`}
                        className="pt-2 font-sacred text-base font-semibold text-[#7d5717]"
                      >
                        {blk.text}
                      </h3>
                    ) : (
                      <p
                        key={`v-${blk.number}-${i}`}
                        onClick={() => handleCopyVerse(blk)}
                        className="cursor-pointer rounded-xl px-2 py-1 text-[#2c1418] transition active:bg-[#faf7f2]"
                      >
                        <sup className="mr-1.5 text-[11px] font-bold text-[#c82b1d]">
                          {blk.number}
                        </sup>
                        {blk.text}
                        {copiedId === blk.number ? (
                          <Check className="ml-1.5 inline h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="ml-1.5 inline h-3 w-3 text-[#2c1418]/20" />
                        )}
                      </p>
                    )
                  )}
                  <p className="pt-4 text-[11px] text-[#8a7370]">
                    Source: Free Use Bible API (bible.helloao.org) · {activeTrans?.name}
                  </p>
                </div>
              )}
            </main>

            {/* Prev / Next Chapter Footer */}
            <footer
              className="flex items-center justify-between border-t border-[#2c1418]/8 bg-white px-4 py-2.5"
              style={{ paddingBottom: 'calc(var(--safe-bottom) + 0.6rem)' }}
            >
              <button
                type="button"
                disabled={activeChapter <= 1 || loadingChapter}
                onClick={() => loadChapter(activeBookId, activeChapter - 1)}
                className="flex items-center gap-1 rounded-full border border-[#2c1418]/12 px-4 py-2 text-xs font-medium text-[#2c1418] disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              <span className="text-xs text-[#8a7370]">
                {activeChapter} / {maxChapter}
              </span>
              <button
                type="button"
                disabled={activeChapter >= maxChapter || loadingChapter}
                onClick={() => loadChapter(activeBookId, activeChapter + 1)}
                className="flex items-center gap-1 rounded-full border border-[#2c1418]/12 px-4 py-2 text-xs font-medium text-[#2c1418] disabled:opacity-35"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </footer>
          </div>
        )}
      </div>
    </div>
  );
}
