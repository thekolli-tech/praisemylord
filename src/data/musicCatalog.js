export const MUSIC_LANGUAGES = [
  { code: 'en', englishName: 'English', nativeName: 'English', isPremium: false },
  { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', isPremium: true },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', isPremium: true },
  { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', isPremium: true },
  { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', isPremium: true },
  { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', isPremium: true },
];

export const MUSIC_CATEGORIES = [
  { slug: 'all', label: 'All' },
  { slug: 'praise-and-worship', label: 'Praise and Worship' },
  { slug: 'jesus-songs', label: 'Jesus Songs' },
  { slug: 'prayer-songs', label: 'Prayer Songs' },
  { slug: 'gospel-songs', label: 'Gospel Songs' },
  { slug: 'holy-spirit-songs', label: 'Holy Spirit Songs' },
  { slug: 'peace-and-comfort', label: 'Peace and Comfort' },
  { slug: 'healing-and-hope', label: 'Healing and Hope' },
  { slug: 'thanksgiving', label: 'Thanksgiving' },
  { slug: 'christmas', label: 'Christmas' },
  { slug: 'easter', label: 'Easter' },
  { slug: 'traditional-hymns', label: 'Traditional Hymns' },
];

export const STREAMING_PROVIDER_MATRIX = [
  {
    name: 'YouTube Data API / Embed',
    status: 'Free Foreground Only',
    paywallAllowed: false,
    backgroundAllowed: false,
    note: 'ToS forbids paywalls, audio extraction, hiding player, and background audio.',
  },
  {
    name: 'YouTube Music',
    status: 'Unavailable',
    paywallAllowed: false,
    backgroundAllowed: false,
    note: 'No official public third-party streaming API exists.',
  },
  {
    name: 'Spotify Developer API',
    status: 'Blocked for Commercial',
    paywallAllowed: false,
    backgroundAllowed: false,
    note: 'Forbids commercial streaming apps; requires each user to hold Spotify Premium.',
  },
  {
    name: 'Apple MusicKit (Android)',
    status: 'User Subscription Only',
    paywallAllowed: false,
    backgroundAllowed: true,
    note: 'Cannot charge users for Apple Music; requires user Apple Music membership.',
  },
  {
    name: 'SoundCloud Public API',
    status: 'Restricted',
    paywallAllowed: false,
    backgroundAllowed: false,
    note: 'Prohibits commercial full-catalog streaming clients and background ripping.',
  },
  {
    name: 'Jamendo Licensing (Paid)',
    status: 'Viable with Contract',
    paywallAllowed: true,
    backgroundAllowed: true,
    note: 'Commercial tier permits streaming; Indic Christian catalog coverage is limited.',
  },
];

export function isMusicLanguagePremium(code) {
  const lang = MUSIC_LANGUAGES.find((l) => l.code === code);
  return lang ? lang.isPremium : code !== 'en';
}
