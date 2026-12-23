import React from 'react';
import { Bookmark, ChevronLeft, Trash2 } from 'lucide-react';

export default function BookmarksView({ onClose, bookmarks, onJumpToVerse, onRemoveBookmark }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-white md:bg-[#2c1418]/18 md:p-6 md:backdrop-blur-md">
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-white md:h-[min(80vh,720px)] md:max-w-[560px] md:rounded-[32px] md:border md:border-[#2c1418]/10 md:shadow-[0_24px_80px_rgba(44,20,24,0.14)]">
        {/* Header */}
        <header
          className="flex items-center justify-between border-b border-[#2c1418]/8 px-4 pb-3 md:pt-5"
          style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="glass-btn flex h-10 w-10 items-center justify-center rounded-full text-[#2c1418]"
            aria-label="Back"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <h2 className="font-sacred text-lg tracking-wide text-[#2c1418]">Bookmarks</h2>
          <div className="w-10" />
        </header>

        <main
          className="quiet-scroll flex-1 overflow-y-auto px-4 py-5"
          style={{ paddingBottom: 'calc(var(--safe-bottom) + 2rem)' }}
        >
          <div className="mx-auto max-w-md space-y-3">
            {bookmarks.length === 0 ? (
              <div className="mt-8 rounded-3xl border border-[#2c1418]/8 bg-[#fcfaf7] p-8 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#c82b1d]/8 text-[#c82b1d]">
                  <Bookmark className="h-6 w-6" />
                </div>
                <p className="font-sacred text-lg text-[#2c1418]">No saved verses</p>
                <p className="mt-2 text-sm text-[#7a6360]">
                  Tap any verse in the Bible reader to bookmark it here offline.
                </p>
              </div>
            ) : (
              bookmarks.map((bm) => {
                const key = `${bm.book}|${bm.chapter}|${bm.verse}`;
                return (
                  <div
                    key={key}
                    className="flex items-start gap-3 rounded-2xl border border-[#2c1418]/8 bg-[#fcfaf7] p-4 shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => onJumpToVerse(bm.book, bm.chapter, bm.verse, bm.bookId)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-xs font-semibold tracking-wide text-[#c82b1d]">
                        {bm.book} {bm.chapter}:{bm.verse}
                      </p>
                      <p className="font-sacred mt-1.5 text-sm leading-relaxed text-[#3a2024]">
                        {bm.text}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveBookmark(bm)}
                      className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2c1418]/5 text-[#7a6360] active:bg-red-100 active:text-red-700"
                      aria-label={`Remove ${bm.book} ${bm.chapter}:${bm.verse}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
