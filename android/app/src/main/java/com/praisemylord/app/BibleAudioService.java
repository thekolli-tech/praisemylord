package com.praisemylord.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import androidx.annotation.Nullable;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Native Android Foreground Media Playback Service for Bible Audio.
 * Uses pure Android SDK APIs:
 *  - android.speech.tts.TextToSpeech (chunked verse-by-verse for long chapters)
 *  - android.media.session.MediaSession (lock-screen & notification controls)
 *  - AudioFocusRequest (handles incoming calls & audio interruptions)
 *  - ACTION_AUDIO_BECOMING_NOISY (pauses when headphones disconnect)
 *  - PARTIAL_WAKE_LOCK (reliable screen-off playback)
 */
public class BibleAudioService extends Service implements TextToSpeech.OnInitListener {

    public static final String CHANNEL_ID = "pml_bible_audio_channel";
    public static final int NOTIFICATION_ID = 1042;

    public static final String ACTION_START = "com.praisemylord.app.action.START";
    public static final String ACTION_PLAY = "com.praisemylord.app.action.PLAY";
    public static final String ACTION_PAUSE = "com.praisemylord.app.action.PAUSE";
    public static final String ACTION_PREV = "com.praisemylord.app.action.PREV";
    public static final String ACTION_NEXT = "com.praisemylord.app.action.NEXT";
    public static final String ACTION_STOP = "com.praisemylord.app.action.STOP";
    public static final String ACTION_RATE = "com.praisemylord.app.action.RATE";
    public static final String ACTION_SEEK = "com.praisemylord.app.action.SEEK";

    public static final String EXTRA_TITLE = "title";
    public static final String EXTRA_SUBTITLE = "subtitle";
    public static final String EXTRA_LANG = "lang";
    public static final String EXTRA_VERSES = "verses";
    public static final String EXTRA_START_INDEX = "startIndex";
    public static final String EXTRA_RATE = "rate";

    public interface Callback {
        void onState(String state, int verseIndex, String message);
    }

    private static volatile Callback callback;

    public static void setCallback(@Nullable Callback cb) {
        callback = cb;
    }

    private TextToSpeech tts;
    private boolean ttsReady = false;
    private boolean pendingSpeak = false;

    private MediaSession mediaSession;
    private AudioManager audioManager;
    private AudioFocusRequest focusRequest;
    private PowerManager.WakeLock wakeLock;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private String currentTitle = "Bible Audio";
    private String currentSubtitle = "Praise My Lord";
    private String currentLangCode = "en";
    private List<String> verses = new ArrayList<>();
    private int currentVerseIndex = 0;
    private float speechRate = 1.0f;
    private boolean isPlaying = false;
    private boolean pausedByFocusLoss = false;
    private boolean noisyReceiverRegistered = false;

    private final AudioManager.OnAudioFocusChangeListener focusListener = focusChange -> {
        if (focusChange == AudioManager.AUDIOFOCUS_LOSS) {
            pausedByFocusLoss = false;
            pausePlayback("audio_focus_lost");
        } else if (focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT
                || focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) {
            if (isPlaying) {
                pausedByFocusLoss = true;
                pausePlayback("interrupted");
            }
        } else if (focusChange == AudioManager.AUDIOFOCUS_GAIN) {
            if (pausedByFocusLoss) {
                pausedByFocusLoss = false;
                resumePlayback();
            }
        }
    };

