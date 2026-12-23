import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Clock,
  FileText,
  Heart,
  ListMusic,
  Lock,
  Mic,
  Music,
  Pause,
  Play,
  Repeat,
  Search,
  ShieldCheck,
  Shuffle,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import {
  isMusicLanguagePremium,
  MUSIC_CATEGORIES,
  MUSIC_LANGUAGES,
  STREAMING_PROVIDER_MATRIX,
} from '../data/musicCatalog';
import { supabase } from '../lib/supabase';
import { resolveDirectLicensedStream } from '../lib/musicProviders';

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function MusicView({ onClose, user, proActive, onOpenPaywall }) {
  const [tab, setTab] = useState('discover'); // 'discover' | 'favorites' | 'playlists' | 'recent'
  const [selectedLang, setSelectedLang] = useState('en');
  const [selectedCat, setSelectedCat] = useState('all');
  const [query, setQuery] = useState('');

  const [tracks, setTracks] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [recentIds, setRecentIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [streamError, setStreamError] = useState('');

  // Active playback state (only populated from authorized server-verified stream)
  const audioRef = useRef(null);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [repeat, setRepeat] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [lyricsTrack, setLyricsTrack] = useState(null);

  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      if (!supabase) {
        if (active) setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const { data } = await supabase
          .from('music_catalog_tracks')
          .select('*')
          .order('is_featured', { ascending: false })
          .order('created_at', { ascending: false });
        if (active && Array.isArray(data)) setTracks(data);

        if (user) {
          const [{ data: favRows }, { data: recRows }] = await Promise.all([
            supabase.from('music_favorites').select('track_id').eq('user_id', user.id),
            supabase
              .from('music_recently_played')
              .select('track_id')
              .eq('user_id', user.id)
              .order('played_at', { ascending: false })
              .limit(20),
          ]);
          if (active && Array.isArray(favRows)) {
            setFavorites(favRows.map((r) => r.track_id));
          }
          if (active && Array.isArray(recRows)) {
            setRecentIds([...new Set(recRows.map((r) => r.track_id))]);
          }
        }
      } catch {
        // Table not yet populated or offline — show honest empty state
      } finally {
        if (active) setLoading(false);
      }
    };
    loadCatalog();
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onMeta = () => setDuration(audio.duration || 0);
    const onEnd = () => {
      if (repeat) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } else {
        setIsPlaying(false);
      }
    };
    const onError = () => {
      setIsPlaying(false);
      setStreamError(
        'Playback interrupted or stream link expired. Please retry to re-authorize the track.'
      );
    };
    const onOffline = () => {
      setStreamError('You appear to be offline. Online music streaming requires an internet connection.');
    };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('ended', onEnd);
    audio.addEventListener('error', onError);
    window.addEventListener('offline', onOffline);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('ended', onEnd);
      audio.removeEventListener('error', onError);
      window.removeEventListener('offline', onOffline);
    };
  }, [repeat]);

  const handleSelectLanguage = (code) => {
    if (isMusicLanguagePremium(code) && !proActive) {
      if (onOpenPaywall) onOpenPaywall();
      return;
    }
    setSelectedLang(code);
  };

  const handlePlayTrack = async (track) => {
    setStreamError('');
    if (isMusicLanguagePremium(track.language_code) && !proActive) {
      if (onOpenPaywall) onOpenPaywall();
      return;
    }
    const res = await resolveDirectLicensedStream({
      supabaseClient: supabase,
      track,
      proActive,
    });
    if (!res.ok) {
      if (res.code === 'premium_required' && onOpenPaywall) {
        onOpenPaywall();
        return;
      }
      setStreamError(res.error || 'Unable to authorize stream.');
      return;
    }
    try {
      setCurrentTrack({ ...track, streamUrl: res.streamUrl });
      if (audioRef.current) {
        audioRef.current.src = res.streamUrl;
        await audioRef.current.play();
        setIsPlaying(true);
      }
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title,
          artist: track.artist,
          album: 'Praise My Lord',
          artwork: track.artwork_url ? [{ src: track.artwork_url }] : [],
        });
        navigator.mediaSession.setActionHandler('play', () => {
          audioRef.current?.play().catch(() => {});
          setIsPlaying(true);
        });
        navigator.mediaSession.setActionHandler('pause', () => {
          audioRef.current?.pause();
          setIsPlaying(false);
        });
        navigator.mediaSession.setActionHandler('previoustrack', () => handleStepTrack(-1));
        navigator.mediaSession.setActionHandler('nexttrack', () => handleStepTrack(1));
      }
      if (!recentIds.includes(track.id)) {
        setRecentIds((prev) => [track.id, ...prev].slice(0, 20));
      }
    } catch {
      setStreamError('Unable to start playback right now. Check your network connection.');
    }
  };

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const toggleFavorite = async (trackId) => {
    if (!user || !supabase) return;
    const isFav = favorites.includes(trackId);
    setFavorites((prev) =>
      isFav ? prev.filter((id) => id !== trackId) : [trackId, ...prev]
    );
    try {
      if (isFav) {
        await supabase
          .from('music_favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('track_id', trackId);
      } else {
        await supabase
          .from('music_favorites')
          .insert({ user_id: user.id, track_id: trackId });
      }
    } catch {
      // Revert on failure
      setFavorites((prev) =>
        isFav ? [trackId, ...prev] : prev.filter((id) => id !== trackId)
      );
    }
  };

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks.filter((t) => {
      if (tab === 'favorites' && !favorites.includes(t.id)) return false;
      if (tab === 'recent' && !recentIds.includes(t.id)) return false;
      if (tab === 'discover' && t.language_code !== selectedLang) return false;
      if (tab === 'discover' && selectedCat !== 'all' && t.category_slug !== selectedCat) {
        return false;
      }
      if (!q) return true;
      return (
        t.title?.toLowerCase().includes(q) ||
        t.artist?.toLowerCase().includes(q) ||
        t.category_slug?.toLowerCase().includes(q)
      );
    });
  }, [tracks, tab, selectedLang, selectedCat, query, favorites, recentIds]);

  const handleStepTrack = (delta) => {
    if (!filteredTracks.length || !currentTrack) return;
    if (shuffle && filteredTracks.length > 1) {
      const next = filteredTracks[Math.floor(Math.random() * filteredTracks.length)];
      handlePlayTrack(next);
      return;
    }
    const idx = filteredTracks.findIndex((t) => t.id === currentTrack.id);
    const nextIdx = (idx + delta + filteredTracks.length) % filteredTracks.length;
    handlePlayTrack(filteredTracks[nextIdx]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white md:bg-[#2c1418]/18 md:p-6 md:backdrop-blur-md">
      <audio ref={audioRef} preload="none" />
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-white md:h-[min(88vh,800px)] md:max-w-[540px] md:rounded-[32px] md:border md:border-[#2c1418]/10 md:shadow-[0_24px_80px_rgba(44,20,24,0.14)]">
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

          <div className="flex items-center gap-2 text-[#2c1418]">
            <Music className="h-4 w-4 text-[#b8842d]" />
            <h2 className="font-sacred text-lg">Jesus Songs</h2>
          </div>

          <div className="w-10" aria-hidden="true" />
        </header>

        {/* Tabs */}
        <div className="grid grid-cols-4 gap-1 border-b border-[#2c1418]/8 px-4 py-2 text-xs">
          {[
            { id: 'discover', label: 'Discover' },
            { id: 'favorites', label: 'Favorites' },
            { id: 'playlists', label: 'Playlists' },
            { id: 'recent', label: 'Recent' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-xl py-2 font-medium transition ${
                tab === item.id
                  ? 'bg-[#2c1418] text-white'
                  : 'text-[#6b5350] hover:bg-[#2c1418]/5'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Main Scroll Area */}
        <main
          className="quiet-scroll flex-1 overflow-y-auto px-4 py-4"
          style={{ paddingBottom: currentTrack ? '7rem' : 'calc(var(--safe-bottom) + 1.5rem)' }}
        >
          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7370]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search songs, artists, or categories..."
              className="w-full rounded-2xl border border-[#2c1418]/10 bg-[#faf7f2] py-2.5 pl-10 pr-4 text-xs text-[#2c1418] outline-none placeholder:text-[#9c8784]"
            />
          </div>

          {/* Language Selector */}
          {tab === 'discover' && (
            <>
              <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
                {MUSIC_LANGUAGES.map((lang) => {
                  const locked = lang.isPremium && !proActive;
                  const active = selectedLang === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleSelectLanguage(lang.code)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'border-[#c82b1d] bg-[#c82b1d] text-white'
                          : 'border-[#2c1418]/12 bg-white text-[#2c1418]'
                      }`}
                    >
                      <span>{lang.nativeName}</span>
                      {locked ? (
                        <Lock className="h-3 w-3 text-[#b8842d]" />
                      ) : !lang.isPremium ? (
                        <span
                          className={`text-[10px] ${
                            active ? 'text-white/85' : 'text-emerald-700'
                          }`}
                        >
                          Free
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {/* Categories */}
              <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
                {MUSIC_CATEGORIES.map((cat) => (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => setSelectedCat(cat.slug)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                      selectedCat === cat.slug
                        ? 'bg-[#b8842d]/18 text-[#7d5717]'
                        : 'bg-[#faf7f2] text-[#6b5350]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {streamError && (
            <p className="mb-3 rounded-2xl bg-red-50 px-4 py-2.5 text-xs text-red-700">
              {streamError}
            </p>
          )}

          {/* Track List or Honest Licensing Empty State */}
          {loading ? (
            <p className="py-10 text-center text-xs text-[#8a7370]">Loading catalog…</p>
          ) : filteredTracks.length > 0 ? (
            <div className="space-y-2">
              {filteredTracks.map((track) => {
                const locked = isMusicLanguagePremium(track.language_code) && !proActive;
                const isFav = favorites.includes(track.id);
                const active = currentTrack?.id === track.id;
                return (
                  <div
                    key={track.id}
                    className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                      active
                        ? 'border-[#c82b1d]/30 bg-[#c82b1d]/5'
                        : 'border-[#2c1418]/8 bg-[#fcfaf7]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handlePlayTrack(track)}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2c1418] text-white"
                      aria-label={locked ? 'Premium track locked' : `Play ${track.title}`}
                    >
                      {locked ? (
                        <Lock className="h-4 w-4 text-[#f5cc78]" />
                      ) : active && isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#2c1418]">
                        {track.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#8a7370]">
                        <span className="truncate">{track.artist}</span>
                        <span
                          className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${
                            track.has_vocals
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-[#faf7f2] text-[#7a6360]'
                          }`}
                        >
                          {track.has_vocals && <Mic className="h-2.5 w-2.5" />}
                          {track.has_vocals ? 'Vocals' : 'Instrumental'}
                        </span>
                      </div>
                    </div>
                    {track.lyrics && (
                      <button
                        type="button"
                        onClick={() => setLyricsTrack(track)}
                        className="flex shrink-0 items-center gap-1 rounded-full border border-[#2c1418]/10 bg-white px-2.5 py-1 text-[10px] font-medium text-[#5e4644] active:bg-[#faf7f2]"
                        aria-label={`Lyrics for ${track.title}`}
                      >
                        <FileText className="h-3 w-3 text-[#b8842d]" />
                        <span>Lyrics</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleFavorite(track.id)}
                      className="p-2 text-[#8a7370]"
                      aria-label="Favorite"
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          isFav ? 'fill-[#c82b1d] text-[#c82b1d]' : ''
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-3xl border border-[#2c1418]/10 bg-[#fcfaf7] p-5">
                <div className="mb-2 flex items-center gap-2 text-[#7d5717]">
                  <ShieldCheck className="h-5 w-5" />
                  <h3 className="text-sm font-semibold">
                    Authorized Streaming Catalog Pending
                  </h3>
                </div>
                <p className="text-xs leading-relaxed text-[#5e4644]">
                  No unverified, scraped, or placeholder songs are displayed. This library is
                  wired directly to the Supabase streaming backend (English free; Telugu, Hindi,
                  Tamil, Kannada &amp; Malayalam Premium-gated server-side). Songs will appear
                  automatically as soon as a commercially licensed provider or direct rights
                  agreement is connected.
                </p>
              </div>

              {tab === 'discover' && (
                <div className="rounded-3xl border border-[#2c1418]/10 bg-white p-4">
                  <div className="mb-2.5 flex items-center gap-2">
                    <ListMusic className="h-4 w-4 text-[#b8842d]" />
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8a7370]">
                      Provider Compliance Summary
                    </h4>
                  </div>
                  <div className="space-y-2">
                    {STREAMING_PROVIDER_MATRIX.map((p) => (
                      <div
                        key={p.name}
                        className="rounded-2xl border border-[#2c1418]/8 bg-[#faf7f2] px-3 py-2.5 text-[11px]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#2c1418]">{p.name}</span>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-[#6b5350]">
                            {p.status}
                          </span>
                        </div>
                        <p className="mt-1 text-[#7a6360]">{p.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'recent' && (
                <div className="flex items-center justify-center gap-2 py-4 text-xs text-[#8a7370]">
                  <Clock className="h-4 w-4" />
                  <span>No recently played songs yet.</span>
                </div>
              )}
            </div>
          )}
        </main>

        {/* Mini Player */}
        {currentTrack && (
          <div className="absolute inset-x-0 bottom-0 border-t border-[#2c1418]/10 bg-white/95 px-4 py-3 backdrop-blur-xl">
            <div className="mb-2 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#2c1418]">
                  {currentTrack.title}
                </p>
                <p className="truncate text-[10px] text-[#8a7370]">{currentTrack.artist}</p>
              </div>
              <div className="flex items-center gap-1.5">
                {currentTrack.lyrics && (
                  <button
                    type="button"
                    onClick={() => setLyricsTrack(currentTrack)}
                    className="rounded-full border border-[#2c1418]/10 px-2 py-1 text-[10px] font-medium text-[#7d5717]"
                    aria-label="Open lyrics"
                  >
                    Lyrics
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShuffle((s) => !s)}
                  className={`p-1.5 ${shuffle ? 'text-[#c82b1d]' : 'text-[#8a7370]'}`}
                  aria-label="Shuffle"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepTrack(-1)}
                  className="p-1.5 text-[#2c1418]"
                  aria-label="Previous"
                >
                  <SkipBack className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={togglePlayPause}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#c82b1d] text-white"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleStepTrack(1)}
                  className="p-1.5 text-[#2c1418]"
                  aria-label="Next"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRepeat((r) => !r)}
                  className={`p-1.5 ${repeat ? 'text-[#c82b1d]' : 'text-[#8a7370]'}`}
                  aria-label="Repeat"
                >
                  <Repeat className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-[#8a7370]">
              <span>{formatTime(currentTime)}</span>
              <input
                type="range"
                min={0}
                max={duration || 1}
                value={currentTime}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCurrentTime(val);
                  if (audioRef.current) audioRef.current.currentTime = val;
                }}
                className="h-1 flex-1 accent-[#c82b1d]"
              />
              <span>{formatTime(duration)}</span>
            </div>
          </div>
        )}
        {/* Lyrics Overlay */}
        {lyricsTrack && (
          <div
            className="absolute inset-0 z-20 flex flex-col bg-white"
            role="dialog"
            aria-modal="true"
            aria-label={`Lyrics for ${lyricsTrack.title}`}
          >
            <header
              className="flex items-center justify-between border-b border-[#2c1418]/8 px-4 pb-3 md:pt-5"
              style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}
            >
              <div className="min-w-0 pr-3">
                <h3 className="truncate font-sacred text-lg text-[#2c1418]">
                  {lyricsTrack.title}
                </h3>
                <p className="truncate text-[11px] text-[#8a7370]">
                  {lyricsTrack.artist} · {lyricsTrack.has_vocals ? 'Vocals' : 'Instrumental'} ·{' '}
                  {lyricsTrack.license_type}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLyricsTrack(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2c1418]/5 text-[#6b5350]"
                aria-label="Close lyrics"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <div
              className="quiet-scroll flex-1 overflow-y-auto px-6 py-6"
              style={{ paddingBottom: 'calc(var(--safe-bottom) + 2rem)' }}
            >
              <p className="whitespace-pre-line font-sacred text-lg leading-relaxed text-[#2c1418]">
                {lyricsTrack.lyrics}
              </p>
              <p className="mt-6 text-[11px] text-[#8a7370]">
                Source: {lyricsTrack.license_source} ({lyricsTrack.license_type})
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
