import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import {
  CheckCircle2,
  ChevronLeft,
  BookOpen,
  Globe,
  Headphones,
  Lock,
  Moon,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import {
  BIBLE_LANGUAGES,
  CANONICAL_BOOK_IDS,
  getBookCanonicalId,
  getLanguageConfig,
} from '../data/bibleLanguages';
import { loadBibleTranslation } from '../lib/bibleStore';

const NativeBibleAudio = registerPlugin('BibleAudio');
const IS_NATIVE_ANDROID =
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

const PROGRESS_KEY = 'pml_bible_audio_progress_v1';
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const SLEEP_OPTIONS = [0, 15, 30, 45, 60];
const AUDIO_BASE_URL = (import.meta.env.VITE_BIBLE_AUDIO_BASE_URL || '').replace(/\/$/, '');

function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    return raw ? JSON.parse(raw) : { completed: {} };
  } catch {
    return { completed: {} };
  }
}

function saveProgress(data) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

function getChaptersArray(book) {
  if (!book) return [];
  if (Array.isArray(book.chapters)) return book.chapters;
  return Object.keys(book.chapters || {})
    .map(Number)
    .sort((a, b) => a - b)
    .map((k) => book.chapters[String(k)]);
}

function formatClock(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function BibleAudioView({
  onClose,
  initialLanguage = 'en',
  initialBookId = 'GEN',
  initialChapter = 1,
  proActive = false,
  onOpenPaywall,
  onOpenReader,
}) {
  const saved = useMemo(() => loadProgress(), []);
  const [langCode, setLangCode] = useState(() => {
    const cfg = getLanguageConfig(saved.langCode || initialLanguage);
    return cfg.isPremium && !proActive ? 'en' : cfg.code;
  });
  const [books, setBooks] = useState([]);
  const [loadingBooks, setLoadingBooks] = useState(true);
  const [bookId, setBookId] = useState(saved.bookId || initialBookId || 'GEN');
  const [chapter, setChapter] = useState(saved.chapter || initialChapter || 1);
  const [completedMap, setCompletedMap] = useState(saved.completed || {});
  const [tab, setTab] = useState('player'); // 'player' | 'ot' | 'nt'
  const [langOpen, setLangOpen] = useState(false);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(saved.speed || 1);
  const [autoNext, setAutoNext] = useState(true);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [currentVerseIdx, setCurrentVerseIdx] = useState(saved.verseIdx || 0);
  const [useStreamAudio, setUseStreamAudio] = useState(Boolean(AUDIO_BASE_URL));
  const [streamTime, setStreamTime] = useState(0);
  const [streamDuration, setStreamDuration] = useState(0);
  const [statusNote, setStatusNote] = useState('');
  const [voiceMissing, setVoiceMissing] = useState(false);

  const audioRef = useRef(null);
  const playingRef = useRef(false);
  const verseIdxRef = useRef(currentVerseIdx);
  const sleepTimerRef = useRef(null);

  const langCfg = useMemo(() => getLanguageConfig(langCode), [langCode]);
  const activeBook = useMemo(
    () => books.find((b) => getBookCanonicalId(b) === bookId) || books[0] || null,
    [books, bookId]
  );
  const chapters = useMemo(() => getChaptersArray(activeBook), [activeBook]);
  const activeVerses = chapters[chapter - 1] || [];

  const otBooks = useMemo(
    () => books.filter((b) => CANONICAL_BOOK_IDS.indexOf(getBookCanonicalId(b)) < 39),
    [books]
  );
  const ntBooks = useMemo(
    () => books.filter((b) => CANONICAL_BOOK_IDS.indexOf(getBookCanonicalId(b)) >= 39),
    [books]
  );

  const chapterKey = `${langCode}:${bookId}:${chapter}`;
  const isCompleted = Boolean(completedMap[chapterKey]);

  const streamUrl =
    AUDIO_BASE_URL && (!langCfg.isPremium || proActive)
      ? `${AUDIO_BASE_URL}/${langCode}/${bookId}/${chapter}.mp3`
      : '';

  // Persist Continue Listening progress
  useEffect(() => {
    saveProgress({
      langCode,
      bookId,
      chapter,
      verseIdx: currentVerseIdx,
      speed,
      completed: completedMap,
      updatedAt: Date.now(),
    });
  }, [langCode, bookId, chapter, currentVerseIdx, speed, completedMap]);

  // Load Bible text for selected language (enforces Premium gate)
  useEffect(() => {
    let cancelled = false;
    setLoadingBooks(true);
    setStatusNote('');

    loadBibleTranslation(langCode, { hasPremiumAccess: proActive })
      .then(({ books: loaded }) => {
        if (!cancelled) setBooks(loaded);
      })
      .catch((err) => {
        if (!cancelled) setStatusNote(err?.message || 'Unable to load Bible text.');
      })
      .finally(() => {
        if (!cancelled) setLoadingBooks(false);
      });

    return () => {
      cancelled = true;
    };
  }, [langCode, proActive]);

  // Stop speech/audio on unmount (leave native service running only if user minimizes app, stop when leaving screen)
  useEffect(() => {
    let listener = null;
    if (IS_NATIVE_ANDROID) {
      NativeBibleAudio.addListener('stateChanged', (evt) => {
        if (!evt) return;
        if (typeof evt.verseIndex === 'number') {
          verseIdxRef.current = evt.verseIndex;
          setCurrentVerseIdx(evt.verseIndex);
        }
        if (evt.state === 'playing') {
          playingRef.current = true;
          setIsPlaying(true);
          setVoiceMissing(false);
        } else if (evt.state === 'paused' || evt.state === 'stopped') {
          playingRef.current = false;
          setIsPlaying(false);
          if (evt.message === 'headset_disconnected') {
            setStatusNote('Paused because headphones were disconnected.');
          } else if (evt.message === 'interrupted') {
            setStatusNote('Paused for an audio interruption.');
          }
        } else if (evt.state === 'completed') {
          playingRef.current = false;
          setIsPlaying(false);
          markCompleted();
          if (autoNext) stepChapter(1, true);
        } else if (evt.state === 'prevChapter') {
          stepChapter(-1, playingRef.current);
        } else if (evt.state === 'nextChapter') {
          stepChapter(1, playingRef.current);
        } else if (evt.state === 'voiceMissing') {
          playingRef.current = false;
          setIsPlaying(false);
          setVoiceMissing(true);
          setStatusNote(evt.message || 'Language voice is not installed on this device.');
        } else if (evt.state === 'error' && evt.message) {
          setStatusNote(evt.message);
        }
      }).then((h) => {
        listener = h;
      });
    }

    return () => {
      listener?.remove?.();
      if (!IS_NATIVE_ANDROID) {
        playingRef.current = false;
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }
      }
      if (sleepTimerRef.current) window.clearTimeout(sleepTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Check native TTS voice availability when language changes on Android
  useEffect(() => {
    if (!IS_NATIVE_ANDROID) return;
    setVoiceMissing(false);
    NativeBibleAudio.checkVoiceAvailability({ langCode })
      .then((res) => {
        if (res && res.available === false) {
          setVoiceMissing(true);
          setStatusNote(
            `${langCfg.nativeName} voice data is not installed on this device yet.`
          );
        }
      })
      .catch(() => {});
  }, [langCode, langCfg.nativeName]);

  // Sleep timer
  useEffect(() => {
    if (sleepTimerRef.current) {
      window.clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    if (sleepMinutes > 0 && isPlaying) {
      sleepTimerRef.current = window.setTimeout(() => {
        stopAll();
        setSleepMinutes(0);
        setStatusNote('Sleep timer paused playback.');
      }, sleepMinutes * 60 * 1000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleepMinutes, isPlaying]);

  // Update Media Session metadata for lock-screen / notification controls
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !activeBook) return;
    try {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: `${activeBook.name} ${chapter}`,
        artist: `Praise My Lord · ${langCfg.nativeName}`,
        album: 'Listen to the Bible',
        artwork: [{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
      });
      navigator.mediaSession.setActionHandler('play', () => startPlayback());
      navigator.mediaSession.setActionHandler('pause', () => stopAll());
      navigator.mediaSession.setActionHandler('previoustrack', () => stepChapter(-1));
      navigator.mediaSession.setActionHandler('nexttrack', () => stepChapter(1));
    } catch {
      // Ignore if MediaSession actions unsupported
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBook?.name, chapter, langCfg.nativeName]);

  const markCompleted = () => {
    setCompletedMap((prev) => ({ ...prev, [chapterKey]: true }));
  };

  const stopAll = () => {
    playingRef.current = false;
    setIsPlaying(false);
    if (IS_NATIVE_ANDROID) {
      NativeBibleAudio.pause().catch(() => {});
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  const speakFromVerse = (idx) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      setStatusNote('On-device narration is not available in this browser.');
      setIsPlaying(false);
      playingRef.current = false;
      return;
    }
    if (!playingRef.current) return;
    if (idx >= activeVerses.length) {
      markCompleted();
      if (autoNext) {
        stepChapter(1, true);
      } else {
        stopAll();
      }
      return;
    }

    const text = activeVerses[idx];
    if (!text) {
      speakFromVerse(idx + 1);
      return;
    }

    verseIdxRef.current = idx;
    setCurrentVerseIdx(idx);

    const utt = new SpeechSynthesisUtterance(text);
    const speechLang =
      langCode === 'en'
        ? 'en-US'
        : `${langCode}-IN`;
    utt.lang = speechLang;
    utt.rate = speed;

    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find((v) =>
      v.lang?.toLowerCase().startsWith(langCode.toLowerCase())
    );
    if (matched) {
      utt.voice = matched;
    } else if (langCode !== 'en' && idx === 0) {
      setStatusNote(`No native ${langCfg.nativeName} voice installed on this device.`);
    }

    utt.onend = () => {
      if (playingRef.current) {
        speakFromVerse(idx + 1);
      }
    };
    utt.onerror = () => {
      stopAll();
    };

    window.speechSynthesis.speak(utt);
  };

  const startPlayback = () => {
    if (langCfg.isPremium && !proActive) {
      onOpenPaywall?.();
      return;
    }
    setStatusNote('');
    if (useStreamAudio && streamUrl && audioRef.current) {
      audioRef.current.playbackRate = speed;
      audioRef.current
        .play()
        .then(() => {
          playingRef.current = true;
          setIsPlaying(true);
        })
        .catch(() => {
          // Graceful fallback to on-device narration if MP3 not yet hosted
          setUseStreamAudio(false);
          playingRef.current = true;
          setIsPlaying(true);
          window.speechSynthesis?.cancel();
          speakFromVerse(verseIdxRef.current || 0);
        });
      return;
    }
    // Use Native Android Foreground MediaService + TextToSpeech when running as APK
    if (IS_NATIVE_ANDROID) {
      playingRef.current = true;
      setIsPlaying(true);
      NativeBibleAudio.startChapter({
        title: `${activeBook?.name || 'Bible'} ${chapter}`,
        subtitle: langCfg.nativeName,
        langCode,
        verses: activeVerses,
        startVerseIndex: verseIdxRef.current || 0,
        rate: speed,
      }).catch((err) => {
        playingRef.current = false;
        setIsPlaying(false);
        setStatusNote(err?.message || 'Could not start native audio service.');
      });
      return;
    }

    playingRef.current = true;
    setIsPlaying(true);
    window.speechSynthesis?.cancel();
    speakFromVerse(verseIdxRef.current || 0);
  };

  const stepChapter = (delta, keepPlaying = false) => {
    const bIdx = books.findIndex((b) => getBookCanonicalId(b) === bookId);
    if (bIdx === -1) return;
    let nextBookId = bookId;
    let nextCh = chapter + delta;

    if (nextCh < 1) {
      if (bIdx > 0) {
        const prevBook = books[bIdx - 1];
        nextBookId = getBookCanonicalId(prevBook);
        nextCh = getChaptersArray(prevBook).length;
      } else {
        return;
      }
    } else if (nextCh > chapters.length) {
      if (bIdx < books.length - 1) {
        const nextBook = books[bIdx + 1];
        nextBookId = getBookCanonicalId(nextBook);
        nextCh = 1;
      } else {
        stopAll();
        return;
      }
    }

    stopAll();
    setBookId(nextBookId);
    setChapter(nextCh);
    setCurrentVerseIdx(0);
    verseIdxRef.current = 0;
    setStreamTime(0);
    if (keepPlaying) {
      window.setTimeout(() => startPlayback(), 200);
    }
  };

  const handleSelectLanguage = (target) => {
    if (target.isPremium && !proActive) {
      setLangOpen(false);
      onOpenPaywall?.();
      return;
    }
    stopAll();
    setLangCode(target.code);
    setCurrentVerseIdx(0);
    verseIdxRef.current = 0;
    setLangOpen(false);
  };

  const totalVerses = activeVerses.length || 1;
  const pct = useStreamAudio && streamDuration > 0
    ? Math.min(100, (streamTime / streamDuration) * 100)
    : Math.min(100, ((currentVerseIdx + 1) / totalVerses) * 100);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center md:p-6 md:backdrop-blur-md"
      style={{ backgroundColor: 'var(--bg-backdrop)' }}
    >
      <audio
        ref={audioRef}
        src={streamUrl || undefined}
        preload="none"
        onTimeUpdate={(e) => setStreamTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setStreamDuration(e.currentTarget.duration || 0)}
        onEnded={() => {
          markCompleted();
          if (autoNext) stepChapter(1, true);
          else stopAll();
        }}
      />

      <div
        className="relative flex h-full w-full flex-col overflow-hidden md:h-[min(86vh,820px)] md:max-w-[720px] md:rounded-[32px] md:border"
        style={{ backgroundColor: 'var(--bg-page)', borderColor: 'var(--border-subtle)' }}
      >
        {/* Header */}
        <header
          className="flex items-center justify-between gap-2 border-b px-4 pb-3 md:pt-5"
          style={{
            paddingTop: 'calc(var(--safe-top) + 0.75rem)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => {
              stopAll();
              onClose();
            }}
            className="glass-btn flex h-10 w-10 items-center justify-center rounded-full"
            style={{ color: 'var(--text-primary)' }}
            aria-label="Back"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2">
            <Headphones className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
            <h2 className="font-sacred text-lg">Listen to the Bible</h2>
          </div>

          <button
            type="button"
            onClick={() => setLangOpen(true)}
            className="glass-btn flex h-10 items-center gap-1 rounded-full px-3 text-xs font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            <Globe className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold)' }} />
            <span>{langCfg.shortLabel}</span>
          </button>
        </header>

        {/* Sub Tabs: Player / Old Testament / New Testament */}
        <div className="border-b px-4 py-2" style={{ borderColor: 'var(--border-subtle)' }}>
          <div
            className="grid grid-cols-3 rounded-2xl border p-1"
            style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-subtle)' }}
          >
            {[
              { id: 'player', label: 'Player' },
              { id: 'ot', label: 'Old Testament' },
              { id: 'nt', label: 'New Testament' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-xl py-1.5 text-xs font-medium transition ${
                  tab === t.id ? 'glass-btn font-semibold' : 'opacity-60'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <main
          className="quiet-scroll flex-1 overflow-y-auto px-5 py-5"
          style={{ paddingBottom: 'calc(var(--safe-bottom) + 2rem)' }}
        >
          {tab === 'player' ? (
            <div className="mx-auto flex max-w-md flex-col items-center text-center">
              <div
                className="mb-4 flex h-24 w-24 items-center justify-center rounded-3xl border"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <Headphones className="h-10 w-10" style={{ color: 'var(--accent-gold)' }} />
              </div>

              <h3
                className="text-2xl font-medium"
                style={{ fontFamily: langCfg.fontFamily }}
              >
                {activeBook?.name || 'Genesis'} {chapter}
              </h3>
              <p className="mt-1 flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                <span>{langCfg.nativeName} · {langCfg.versionLabel}</span>
                {isCompleted && (
                  <span className="inline-flex items-center gap-1 text-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Completed
                  </span>
                )}
              </p>

              {/* Progress Bar */}
              <div className="mt-6 w-full">
                <input
                  type="range"
                  min={0}
                  max={useStreamAudio && streamDuration > 0 ? streamDuration : totalVerses - 1}
                  value={useStreamAudio && streamDuration > 0 ? streamTime : currentVerseIdx}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (useStreamAudio && audioRef.current && streamDuration > 0) {
                      audioRef.current.currentTime = val;
                      setStreamTime(val);
                    } else {
                      setCurrentVerseIdx(val);
                      verseIdxRef.current = val;
                      if (isPlaying) {
                        window.speechSynthesis?.cancel();
                        speakFromVerse(val);
                      }
                    }
                  }}
                  className="w-full accent-[#c82b1d]"
                />
                <div
                  className="mt-1 flex justify-between text-[11px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <span>
                    {useStreamAudio && streamDuration > 0
                      ? formatClock(streamTime)
                      : `Verse ${Math.min(currentVerseIdx + 1, totalVerses)}`}
                  </span>
                  <span>
                    {useStreamAudio && streamDuration > 0
                      ? `-${formatClock(streamDuration - streamTime)}`
                      : `${totalVerses} verses (${Math.round(pct)}%)`}
                  </span>
                </div>
              </div>

              {/* Current Verse Preview */}
              {!loadingBooks && activeVerses[currentVerseIdx] && (
                <p
                  className="mt-4 line-clamp-3 rounded-2xl border px-4 py-3 text-xs leading-relaxed"
                  style={{
                    fontFamily: langCfg.fontFamily,
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {activeVerses[currentVerseIdx]}
                </p>
              )}

              {/* Primary Transport Controls */}
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => stepChapter(-1, isPlaying)}
                  className="glass-btn flex h-11 w-11 items-center justify-center rounded-full"
                  aria-label="Previous chapter"
                >
                  <SkipBack className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (useStreamAudio && audioRef.current) {
                      audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 15);
                    } else {
                      const prev = Math.max(0, currentVerseIdx - 1);
                      setCurrentVerseIdx(prev);
                      verseIdxRef.current = prev;
                      if (isPlaying) {
                        window.speechSynthesis?.cancel();
                        speakFromVerse(prev);
                      }
                    }
                  }}
                  className="glass-btn flex h-10 w-10 items-center justify-center rounded-full"
                  aria-label="Rewind 15 seconds"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => (isPlaying ? stopAll() : startPlayback())}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-[#c82b1d] text-white shadow-[0_8px_24px_rgba(200,43,29,0.28)] active:scale-95"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause className="h-7 w-7" /> : <Play className="ml-0.5 h-7 w-7" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (useStreamAudio && audioRef.current) {
                      audioRef.current.currentTime = Math.min(
                        streamDuration || 0,
                        audioRef.current.currentTime + 15
                      );
                    } else {
                      const next = Math.min(totalVerses - 1, currentVerseIdx + 1);
                      setCurrentVerseIdx(next);
                      verseIdxRef.current = next;
                      if (isPlaying) {
                        window.speechSynthesis?.cancel();
                        speakFromVerse(next);
                      }
                    }
                  }}
                  className="glass-btn flex h-10 w-10 items-center justify-center rounded-full"
                  aria-label="Forward 15 seconds"
                >
                  <RotateCw className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => stepChapter(1, isPlaying)}
                  className="glass-btn flex h-11 w-11 items-center justify-center rounded-full"
                  aria-label="Next chapter"
                >
                  <SkipForward className="h-5 w-5" />
                </button>
              </div>

              {/* Speed, Sleep Timer, Auto-Next & Open Reader */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
                    setSpeed(next);
                    if (audioRef.current) audioRef.current.playbackRate = next;
                    if (IS_NATIVE_ANDROID) {
                      NativeBibleAudio.setRate({ rate: next }).catch(() => {});
                    }
                  }}
                  className="glass-btn rounded-full px-3 py-1.5 font-medium"
                >
                  Speed: {speed}x
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next =
                      SLEEP_OPTIONS[(SLEEP_OPTIONS.indexOf(sleepMinutes) + 1) % SLEEP_OPTIONS.length];
                    setSleepMinutes(next);
                  }}
                  className="glass-btn flex items-center gap-1 rounded-full px-3 py-1.5 font-medium"
                >
                  <Moon className="h-3 w-3" style={{ color: 'var(--accent-gold)' }} />
                  <span>{sleepMinutes ? `Sleep: ${sleepMinutes}m` : 'Sleep: Off'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAutoNext((v) => !v)}
                  className={`rounded-full border px-3 py-1.5 font-medium ${
                    autoNext ? 'glass-btn-active' : 'glass-btn opacity-65'
                  }`}
                >
                  Auto-Next: {autoNext ? 'On' : 'Off'}
                </button>

                {onOpenReader && (
                  <button
                    type="button"
                    onClick={() => {
                      stopAll();
                      onOpenReader(activeBook?.name || 'Genesis', chapter, bookId, langCode);
                    }}
                    className="glass-btn flex items-center gap-1 rounded-full px-3 py-1.5 font-medium"
                  >
                    <BookOpen className="h-3 w-3" style={{ color: 'var(--accent)' }} />
                    <span>Read Chapter</span>
                  </button>
                )}
              </div>

              {statusNote && (
                <p className="mt-4 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {statusNote}
                </p>
              )}

              {IS_NATIVE_ANDROID && voiceMissing && (
                <button
                  type="button"
                  onClick={() => NativeBibleAudio.openTtsSettings().catch(() => {})}
                  className="glass-btn mt-2 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium"
                  style={{ color: 'var(--accent)' }}
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span>Install {langCfg.nativeName} Voice</span>
                </button>
              )}

              {IS_NATIVE_ANDROID && (
                <p className="mt-2 text-[10px]" style={{ color: 'var(--accent-gold)' }}>
                  Native background audio &amp; lock-screen controls enabled
                </p>
              )}

              <p className="mt-5 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {langCfg.attribution}
              </p>
            </div>
          ) : (
            /* OT / NT 66-Book Browser */
            <div className="space-y-2" style={{ fontFamily: langCfg.fontFamily }}>
              {(tab === 'ot' ? otBooks : ntBooks).map((b) => {
                const bid = getBookCanonicalId(b);
                const chCount = getChaptersArray(b).length;
                const active = bid === bookId;
                return (
                  <div
                    key={bid}
                    className="rounded-2xl border p-3.5"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: active ? 'var(--btn-active-border)' : 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{b.name}</span>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {chCount} ch
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {Array.from({ length: chCount }, (_, i) => i + 1).map((chNum) => {
                        const done = Boolean(completedMap[`${langCode}:${bid}:${chNum}`]);
                        const cur = active && chNum === chapter;
                        return (
                          <button
                            key={chNum}
                            type="button"
                            onClick={() => {
                              stopAll();
                              setBookId(bid);
                              setChapter(chNum);
                              setCurrentVerseIdx(0);
                              verseIdxRef.current = 0;
                              setTab('player');
                            }}
                            className={`h-8 min-w-8 rounded-lg border px-2 text-xs font-medium ${
                              cur
                                ? 'bg-[#c82b1d] text-white border-[#c82b1d]'
                                : done
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600'
                                : 'glass-btn'
                            }`}
                          >
                            {chNum}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>

        {/* Language Picker */}
        {langOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center p-4 backdrop-blur-sm sm:items-center md:absolute"
            style={{ backgroundColor: 'var(--bg-backdrop)' }}
            onClick={() => setLangOpen(false)}
          >
            <div
              className="w-full max-w-sm rounded-[28px] border p-5 shadow-2xl"
              style={{
                backgroundColor: 'var(--bg-page)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-sacred text-lg">Audio Language</h3>
                <button type="button" onClick={() => setLangOpen(false)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2">
                {BIBLE_LANGUAGES.map((lang) => {
                  const locked = lang.isPremium && !proActive;
                  const active = lang.code === langCode;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleSelectLanguage(lang)}
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left ${
                        active ? 'glass-btn-active' : 'glass-btn'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-medium" style={{ fontFamily: lang.fontFamily }}>
                          {lang.nativeName}
                        </p>
                        <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {lang.englishName} · 66 books
                        </p>
                      </div>
                      {locked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[10px] font-semibold text-amber-600">
                          <Lock className="h-3 w-3" />
                          Premium
                        </span>
                      ) : !lang.isPremium ? (
                        <span className="rounded-full bg-emerald-500/12 px-2.5 py-1 text-[10px] font-medium text-emerald-600">
                          Free
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
