import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Clock,
  Cross,
  Download,
  FileAudio,
  Headphones,
  ImagePlus,
  ListMusic,
  Lock,
  Monitor,
  Moon,
  Music,
  Pause,
  Pencil,
  Sun,
  User,
} from 'lucide-react';
import { FALLBACK_BIBLE } from './data/fallbackBible';
import {
  loadBibleLanguage,
  loadBookmarks,
  loadCachedProfile,
  loadFontSize,
  loadLastRead,
  loadRedLetter,
  loadShowHailMary,
  saveBibleLanguage,
  saveBookmarks,
  saveCachedProfile,
  saveFontSize,
  saveLastRead,
  saveRedLetter,
  saveShowHailMary,
} from './utils/storage';
import { getBookCanonicalId, getLanguageConfig } from './data/bibleLanguages';
import { loadBibleTranslation } from './lib/bibleStore';
import { deleteMediaBlob, loadMediaBlob, saveMediaBlob } from './utils/mediaStore';
import {
  DEFAULT_GLOW_COLOR,
  DEFAULT_TITLE,
  fetchOrCreateProfile,
  initNativeAuthListener,
  isProActive,
  supabase,
  updateProfileCustomization,
} from './lib/supabase';
import PrayView from './components/PrayView';
import BibleView from './components/BibleView';
import BookmarksView from './components/BookmarksView';
import TimerView from './components/TimerView';
import AuthModal from './components/AuthModal';
import PaywallModal from './components/PaywallModal';
import AccountModal from './components/AccountModal';
import EditNameModal from './components/EditNameModal';
import LegalModal from './components/LegalModal';
import WelcomeScreen from './components/WelcomeScreen';
import UpdateModal from './components/UpdateModal';
import MusicView from './components/MusicView';
import SubscriptionModal from './components/SubscriptionModal';
import BibleAudioView from './components/BibleAudioView';
import { APP_VERSION, checkForAppUpdate } from './lib/appUpdate';
import { useTheme } from './lib/theme';

function formatShortTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function hexToRgba(hex, alpha) {
  const clean = (hex || DEFAULT_GLOW_COLOR).replace('#', '');
  if (clean.length !== 6) return `rgba(232, 184, 108, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function App() {
  const { isDark, themeMode, setThemeMode } = useTheme();
  const [activeView, setActiveView] = useState(null); // null | 'pray' | 'bible' | 'bookmarks' | 'timer'
  const [activeModal, setActiveModal] = useState(null); // null | 'auth' | 'paywall' | 'account' | 'editName' | 'privacy' | 'terms' | 'songs' | 'subscription'
  const [verifyState, setVerifyState] = useState(null);
  const [authReason, setAuthReason] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const [refreshingProfile, setRefreshingProfile] = useState(false);

  // Self-update checker state (direct APK via GitHub Releases)
  const [updateInfo, setUpdateInfo] = useState(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateNotice, setUpdateNotice] = useState('');

  // PWA install prompt (shown only on mobile browsers that support it)
  const [installPrompt, setInstallPrompt] = useState(null);

  // Supabase Auth + Profile state
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [profile, setProfile] = useState(() => loadCachedProfile());

  // Custom media Object URLs (only active when signed in & proActive)
  const [customImageUrl, setCustomImageUrl] = useState(null);
  const [customAudioUrl, setCustomAudioUrl] = useState(null);
  const imageInputRef = useRef(null);
  const audioInputRef = useRef(null);

  // Multilingual Bible dataset (English free; 5 Indian languages Premium-gated)
  const [bibleLanguage, setBibleLanguage] = useState(() => loadBibleLanguage());
  const [books, setBooks] = useState(FALLBACK_BIBLE);
  const [bibleSource, setBibleSource] = useState('fallback');
  const [bibleError, setBibleError] = useState('');
  const [loadingBible, setLoadingBible] = useState(true);

  // Persisted reading state (always preserved even if Pro expires)
  const [lastRead, setLastRead] = useState(() => loadLastRead());
  const [highlightVerse, setHighlightVerse] = useState(null);
  const [bookmarks, setBookmarks] = useState(() => loadBookmarks());
  const [fontSize, setFontSize] = useState(() => loadFontSize());
  const [redLetter, setRedLetter] = useState(() => loadRedLetter());
  const [showHailMary, setShowHailMary] = useState(() => loadShowHailMary());

  // Hymn & Bell audio
  const hymnRef = useRef(null);
  const bellRef = useRef(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // Silent prayer timer state
  const [selectedMinutes, setSelectedMinutes] = useState(5);
  const [remainingSeconds, setRemainingSeconds] = useState(5 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);

  const proActive = useMemo(() => {
    if (!user) return false;
    return isProActive(profile);
  }, [user, profile]);

  const displayTitle =
    proActive && profile?.custom_title ? profile.custom_title : DEFAULT_TITLE;
  const displayGlow =
    proActive && profile?.glow_color ? profile.glow_color : DEFAULT_GLOW_COLOR;
  const isCustomImage = Boolean(proActive && customImageUrl);
  const displayPortrait = isCustomImage
    ? customImageUrl
    : isDark
    ? '/jesus-dark.png'
    : '/jesus.png';
  const displayAudio = proActive && customAudioUrl ? customAudioUrl : '/hymn.mp3';

  const glowStyle = useMemo(
    () => ({
      background: `radial-gradient(circle, ${hexToRgba(displayGlow, 0.28)} 0%, ${hexToRgba(
        displayGlow,
        0.10
      )} 42%, rgba(255, 255, 255, 0) 74%)`,
    }),
    [displayGlow]
  );

  // Sync Supabase Auth session, native deep-link OAuth callbacks & profile
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    let mounted = true;

    const loadSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!mounted) return;
        const currentUser = session?.user || null;
        setUser(currentUser);
        if (currentUser) {
          try {
            const prof = await fetchOrCreateProfile(currentUser);
            if (mounted && prof) {
              setProfile(prof);
              saveCachedProfile(prof);
            }
          } catch {
            // Offline or table not ready — keep cached profile
          }
        } else {
          setProfile(null);
          saveCachedProfile(null);
        }
      } finally {
        if (mounted) setAuthLoading(false);
      }
    };

    loadSession();

    const cleanupNativeAuth = initNativeAuthListener(
      async (session) => {
        if (!mounted) return;
        const nextUser = session?.user || null;
        setUser(nextUser);
        setAuthLoading(false);
        if (nextUser) {
          try {
            const prof = await fetchOrCreateProfile(nextUser);
            if (mounted && prof) {
              setProfile(prof);
              saveCachedProfile(prof);
            }
          } catch {
            // Ignore offline errors
          }
        }
      },
      (result) => {
        if (mounted) setVerifyState(result);
      }
    );

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      const nextUser = session?.user || null;
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        try {
          const prof = await fetchOrCreateProfile(nextUser);
          if (mounted && prof) {
            setProfile(prof);
            saveCachedProfile(prof);
          }
        } catch {
          // Ignore offline errors
        }
      } else {
        setProfile(null);
        saveCachedProfile(null);
      }
    });

    return () => {
      mounted = false;
      cleanupNativeAuth();
      subscription?.unsubscribe();
    };
  }, []);

  // Load saved custom Pro media blobs from IndexedDB
  useEffect(() => {
    let activeImg = null;
    let activeAud = null;
    let cancelled = false;

    const hydrate = async () => {
      const [imgBlob, audBlob] = await Promise.all([
        loadMediaBlob('custom_image'),
        loadMediaBlob('custom_audio'),
      ]);
      if (cancelled) return;
      if (imgBlob) {
        activeImg = URL.createObjectURL(imgBlob);
        setCustomImageUrl(activeImg);
      }
      if (audBlob) {
        activeAud = URL.createObjectURL(audBlob);
        setCustomAudioUrl(activeAud);
      }
    };
    hydrate();

    return () => {
      cancelled = true;
      if (activeImg) URL.revokeObjectURL(activeImg);
      if (activeAud) URL.revokeObjectURL(activeAud);
    };
  }, []);

  // Reload audio element gracefully if active audio source changes
  useEffect(() => {
    const el = hymnRef.current;
    if (!el) return;
    el.load();
    if (isPlayingAudio) {
      el.play().catch(() => setIsPlayingAudio(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayAudio]);

  // Load active Bible translation (English free; Premium languages strictly require proActive)
  const effectiveBibleLanguage = useMemo(() => {
    const cfg = getLanguageConfig(bibleLanguage);
    if (cfg.isPremium && !proActive) return 'en';
    return cfg.code;
  }, [bibleLanguage, proActive]);

  useEffect(() => {
    let cancelled = false;
    setLoadingBible(true);
    setBibleError('');

    loadBibleTranslation(effectiveBibleLanguage, { hasPremiumAccess: proActive })
      .then(({ books: loadedBooks, source }) => {
        if (!cancelled) {
          setBooks(loadedBooks);
          setBibleSource(source);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (effectiveBibleLanguage === 'en') {
            setBooks(FALLBACK_BIBLE);
            setBibleSource('fallback');
          } else {
            setBibleError(err?.message || 'Unable to load translation.');
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingBible(false);
      });

    return () => {
      cancelled = true;
    };
  }, [effectiveBibleLanguage, proActive]);

  const handleSelectBibleLanguage = useCallback(
    (code) => {
      const cfg = getLanguageConfig(code);
      if (cfg.isPremium && !proActive) {
        setStatusNotice('');
        setActiveModal('paywall');
        return;
      }
      setBibleLanguage(cfg.code);
      saveBibleLanguage(cfg.code);
    },
    [proActive]
  );

  // Quietly check for a newer Android APK once on launch (only when online)
  useEffect(() => {
    let cancelled = false;
    checkForAppUpdate().then((info) => {
      if (!cancelled && info) {
        setUpdateInfo(info);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleManualUpdateCheck = useCallback(async () => {
    setCheckingUpdate(true);
    setUpdateNotice('');
    try {
      const info = await checkForAppUpdate();
      if (info) {
        setActiveModal(null);
        setUpdateInfo(info);
      } else {
        setUpdateNotice(
          typeof navigator !== 'undefined' && navigator.onLine === false
            ? 'Offline — try again when connected.'
            : `You are up to date (v${APP_VERSION}).`
        );
      }
    } finally {
      setCheckingUpdate(false);
    }
  }, []);

  // Capture Android/mobile PWA beforeinstallprompt event
  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const handleInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstallApp = useCallback(async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } finally {
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  // Countdown tick
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setTimerRunning(false);
          setTimerFinished(true);
          if (bellRef.current) {
            bellRef.current.currentTime = 0;
            bellRef.current.play().catch(() => {});
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const requireProAccess = useCallback(
    (featureLabel, onAllowed) => {
      if (!user) {
        setAuthReason(`Sign in to unlock ${featureLabel} with Pro Customization.`);
        setActiveModal('auth');
        return;
      }
      if (!proActive) {
        setStatusNotice('');
        setActiveModal('paywall');
        return;
      }
      onAllowed();
    },
    [user, proActive]
  );

  const handleRefreshSubscription = useCallback(async () => {
    if (!user || !supabase) return;
    setRefreshingProfile(true);
    setStatusNotice('');
    try {
      const fresh = await fetchOrCreateProfile(user);
      if (fresh) {
        setProfile(fresh);
        saveCachedProfile(fresh);
        if (isProActive(fresh)) {
          setStatusNotice('Pro is now active! Customization unlocked.');
          window.setTimeout(() => setActiveModal(null), 900);
        } else {
          setStatusNotice('Still on Free tier. Complete payment and try again.');
        }
      }
    } catch {
      setStatusNotice('Could not reach Supabase right now. Check your connection.');
    } finally {
      setRefreshingProfile(false);
    }
  }, [user]);

  const handleImageUpload = useCallback(async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await saveMediaBlob('custom_image', file);
    setCustomImageUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  }, []);

  const handleAudioUpload = useCallback(async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await saveMediaBlob('custom_audio', file);
    setCustomAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  }, []);

  const handleSaveCustomization = useCallback(
    async ({ custom_title, glow_color }) => {
      const updated = {
        ...(profile || {}),
        custom_title,
        glow_color,
      };
      setProfile(updated);
      saveCachedProfile(updated);
      if (user && supabase) {
        try {
          const remote = await updateProfileCustomization(user.id, {
            custom_title,
            glow_color,
          });
          if (remote) {
            setProfile(remote);
            saveCachedProfile(remote);
          }
        } catch {
          // Keep local update until next sync
        }
      }
    },
    [profile, user]
  );

  const handleResetCustomizations = useCallback(async () => {
    await Promise.all([
      deleteMediaBlob('custom_image'),
      deleteMediaBlob('custom_audio'),
    ]);
    setCustomImageUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setCustomAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    await handleSaveCustomization({
      custom_title: DEFAULT_TITLE,
      glow_color: DEFAULT_GLOW_COLOR,
    });
  }, [handleSaveCustomization]);

  const handleSignOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setUser(null);
    setProfile(null);
    saveCachedProfile(null);
    setActiveModal(null);
  }, []);

  const handleToggleAudio = useCallback(() => {
    const el = hymnRef.current;
    if (!el) return;
    if (isPlayingAudio) {
      el.pause();
      setIsPlayingAudio(false);
    } else {
      el.play()
        .then(() => setIsPlayingAudio(true))
        .catch(() => setIsPlayingAudio(false));
    }
  }, [isPlayingAudio]);

  const handleRingBell = useCallback(() => {
    if (!bellRef.current) return;
    bellRef.current.currentTime = 0;
    bellRef.current.play().catch(() => {});
  }, []);

  const handleNavigateBible = useCallback((book, chapter, verse = null, bookId = null) => {
    const resolvedId = bookId || getBookCanonicalId({ name: book });
    const next = { book, bookId: resolvedId, chapter, verse: null };
    setLastRead(next);
    saveLastRead(next);
    setHighlightVerse(verse);
  }, []);

  const handleJumpToBookmark = useCallback((book, chapter, verse, bookId = null) => {
    const resolvedId = bookId || getBookCanonicalId({ name: book });
    const next = { book, bookId: resolvedId, chapter, verse: null };
    setLastRead(next);
    saveLastRead(next);
    setHighlightVerse(verse);
    setActiveView('bible');
  }, []);

  const handleToggleBookmark = useCallback((item) => {
    setBookmarks((prev) => {
      const exists = prev.some(
        (b) => b.book === item.book && b.chapter === item.chapter && b.verse === item.verse
      );
      const next = exists
        ? prev.filter(
            (b) => !(b.book === item.book && b.chapter === item.chapter && b.verse === item.verse)
          )
        : [item, ...prev];
      saveBookmarks(next);
      return next;
    });
  }, []);

  const handleChangeFontSize = useCallback((size) => {
    setFontSize(size);
    saveFontSize(size);
  }, []);

  const handleToggleRedLetter = useCallback(() => {
    setRedLetter((prev) => {
      const next = !prev;
      saveRedLetter(next);
      return next;
    });
  }, []);

  const handleToggleHailMary = useCallback(() => {
    setShowHailMary((prev) => {
      const next = !prev;
      saveShowHailMary(next);
      return next;
    });
  }, []);

  const handleSelectMinutes = useCallback((min) => {
    setTimerRunning(false);
    setTimerFinished(false);
    setSelectedMinutes(min);
    setRemainingSeconds(min * 60);
  }, []);

  const handleToggleTimer = useCallback(() => {
    if (remainingSeconds === 0) {
      setRemainingSeconds(selectedMinutes * 60);
      setTimerFinished(false);
      setTimerRunning(true);
      return;
    }
    setTimerFinished(false);
    setTimerRunning((prev) => !prev);
  }, [remainingSeconds, selectedMinutes]);

  const handleResetTimer = useCallback(() => {
    setTimerRunning(false);
    setTimerFinished(false);
    setRemainingSeconds(selectedMinutes * 60);
  }, [selectedMinutes]);

  // Minimal loading screen matching active theme while checking Supabase auth session
  if (authLoading) {
    return (
      <div
        className="flex h-[100dvh] w-full items-center justify-center"
        style={{ backgroundColor: 'var(--bg-page)' }}
      >
        <img
          src={isDark ? '/jesus-dark.png' : '/logo.png'}
          alt="Praise My Lord"
          className={`h-auto w-40 animate-pulse object-contain select-none ${
            isDark ? 'rounded-2xl' : 'mix-blend-multiply'
          }`}
          draggable={false}
        />
      </div>
    );
  }

  // Mandatory Sign-In Gate: show Welcome & Sign-In screen before prayer screen
  if (!user) {
    return (
      <>
        <WelcomeScreen
          onOpenLegal={(type) => setActiveModal(type)}
          verifyState={verifyState}
          onClearVerify={() => setVerifyState(null)}
        />
        {(activeModal === 'privacy' || activeModal === 'terms') && (
          <LegalModal
            type={activeModal}
            onClose={() => setActiveModal(null)}
            onSwitch={(next) => setActiveModal(next)}
          />
        )}
      </>
    );
  }

  const cycleTheme = () => {
    const order = ['system', 'light', 'dark'];
    setThemeMode(order[(order.indexOf(themeMode) + 1) % order.length]);
  };

  return (
    <div
      className="relative flex h-[100dvh] w-full items-center justify-center overflow-hidden transition-colors"
      style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}
    >
      {/* Persistent audio elements */}
      <audio ref={hymnRef} src={displayAudio} loop preload="auto" />
      <audio ref={bellRef} src="/bell.mp3" preload="auto" />

      {/* Hidden Pro file inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageUpload}
      />
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/mpeg,audio/mp3,audio/*"
        className="hidden"
        onChange={handleAudioUpload}
      />

      {/* Responsive Sanctuary Frame */}
      <div
        className="relative flex h-full w-full flex-col overflow-hidden transition-colors md:h-[min(92dvh,860px)] md:max-w-[480px] md:rounded-[36px] md:border md:shadow-[0_20px_70px_rgba(0,0,0,0.22)]"
        style={{ backgroundColor: 'var(--bg-page)', borderColor: 'var(--border-subtle)' }}
      >
        {/* Top bar: Praise my Lord logo/title (left) + Theme switcher + mobile Install App + Account pill */}
        <header
          className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-4 md:pt-4"
          style={{ paddingTop: 'calc(var(--safe-top) + 0.65rem)' }}
        >
          <div className="flex min-w-0 items-center gap-2">
            {isDark ? (
              <span className="font-sacred truncate text-base tracking-wide text-[#f5f2ec]">
                {displayTitle}
              </span>
            ) : (
              <img
                src="/logo.png"
                alt="Praise my Lord"
                className="h-10 w-auto shrink-0 object-contain mix-blend-multiply select-none"
                draggable={false}
              />
            )}
          </div>

          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={cycleTheme}
              className="glass-btn flex h-8 w-8 items-center justify-center rounded-full"
              style={{ color: 'var(--accent-gold)' }}
              aria-label={`Theme: ${themeMode}`}
              title={`Theme: ${themeMode}`}
            >
              {themeMode === 'system' ? (
                <Monitor className="h-3.5 w-3.5" />
              ) : isDark ? (
                <Moon className="h-3.5 w-3.5" />
              ) : (
                <Sun className="h-3.5 w-3.5" />
              )}
            </button>

            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallApp}
                className="glass-btn flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium md:hidden"
                style={{ color: 'var(--accent)' }}
              >
                <Download className="h-3 w-3" />
                <span>Install</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (user) {
                  setActiveModal('account');
                } else {
                  setAuthReason('');
                  setActiveModal('auth');
                }
              }}
              className={`glass-btn flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
                proActive ? 'glass-btn-active' : ''
              }`}
              style={{ color: 'var(--text-primary)' }}
              aria-label={user ? 'Account' : 'Sign In'}
            >
              {user ? (
                <>
                  <span
                    className="flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-semibold uppercase"
                    style={{ backgroundColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  >
                    {(user.email || 'U').charAt(0)}
                  </span>
                  <span>{proActive ? 'Pro' : 'Account'}</span>
                </>
              ) : (
                <>
                  <User className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* CENTERPIECE (~65% height): Theme-matched Jesus portrait (or Pro custom photo) */}
        <section
          className="relative flex h-[65%] w-full items-end justify-center overflow-hidden px-4"
          style={{ paddingTop: 'calc(var(--safe-top) + 3.5rem)', backgroundColor: 'var(--bg-page)' }}
        >
          <div className="halo-glow" style={glowStyle} aria-hidden="true" />
          <img
            src={displayPortrait}
            alt="Jesus Christ"
            className={`relative z-10 max-h-full w-auto max-w-full select-none ${
              isCustomImage
                ? 'h-full rounded-3xl object-contain object-center shadow-lg'
                : isDark
                ? 'h-full object-contain object-bottom'
                : 'h-full object-contain object-bottom mix-blend-multiply'
            }`}
            draggable={false}
          />
          <div className="portrait-vignette pointer-events-none absolute inset-0 z-20" />
        </section>

        {/* BOTTOM PANEL (~35% height): Theme-aware 4x2 grid + Songs button */}
        <section
          className="relative z-30 flex h-[35%] w-full flex-col items-center justify-center px-3 pt-1 md:pb-3"
          style={{ paddingBottom: 'calc(var(--safe-bottom) + 0.55rem)' }}
        >
          <div className="liquid-glass flex min-h-0 w-full flex-1 flex-col justify-center rounded-[28px] p-3">
            <div className="grid h-full grid-cols-4 grid-rows-2 gap-2">
              <button
                type="button"
                onClick={() => setActiveView('pray')}
                className="glass-btn flex flex-col items-center justify-center gap-1.5 rounded-2xl px-1"
                style={{ color: 'var(--text-primary)' }}
              >
                <Cross className="h-5 w-5" style={{ color: 'var(--accent)' }} />
                <span className="text-[11px] font-medium leading-tight">Pray</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveView('bible')}
                className="glass-btn flex flex-col items-center justify-center gap-1.5 rounded-2xl px-1"
                style={{ color: 'var(--text-primary)' }}
              >
                <BookOpen className="h-5 w-5" style={{ color: 'var(--icon-muted)' }} />
                <span className="text-[11px] font-medium leading-tight">Bible</span>
              </button>

              <button
                type="button"
                onClick={handleToggleAudio}
                className={`glass-btn flex flex-col items-center justify-center gap-1.5 rounded-2xl px-1 ${
                  isPlayingAudio ? 'glass-btn-active' : ''
                }`}
                style={{ color: 'var(--text-primary)' }}
                aria-pressed={isPlayingAudio}
              >
                {isPlayingAudio ? (
                  <Pause className="h-5 w-5" style={{ color: 'var(--accent)' }} />
                ) : (
                  <Music className="h-5 w-5" style={{ color: 'var(--accent-gold)' }} />
                )}
                <span className="text-[11px] font-medium leading-tight">
                  {isPlayingAudio ? 'Pause' : 'Audio'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveView('bookmarks')}
                className="glass-btn flex flex-col items-center justify-center gap-1.5 rounded-2xl px-1"
                style={{ color: 'var(--text-primary)' }}
              >
                <Bookmark className="h-5 w-5" style={{ color: 'var(--icon-muted)' }} />
                <span className="text-[11px] font-medium leading-tight">Bookmarks</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveView('timer')}
                className={`glass-btn flex flex-col items-center justify-center gap-1.5 rounded-2xl px-1 ${
                  timerRunning ? 'glass-btn-active' : ''
                }`}
                style={{ color: 'var(--text-primary)' }}
              >
                <Clock className="h-5 w-5" style={{ color: 'var(--accent-gold)' }} />
                <span className="text-[11px] font-medium leading-tight">
                  {timerRunning ? formatShortTime(remainingSeconds) : 'Timer'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  requireProAccess('Edit Image', () => imageInputRef.current?.click())
                }
                className="glass-btn relative flex flex-col items-center justify-center gap-1.5 rounded-2xl px-1"
                style={{ color: 'var(--text-primary)' }}
              >
                {!proActive && (
                  <Lock
                    className="absolute right-2 top-2 h-3 w-3 opacity-55"
                    style={{ color: 'var(--accent-gold)' }}
                  />
                )}
                <ImagePlus className="h-5 w-5" style={{ color: 'var(--icon-muted)' }} />
                <span className="text-[11px] font-medium leading-tight">Edit Image</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  requireProAccess('Edit Audio', () => audioInputRef.current?.click())
                }
                className="glass-btn relative flex flex-col items-center justify-center gap-1.5 rounded-2xl px-1"
                style={{ color: 'var(--text-primary)' }}
              >
                {!proActive && (
                  <Lock
                    className="absolute right-2 top-2 h-3 w-3 opacity-55"
                    style={{ color: 'var(--accent-gold)' }}
                  />
                )}
                <FileAudio className="h-5 w-5" style={{ color: 'var(--icon-muted)' }} />
                <span className="text-[11px] font-medium leading-tight">Edit Audio</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  requireProAccess('Edit Name', () => setActiveModal('editName'))
                }
                className="glass-btn relative flex flex-col items-center justify-center gap-1.5 rounded-2xl px-1"
                style={{ color: 'var(--text-primary)' }}
              >
                {!proActive && (
                  <Lock
                    className="absolute right-2 top-2 h-3 w-3 opacity-55"
                    style={{ color: 'var(--accent-gold)' }}
                  />
                )}
                <Pencil className="h-5 w-5" style={{ color: 'var(--icon-muted)' }} />
                <span className="text-[11px] font-medium leading-tight">Edit Name</span>
              </button>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setActiveView('bibleAudio')}
                className="glass-btn flex w-full items-center justify-center gap-1.5 rounded-2xl py-2 text-xs font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                <Headphones className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                <span>Listen Bible</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('songs')}
                className="glass-btn flex w-full items-center justify-center gap-1.5 rounded-2xl py-2 text-xs font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                <ListMusic className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
                <span>Songs</span>
              </button>
            </div>
          </div>

          <div
            className="mt-2 flex items-center justify-center gap-2 text-[10px] tracking-wide"
            style={{ color: 'var(--text-muted)' }}
          >
            <button
              type="button"
              onClick={() => setActiveModal('privacy')}
              className="hover:underline"
            >
              Privacy Policy
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setActiveModal('terms')}
              className="hover:underline"
            >
              Terms &amp; Conditions
            </button>
          </div>
        </section>
      </div>

      {/* Active Views */}
      {activeView === 'pray' && (
        <PrayView
          onClose={() => setActiveView(null)}
          portraitSrc={displayPortrait}
          appTitle={displayTitle}
          glowStyle={glowStyle}
          isCustomImage={isCustomImage}
          proActive={proActive}
          onOpenPaywall={() => {
            setStatusNotice('');
            setActiveModal('paywall');
          }}
        />
      )}

      {activeView === 'bible' && (
        <BibleView
          onClose={() => {
            setHighlightVerse(null);
            setActiveView(null);
          }}
          books={books}
          bibleSource={bibleSource}
          loadingBible={loadingBible}
          bibleError={bibleError}
          languageCode={effectiveBibleLanguage}
          onSelectLanguage={handleSelectBibleLanguage}
          hasPremiumAccess={proActive}
          onOpenPaywall={() => {
            setStatusNotice('');
            setActiveModal('paywall');
          }}
          onOpenAudio={() => setActiveView('bibleAudio')}
          currentBook={lastRead.book}
          currentBookId={lastRead.bookId}
          currentChapter={lastRead.chapter}
          highlightVerse={highlightVerse}
          onNavigate={handleNavigateBible}
          bookmarks={bookmarks}
          onToggleBookmark={handleToggleBookmark}
          fontSize={fontSize}
          onChangeFontSize={handleChangeFontSize}
          redLetter={redLetter}
          onToggleRedLetter={handleToggleRedLetter}
        />
      )}

      {activeView === 'bibleAudio' && (
        <BibleAudioView
          onClose={() => setActiveView(null)}
          initialLanguage={effectiveBibleLanguage}
          initialBookId={lastRead.bookId || 'GEN'}
          initialChapter={lastRead.chapter || 1}
          proActive={proActive}
          onOpenPaywall={() => {
            setStatusNotice('');
            setActiveModal('paywall');
          }}
          onOpenReader={(bookName, chNum, bId, lCode) => {
            handleNavigateBible(bookName, chNum, null, bId);
            handleSelectBibleLanguage(lCode);
            setActiveView('bible');
          }}
        />
      )}

      {activeView === 'bookmarks' && (
        <BookmarksView
          onClose={() => setActiveView(null)}
          bookmarks={bookmarks}
          onJumpToVerse={handleJumpToBookmark}
          onRemoveBookmark={handleToggleBookmark}
        />
      )}

      {activeView === 'timer' && (
        <TimerView
          onClose={() => setActiveView(null)}
          selectedMinutes={selectedMinutes}
          remainingSeconds={remainingSeconds}
          isRunning={timerRunning}
          isFinished={timerFinished}
          onSelectMinutes={handleSelectMinutes}
          onToggleRun={handleToggleTimer}
          onReset={handleResetTimer}
          onRingBell={handleRingBell}
        />
      )}

      {/* Modals */}
      {activeModal === 'auth' && (
        <AuthModal onClose={() => setActiveModal(null)} reason={authReason} />
      )}

      {activeModal === 'paywall' && (
        <PaywallModal
          onClose={() => setActiveModal(null)}
          user={user}
          onRefreshStatus={handleRefreshSubscription}
          refreshing={refreshingProfile}
          statusNotice={statusNotice}
          onOpenLegal={(type) => setActiveModal(type)}
        />
      )}

      {activeModal === 'account' && user && (
        <AccountModal
          onClose={() => setActiveModal(null)}
          user={user}
          profile={profile}
          proActive={proActive}
          refreshing={refreshingProfile}
          onRefreshStatus={handleRefreshSubscription}
          onOpenPaywall={() => {
            setStatusNotice('');
            setActiveModal('paywall');
          }}
          onOpenSubscription={() => setActiveModal('subscription')}
          glowColor={displayGlow}
          onSelectGlow={(hex) =>
            handleSaveCustomization({
              custom_title: displayTitle,
              glow_color: hex,
            })
          }
          onResetCustomizations={handleResetCustomizations}
          onSignOut={handleSignOut}
          onCheckUpdates={handleManualUpdateCheck}
          checkingUpdate={checkingUpdate}
          updateNotice={updateNotice}
        />
      )}

      {activeModal === 'editName' && proActive && (
        <EditNameModal
          onClose={() => setActiveModal(null)}
          currentTitle={displayTitle}
          currentGlow={displayGlow}
          onSave={handleSaveCustomization}
        />
      )}

      {(activeModal === 'privacy' || activeModal === 'terms') && (
        <LegalModal
          type={activeModal}
          onClose={() => setActiveModal(null)}
          onSwitch={(next) => setActiveModal(next)}
        />
      )}

      {activeModal === 'subscription' && user && (
        <SubscriptionModal
          onClose={() => setActiveModal(null)}
          user={user}
          proActive={proActive}
          onOpenPaywall={() => {
            setStatusNotice('');
            setActiveModal('paywall');
          }}
          onRefreshProfile={handleRefreshSubscription}
        />
      )}

      {activeModal === 'songs' && (
        <MusicView
          onClose={() => setActiveModal(null)}
          user={user}
          proActive={proActive}
          onOpenPaywall={() => {
            setStatusNotice('');
            setActiveModal('paywall');
          }}
        />
      )}

      {updateInfo && (
        <UpdateModal
          updateInfo={updateInfo}
          onLater={() => setUpdateInfo(null)}
        />
      )}
    </div>
  );
}