    private final BroadcastReceiver noisyReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (AudioManager.ACTION_AUDIO_BECOMING_NOISY.equals(intent.getAction())) {
                if (isPlaying) {
                    pausePlayback("headset_disconnected");
                }
            }
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "PraiseMyLord:BibleAudio");
            wakeLock.setReferenceCounted(false);
        }

        createNotificationChannel();
        initMediaSession();
        tts = new TextToSpeech(this, this);
    }

    private void initMediaSession() {
        mediaSession = new MediaSession(this, "PraiseMyLordBibleAudio");
        mediaSession.setCallback(new MediaSession.Callback() {
            @Override
            public void onPlay() {
                resumePlayback();
            }

            @Override
            public void onPause() {
                pausePlayback("notification");
            }

            @Override
            public void onSkipToPrevious() {
                emit("prevChapter", currentVerseIndex, null);
            }

            @Override
            public void onSkipToNext() {
                emit("nextChapter", currentVerseIndex, null);
            }

            @Override
            public void onStop() {
                stopPlaybackAndService();
            }
        });
        mediaSession.setActive(true);
    }

    @Override
    public void onInit(int status) {
        if (status != TextToSpeech.SUCCESS) {
            ttsReady = false;
            emit("error", currentVerseIndex, "Android Text-to-Speech failed to initialize.");
            return;
        }
        ttsReady = true;
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String utteranceId) {
                // No-op
            }

            @Override
            public void onDone(String utteranceId) {
                mainHandler.post(() -> {
                    if (!isPlaying) return;
                    if (currentVerseIndex + 1 < verses.size()) {
                        currentVerseIndex++;
                        emit("verse", currentVerseIndex, null);
                        speakCurrentVerse();
                    } else {
                        isPlaying = false;
                        releaseWakeLock();
                        abandonAudioFocus();
                        updateMediaState(PlaybackState.STATE_STOPPED);
                        updateNotification();
                        emit("completed", currentVerseIndex, null);
                    }
                });
            }

            @Override
            public void onError(String utteranceId) {
                mainHandler.post(() -> {
                    if (isPlaying) {
                        pausePlayback("tts_error");
                        emit("error", currentVerseIndex, "Speech synthesis error on this verse.");
                    }
                });
            }
        });

        if (pendingSpeak) {
            pendingSpeak = false;
            startSpeakingInternal();
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            return START_NOT_STICKY;
        }
        String action = intent.getAction();
        if (action == null) {
            return START_NOT_STICKY;
        }

        switch (action) {
            case ACTION_START: {
                String title = intent.getStringExtra(EXTRA_TITLE);
                String subtitle = intent.getStringExtra(EXTRA_SUBTITLE);
                String lang = intent.getStringExtra(EXTRA_LANG);
                ArrayList<String> incomingVerses = intent.getStringArrayListExtra(EXTRA_VERSES);
                int startIdx = intent.getIntExtra(EXTRA_START_INDEX, 0);
                float rate = intent.getFloatExtra(EXTRA_RATE, 1.0f);

                if (title != null) currentTitle = title;
                if (subtitle != null) currentSubtitle = subtitle;
                if (lang != null) currentLangCode = lang;
                if (incomingVerses != null) verses = incomingVerses;
                currentVerseIndex = Math.max(0, Math.min(startIdx, Math.max(0, verses.size() - 1)));
                speechRate = Math.max(0.5f, Math.min(2.0f, rate));
                pausedByFocusLoss = false;

                promoteToForeground();
                startSpeakingInternal();
                break;
            }
            case ACTION_PLAY:
                resumePlayback();
                break;
            case ACTION_PAUSE:
                pausePlayback("notification");
                break;
            case ACTION_PREV:
                emit("prevChapter", currentVerseIndex, null);
                break;
            case ACTION_NEXT:
                emit("nextChapter", currentVerseIndex, null);
                break;
            case ACTION_RATE: {
                float rate = intent.getFloatExtra(EXTRA_RATE, 1.0f);
                speechRate = Math.max(0.5f, Math.min(2.0f, rate));
                if (tts != null && ttsReady) {
                    tts.setSpeechRate(speechRate);
                    if (isPlaying) {
                        speakCurrentVerse();
                    }
                }
                break;
            }
            case ACTION_SEEK: {
                int idx = intent.getIntExtra(EXTRA_START_INDEX, 0);
                currentVerseIndex = Math.max(0, Math.min(idx, Math.max(0, verses.size() - 1)));
                emit("verse", currentVerseIndex, null);
                if (isPlaying) {
                    speakCurrentVerse();
                }
                break;
            }
            case ACTION_STOP:
                stopPlaybackAndService();
                break;
            default:
                break;
        }

        return START_NOT_STICKY;
    }

    private void startSpeakingInternal() {
        if (!ttsReady) {
            pendingSpeak = true;
            return;
        }

        Locale locale = localeForCode(currentLangCode);
        int availability = tts.isLanguageAvailable(locale);
        if (availability == TextToSpeech.LANG_MISSING_DATA
                || availability == TextToSpeech.LANG_NOT_SUPPORTED) {
            // Never silently substitute an incorrect language voice
            isPlaying = false;
            updateMediaState(PlaybackState.STATE_ERROR);
            updateNotification();
            emit("voiceMissing", currentVerseIndex,
                    "Voice data for " + currentLangCode.toUpperCase(Locale.ROOT)
                            + " is not installed on this device.");
            return;
        }

        tts.setLanguage(locale);
        tts.setSpeechRate(speechRate);
        resumePlayback();
    }

    private void resumePlayback() {
        if (!ttsReady || verses.isEmpty()) return;
        if (!requestAudioFocus()) {
            emit("error", currentVerseIndex, "Could not obtain audio focus.");
            return;
        }
        registerNoisyReceiver();
        acquireWakeLock();
        isPlaying = true;
        updateMetadata();
        updateMediaState(PlaybackState.STATE_PLAYING);
        promoteToForeground();
        emit("playing", currentVerseIndex, null);
        speakCurrentVerse();
    }

    private void pausePlayback(String reason) {
        isPlaying = false;
        if (tts != null) {
            tts.stop();
        }
        unregisterNoisyReceiver();
        releaseWakeLock();
        if (!"interrupted".equals(reason)) {
            abandonAudioFocus();
        }
        updateMediaState(PlaybackState.STATE_PAUSED);
        updateNotification();
        emit("paused", currentVerseIndex, reason);
    }

    private void stopPlaybackAndService() {
        isPlaying = false;
        pausedByFocusLoss = false;
        if (tts != null) {
            tts.stop();
        }
        unregisterNoisyReceiver();
        releaseWakeLock();
        abandonAudioFocus();
        updateMediaState(PlaybackState.STATE_STOPPED);
        emit("stopped", currentVerseIndex, null);
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    private void speakCurrentVerse() {
        if (!isPlaying || tts == null || !ttsReady) return;
        while (currentVerseIndex < verses.size()) {
            String text = verses.get(currentVerseIndex);
            if (text != null && !text.trim().isEmpty()) {
                String utteranceId = "verse_" + currentVerseIndex;
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, utteranceId);
                updateNotification();
                return;
            }
            currentVerseIndex++;
        }
        isPlaying = false;
        releaseWakeLock();
        abandonAudioFocus();
        updateMediaState(PlaybackState.STATE_STOPPED);
        updateNotification();
        emit("completed", Math.max(0, verses.size() - 1), null);
    }

    private boolean requestAudioFocus() {
        if (audioManager == null) return true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build();
            focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                    .setAudioAttributes(attrs)
                    .setOnAudioFocusChangeListener(focusListener)
                    .build();
            return audioManager.requestAudioFocus(focusRequest) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        }
        //noinspection deprecation
        return audioManager.requestAudioFocus(
                focusListener,
                AudioManager.STREAM_MUSIC,
                AudioManager.AUDIOFOCUS_GAIN
        ) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
    }

    private void abandonAudioFocus() {
        if (audioManager == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && focusRequest != null) {
            audioManager.abandonAudioFocusRequest(focusRequest);
        }
    }

    private void registerNoisyReceiver() {
        if (noisyReceiverRegistered) return;
        IntentFilter filter = new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(noisyReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(noisyReceiver, filter);
        }
        noisyReceiverRegistered = true;
    }

    private void unregisterNoisyReceiver() {
        if (!noisyReceiverRegistered) return;
        try {
            unregisterReceiver(noisyReceiver);
        } catch (IllegalArgumentException ignored) {
            // Already unregistered
        }
        noisyReceiverRegistered = false;
    }

    private void acquireWakeLock() {
        if (wakeLock != null && !wakeLock.isHeld()) {
            wakeLock.acquire(30 * 60 * 1000L);
        }
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }
    }

    private void updateMetadata() {
        if (mediaSession == null) return;
        MediaMetadata metadata = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, currentTitle)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, currentSubtitle)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, "Listen to the Bible")
                .build();
        mediaSession.setMetadata(metadata);
    }

    private void updateMediaState(int state) {
        if (mediaSession == null) return;
        long actions = PlaybackState.ACTION_PLAY
                | PlaybackState.ACTION_PAUSE
                | PlaybackState.ACTION_PLAY_PAUSE
                | PlaybackState.ACTION_SKIP_TO_PREVIOUS
                | PlaybackState.ACTION_SKIP_TO_NEXT
                | PlaybackState.ACTION_STOP;
        PlaybackState playbackState = new PlaybackState.Builder()
                .setActions(actions)
                .setState(state, currentVerseIndex, speechRate)
                .build();
        mediaSession.setPlaybackState(playbackState);
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Bible Audio Playback",
                    NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Controls for Listen to the Bible narration");
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) {
                nm.createNotificationChannel(channel);
            }
        }
    }

    private Notification buildNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
                this, 0, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        PendingIntent prevPi = serviceActionPendingIntent(ACTION_PREV, 1);
        PendingIntent playPausePi = serviceActionPendingIntent(isPlaying ? ACTION_PAUSE : ACTION_PLAY, 2);
        PendingIntent nextPi = serviceActionPendingIntent(ACTION_NEXT, 3);

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);

        String verseLabel = verses.isEmpty()
                ? currentSubtitle
                : currentSubtitle + " · Verse " + (currentVerseIndex + 1) + "/" + verses.size();

        builder.setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(currentTitle)
                .setContentText(verseLabel)
                .setContentIntent(contentIntent)
                .setOngoing(isPlaying)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .addAction(new Notification.Action.Builder(
                        android.R.drawable.ic_media_previous, "Previous", prevPi).build())
                .addAction(new Notification.Action.Builder(
                        isPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                        isPlaying ? "Pause" : "Play", playPausePi).build())
                .addAction(new Notification.Action.Builder(
                        android.R.drawable.ic_media_next, "Next", nextPi).build());

        if (mediaSession != null) {
            builder.setStyle(new Notification.MediaStyle()
                    .setMediaSession(mediaSession.getSessionToken())
                    .setShowActionsInCompactView(0, 1, 2));
        }

        return builder.build();
    }

    private PendingIntent serviceActionPendingIntent(String action, int requestCode) {
        Intent i = new Intent(this, BibleAudioService.class);
        i.setAction(action);
        return PendingIntent.getService(
                this, requestCode, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private void promoteToForeground() {
        Notification notification = buildNotification();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
            );
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    private void updateNotification() {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(NOTIFICATION_ID, buildNotification());
        }
    }

    private void emit(String state, int verseIdx, @Nullable String message) {
        Callback cb = callback;
        if (cb != null) {
            cb.onState(state, verseIdx, message);
        }
    }

    public static Locale localeForCode(String code) {
        if (code == null) return Locale.US;
        switch (code.toLowerCase(Locale.ROOT)) {
            case "te": return new Locale("te", "IN");
            case "kn": return new Locale("kn", "IN");
            case "ta": return new Locale("ta", "IN");
            case "ml": return new Locale("ml", "IN");
            case "hi": return new Locale("hi", "IN");
            default:   return Locale.US;
        }
    }

    @Override
    public void onDestroy() {
        isPlaying = false;
        unregisterNoisyReceiver();
        releaseWakeLock();
        abandonAudioFocus();
        if (tts != null) {
            tts.stop();
            tts.shutdown();
            tts = null;
        }
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
            mediaSession = null;
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
