import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Check,
  ChevronLeft,
  Copy,
  Cross,
  Globe,
  Heart,
  Lock,
  Pause,
  Play,
  Plus,
  Search,
  Share2,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import {
  PRAYER_CATEGORIES,
  PRAYER_LANGUAGES,
  PRAYER_LIBRARY,
  VOICE_PERSONALITIES,
  getDailyPrayer,
} from '../data/prayerLibrary';

const BibleAudio = registerPlugin('BibleAudio');

function isNativeAndroid() {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

const STORAGE_KEYS = {
  lang: 'pml_prayer_lang_v1',
  favorites: 'pml_prayer_favorites_v1',
  recent: 'pml_prayer_recent_v1',
  requests: 'pml_prayer_requests_v1',
  voicePrefs: 'pml_prayer_voice_prefs_v1',
  reminder: 'pml_prayer_reminder_v1',
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

export default function PrayView({
  onClose,
  portraitSrc = '/jesus.png',
  appTitle = 'Praise My Lord',
  glowStyle,
  isCustomImage = false,
  proActive = false,
  onOpenPaywall,
}) {
  const [prayerLang, setPrayerLang] = useState(() => readJson(STORAGE_KEYS.lang, 'en'));
  const [activeCategory, setActiveCategory] = useState('all'); // 'all' | 'favorites' | 'recent' | 'personal' | categoryId
  const [search, setSearch] = useState('');
  const [selectedPrayer, setSelectedPrayer] = useState(null);
  const [fontSize, setFontSize] = useState(18);
  const [copied, setCopied] = useState(false);

  // Favorites, history, personal requests
  const [favorites, setFavorites] = useState(() => readJson(STORAGE_KEYS.favorites, []));
  const [recentIds, setRecentIds] = useState(() => readJson(STORAGE_KEYS.recent, []));
  const [requests, setRequests] = useState(() => readJson(STORAGE_KEYS.requests, []));
  const [newRequestText, setNewRequestText] = useState('');

  // Audio narration (Web Speech API)
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voicePrefs, setVoicePrefs] = useState(() =>
    readJson(STORAGE_KEYS.voicePrefs, { personality: 'peaceful_male', rate: 0.9, pitch: 0.95 })
  );
  const [speechNotice, setSpeechNotice] = useState('');

  // Daily reminder preference
  const [reminder, setReminder] = useState(() =>
    readJson(STORAGE_KEYS.reminder, { enabled: false, time: '07:00' })
  );

  const dailyPrayer = useMemo(() => getDailyPrayer(), []);

  useEffect(() => {
    let sub = null;
    if (isNativeAndroid()) {
      BibleAudio.addListener('stateChanged', (evt) => {
        if (evt?.state === 'playing') {
          setIsSpeaking(true);
          setSpeechNotice('');
        } else if (evt?.state === 'paused' || evt?.state === 'stopped' || evt?.state === 'completed') {
          setIsSpeaking(false);
        } else if (evt?.state === 'error' || evt?.state === 'voice_unavailable') {
          setIsSpeaking(false);
          setSpeechNotice(
            evt?.message ||
              'Install the selected language voice in Android Text-to-Speech settings to play.'
          );
        }
      })
        .then((handle) => {
          sub = handle;
        })
        .catch(() => {});
    }
    return () => {
      if (sub?.remove) sub.remove();
      if (isNativeAndroid()) {
        BibleAudio.stop().catch(() => {});
      } else if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeech = () => {
    if (isNativeAndroid()) {
      BibleAudio.stop().catch(() => {});
    } else if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const hasTranslation = (prayer, lang = prayerLang) => {
    if (!prayer) return false;
    return lang === 'en' || Boolean(prayer.translations?.[lang]);
  };

  const getPrayerBody = (prayer) => {
    if (!prayer) return '';
    if (prayerLang !== 'en' && prayer.translations?.[prayerLang]) {
      return prayer.translations[prayerLang];
    }
    return prayer.text;
  };

  const handleOpenPrayer = (prayer) => {
    stopSpeech();
    setSpeechNotice('');
    setSelectedPrayer(prayer);
    setRecentIds((prev) => {
      const next = [prayer.id, ...prev.filter((id) => id !== prayer.id)].slice(0, 12);
      writeJson(STORAGE_KEYS.recent, next);
      return next;
    });
  };

  const toggleFavorite = (id) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      writeJson(STORAGE_KEYS.favorites, next);
      return next;
    });
  };

  const handleToggleSpeech = async () => {
    if (!selectedPrayer) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    setSpeechNotice('');
    const effectiveLang = hasTranslation(selectedPrayer, prayerLang) ? prayerLang : 'en';
    const langCfg = PRAYER_LANGUAGES.find((l) => l.code === effectiveLang) || PRAYER_LANGUAGES[0];
    const body = getPrayerBody(selectedPrayer);
    const rate = proActive ? voicePrefs.rate : 0.9;

    // 1. Native Android TTS Foreground Service (works reliably on real Android APKs)
    if (isNativeAndroid()) {
      try {
        const avail = await BibleAudio.checkVoiceAvailability({ langCode: effectiveLang });
        if (!avail?.available) {
          setSpeechNotice(
            `No ${langCfg.nativeName} voice installed on this device. Install it in Android Text-to-Speech settings to listen.`
          );
          return;
        }
        const paragraphs = body
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);
        await BibleAudio.startChapter({
          title: selectedPrayer.title,
          subtitle: appTitle || 'Praise My Lord',
          langCode: effectiveLang,
          verses: paragraphs.length > 0 ? paragraphs : [body],
          startVerseIndex: 0,
          rate,
        });
        setIsSpeaking(true);
      } catch {
        setSpeechNotice('Unable to start prayer audio on this device.');
      }
      return;
    }

    // 2. Web / PWA fallback (Web Speech API)
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      setSpeechNotice('Voice narration is not supported on this device.');
      return;
    }
    const utt = new SpeechSynthesisUtterance(body);
    utt.lang = langCfg.speechLang;
    utt.rate = rate;
    utt.pitch = proActive ? voicePrefs.pitch : 0.95;

    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find((v) =>
      v.lang?.toLowerCase().startsWith(effectiveLang.toLowerCase())
    );
    if (matched) {
      utt.voice = matched;
    } else if (effectiveLang !== 'en') {
      setSpeechNotice(`No native ${langCfg.nativeName} voice installed on this device yet.`);
    }

    utt.onend = () => setIsSpeaking(false);
    utt.onerror = () => {
      setIsSpeaking(false);
      setSpeechNotice('Audio playback stopped.');
    };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utt);
    setIsSpeaking(true);
  };

  const handleCopy = async () => {
    if (!selectedPrayer) return;
    const text = `${selectedPrayer.title}\n\n${getPrayerBody(selectedPrayer)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore
    }
  };

  const handleShare = async () => {
    if (!selectedPrayer) return;
    const text = `${selectedPrayer.title}\n\n${getPrayerBody(selectedPrayer)}\n\n— Praise My Lord`;
    if (navigator.share) {
      try {
        await navigator.share({ title: selectedPrayer.title, text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopy();
  };

  const handleAddRequest = (e) => {
    e.preventDefault();
    const trimmed = newRequestText.trim();
    if (!trimmed) return;
    const next = [
      { id: Date.now().toString(), text: trimmed, createdAt: new Date().toISOString() },
      ...requests,
    ];
    setRequests(next);
    writeJson(STORAGE_KEYS.requests, next);
    setNewRequestText('');
  };

  const handleRemoveRequest = (id) => {
    const next = requests.filter((r) => r.id !== id);
    setRequests(next);
    writeJson(STORAGE_KEYS.requests, next);
  };

  const filteredPrayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = PRAYER_LIBRARY;
    if (activeCategory === 'favorites') {
      list = list.filter((p) => favorites.includes(p.id));
    } else if (activeCategory === 'recent') {
      list = recentIds.map((id) => list.find((p) => p.id === id)).filter(Boolean);
    } else if (activeCategory !== 'all' && activeCategory !== 'personal') {
      list = list.filter((p) => p.categoryId === activeCategory);
    }
    if (q) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.text.toLowerCase().includes(q) ||
          (p.translations?.[prayerLang] || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [activeCategory, search, favorites, recentIds, prayerLang]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center md:p-6 md:backdrop-blur-md"
      style={{ backgroundColor: 'var(--bg-backdrop)' }}
    >
      <div
        className="relative flex h-full w-full flex-col overflow-hidden md:h-[min(86vh,820px)] md:max-w-[940px] md:flex-row md:rounded-[32px] md:border"
        style={{ backgroundColor: 'var(--bg-page)', borderColor: 'var(--border-subtle)' }}
      >
        {/* Desktop side portrait */}
        <div
          className="relative hidden w-[34%] shrink-0 overflow-hidden border-r md:flex md:items-end md:justify-center"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="halo-glow opacity-55" style={{ top: '44%', ...glowStyle }} />
          <img
            src={portraitSrc}
            alt="Jesus Christ"
            className={`relative z-10 max-w-full select-none ${
              isCustomImage ? 'h-[82%] rounded-2xl object-contain self-center' : 'h-full object-contain object-bottom'
            }`}
            draggable={false}
          />
          <div className="portrait-vignette pointer-events-none absolute inset-0 z-20" />
        </div>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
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
                if (selectedPrayer) {
                  stopSpeech();
                  setSelectedPrayer(null);
                } else {
                  onClose();
                }
              }}
              className="glass-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              style={{ color: 'var(--text-primary)' }}
              aria-label="Back"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-2">
              <Cross className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <span className="truncate font-sacred text-lg">
                {selectedPrayer ? selectedPrayer.title : 'Prayer Library'}
              </span>
            </div>

            {/* Independent Prayer Language Selector */}
            <div className="flex shrink-0 items-center gap-1.5">
              <select
                value={prayerLang}
                onChange={(e) => {
                  const next = e.target.value;
                  setPrayerLang(next);
                  writeJson(STORAGE_KEYS.lang, next);
                  stopSpeech();
                }}
                aria-label="Prayer language"
                className="rounded-full border px-2.5 py-1.5 text-[11px] font-medium outline-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {PRAYER_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName}
                  </option>
                ))}
              </select>
            </div>
          </header>

          {selectedPrayer ? (
            /* Distraction-Free Prayer Reading View */
            <main
              className="quiet-scroll flex-1 overflow-y-auto px-5 py-5"
              style={{ paddingBottom: 'calc(var(--safe-bottom) + 2rem)' }}
            >
              <div
                className="mx-auto max-w-lg rounded-3xl border p-6"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="mb-4 flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-medium uppercase tracking-widest"
                    style={{ color: 'var(--accent-gold)' }}
                  >
                    {PRAYER_CATEGORIES.find((c) => c.id === selectedPrayer.categoryId)?.name || 'Prayer'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFontSize((s) => Math.max(15, s - 2))}
                      className="rounded-full border px-2.5 py-1 text-[11px]"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      A-
                    </button>
                    <button
                      type="button"
                      onClick={() => setFontSize((s) => Math.min(26, s + 2))}
                      className="rounded-full border px-2.5 py-1 text-[11px]"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      A+
                    </button>
                  </div>
                </div>

                {prayerLang !== 'en' && !hasTranslation(selectedPrayer, prayerLang) && (
                  <p
                    className="mb-4 rounded-xl border px-3 py-2 text-[11px]"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--accent-gold)',
                    }}
                  >
                    Showing English ·{' '}
                    {PRAYER_LANGUAGES.find((l) => l.code === prayerLang)?.nativeName} translation
                    coming soon.
                  </p>
                )}

                <div
                  className="font-sacred whitespace-pre-line"
                  style={{ fontSize: `${fontSize}px`, lineHeight: 1.85, color: 'var(--text-primary)' }}
                >
                  {getPrayerBody(selectedPrayer)}
                </div>

                {/* Audio Narration & Voice Settings */}
                <div
                  className="mt-6 flex flex-wrap items-center gap-2 border-t pt-4"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <button
                    type="button"
                    onClick={handleToggleSpeech}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#c82b1d] px-4 py-2.5 text-xs font-semibold text-white"
                  >
                    {isSpeaking ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    <span>{isSpeaking ? 'Pause' : 'Listen'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!proActive) {
                        onOpenPaywall?.();
                      } else {
                        setVoiceOpen(true);
                      }
                    }}
                    className="glass-btn flex items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-medium"
                    title="Premium Voice Customization"
                  >
                    {!proActive && <Lock className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold)' }} />}
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Voice</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleFavorite(selectedPrayer.id)}
                    className="glass-btn flex h-10 w-10 items-center justify-center rounded-2xl"
                    aria-label="Favorite"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        favorites.includes(selectedPrayer.id) ? 'fill-[#c82b1d] text-[#c82b1d]' : ''
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="glass-btn flex h-10 w-10 items-center justify-center rounded-2xl"
                    aria-label="Copy"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    className="glass-btn flex h-10 w-10 items-center justify-center rounded-2xl"
                    aria-label="Share"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                </div>

                {speechNotice && (
                  <p className="mt-2.5 text-center text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {speechNotice}
                  </p>
                )}

                <p className="mt-4 text-center text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  Devotional prayer for personal reflection · Seek medical care for health concerns.
                </p>
              </div>
            </main>
          ) : (
            /* Prayer Library Browse View */
            <>
              <div className="space-y-2.5 px-4 pt-3 pb-2">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search prayers..."
                    className="w-full rounded-2xl border py-2 pl-9 pr-9 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Category pills */}
                <div className="quiet-scroll flex gap-1.5 overflow-x-auto pb-1">
                  {[
                    { id: 'all', name: 'All' },
                    { id: 'favorites', name: 'Favorites' },
                    { id: 'recent', name: 'Recent' },
                    { id: 'personal', name: 'My Requests' },
                    ...PRAYER_CATEGORIES,
                  ].map((cat) => {
                    const active = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[11px] font-medium transition ${
                          active ? 'glass-btn-active font-semibold' : ''
                        }`}
                        style={{
                          borderColor: active ? 'var(--btn-active-border)' : 'var(--border-subtle)',
                          backgroundColor: active ? undefined : 'var(--bg-surface)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <main
                className="quiet-scroll flex-1 overflow-y-auto px-4 pb-6"
                style={{ paddingBottom: 'calc(var(--safe-bottom) + 2rem)' }}
              >
                {activeCategory === 'personal' ? (
                  <div className="space-y-3 pt-2">
                    <form onSubmit={handleAddRequest} className="flex gap-2">
                      <input
                        type="text"
                        value={newRequestText}
                        onChange={(e) => setNewRequestText(e.target.value)}
                        placeholder="Add a private prayer request..."
                        className="flex-1 rounded-2xl border px-3.5 py-2.5 text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      />
                      <button
                        type="submit"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#c82b1d] text-white"
                        aria-label="Add request"
                      >
                        <Plus className="h-5 w-5" />
                      </button>
                    </form>
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Private requests stay only on this device.
                    </p>
                    {requests.length === 0 ? (
                      <p
                        className="rounded-2xl border p-6 text-center text-xs"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                      >
                        No personal prayer requests yet.
                      </p>
                    ) : (
                      requests.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-start gap-3 rounded-2xl border p-3.5"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          <p className="flex-1 text-sm">{r.text}</p>
                          <button
                            type="button"
                            onClick={() => handleRemoveRequest(r.id)}
                            className="opacity-50 hover:opacity-100"
                            aria-label="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-1">
                    {/* Daily Prayer Card */}
                    {activeCategory === 'all' && !search && (
                      <button
                        type="button"
                        onClick={() => handleOpenPrayer(dailyPrayer)}
                        className="w-full rounded-3xl border p-4 text-left"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--accent-gold)',
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="text-[10px] font-semibold uppercase tracking-widest"
                            style={{ color: 'var(--accent-gold)' }}
                          >
                            Daily Prayer
                          </span>
                          <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            {appTitle}
                          </span>
                        </div>
                        <p className="font-sacred mt-1 text-lg">{dailyPrayer.title}</p>
                        <p
                          className="mt-1 line-clamp-2 text-xs"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {getPrayerBody(dailyPrayer)}
                        </p>
                      </button>
                    )}

                    {/* Daily Reminder Compact Row */}
                    {activeCategory === 'all' && !search && (
                      <div
                        className="flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <Bell className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
                          <span>Daily Reminder</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="time"
                            value={reminder.time}
                            onChange={(e) => {
                              const next = { ...reminder, time: e.target.value };
                              setReminder(next);
                              writeJson(STORAGE_KEYS.reminder, next);
                            }}
                            className="rounded-lg border px-1.5 py-0.5 text-[11px] outline-none"
                            style={{
                              backgroundColor: 'var(--bg-input)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = { ...reminder, enabled: !reminder.enabled };
                              setReminder(next);
                              writeJson(STORAGE_KEYS.reminder, next);
                            }}
                            className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
                              reminder.enabled ? 'bg-[#c82b1d] text-white' : 'opacity-60'
                            }`}
                          >
                            {reminder.enabled ? 'On' : 'Off'}
                          </button>
                        </div>
                      </div>
                    )}

                    {filteredPrayers.length === 0 ? (
                      <p
                        className="rounded-2xl border p-6 text-center text-xs"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                      >
                        No prayers found.
                      </p>
                    ) : (
                      filteredPrayers.map((p) => {
                        const isFav = favorites.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleOpenPrayer(p)}
                            className="flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition active:scale-[0.99]"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="font-sacred text-base">{p.title}</p>
                              <p
                                className="mt-0.5 text-[11px]"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {PRAYER_CATEGORIES.find((c) => c.id === p.categoryId)?.name}
                              </p>
                            </div>
                            {isFav && <Heart className="mt-1 h-4 w-4 shrink-0 fill-[#c82b1d] text-[#c82b1d]" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </main>
            </>
          )}
        </div>
      </div>

      {/* Premium Voice Customization Modal */}
      {voiceOpen && proActive && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-4 backdrop-blur-sm sm:items-center"
          style={{ backgroundColor: 'var(--bg-backdrop)' }}
          onClick={() => setVoiceOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-[28px] border p-5 shadow-xl"
            style={{
              backgroundColor: 'var(--bg-page)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
                <h3 className="font-sacred text-lg">Voice Preferences</h3>
              </div>
              <button type="button" onClick={() => setVoiceOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              {VOICE_PERSONALITIES.map((vp) => {
                const active = voicePrefs.personality === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => {
                      const next = { personality: vp.id, rate: vp.rate, pitch: vp.pitch };
                      setVoicePrefs(next);
                      writeJson(STORAGE_KEYS.voicePrefs, next);
                    }}
                    className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left text-xs ${
                      active ? 'glass-btn-active font-semibold' : ''
                    }`}
                    style={{
                      borderColor: active ? 'var(--btn-active-border)' : 'var(--border-subtle)',
                      backgroundColor: active ? undefined : 'var(--bg-surface)',
                    }}
                  >
                    <div>
                      <p>{vp.label}</p>
                      <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {vp.desc}
                      </p>
                    </div>
                    {active && <Check className="h-4 w-4" style={{ color: 'var(--accent)' }} />}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <label className="flex justify-between">
                <span>Speed</span>
                <span>{voicePrefs.rate.toFixed(2)}x</span>
              </label>
              <input
                type="range"
                min="0.7"
                max="1.2"
                step="0.02"
                value={voicePrefs.rate}
                onChange={(e) => {
                  const next = { ...voicePrefs, rate: Number(e.target.value) };
                  setVoicePrefs(next);
                  writeJson(STORAGE_KEYS.voicePrefs, next);
                }}
                className="w-full"
              />
            </div>

            <button
              type="button"
              onClick={() => setVoiceOpen(false)}
              className="mt-5 w-full rounded-2xl bg-[#c82b1d] py-3 text-sm font-semibold text-white"
            >
              Save Voice
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
