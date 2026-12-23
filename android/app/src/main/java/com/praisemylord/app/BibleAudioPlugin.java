package com.praisemylord.app;

import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.speech.tts.TextToSpeech;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;

import java.util.ArrayList;
import java.util.Locale;

@CapacitorPlugin(name = "BibleAudio")
public class BibleAudioPlugin extends Plugin {

    @Override
    public void load() {
        super.load();
        BibleAudioService.setCallback((state, verseIndex, message) -> {
            JSObject payload = new JSObject();
            payload.put("state", state);
            payload.put("verseIndex", verseIndex);
            if (message != null) {
                payload.put("message", message);
            }
            notifyListeners("stateChanged", payload);
        });
    }

    @PluginMethod
    public void checkVoiceAvailability(PluginCall call) {
        String langCode = call.getString("langCode", "en");
        Locale locale = BibleAudioService.localeForCode(langCode);
        final TextToSpeech[] holder = new TextToSpeech[1];
        holder[0] = new TextToSpeech(getContext(), status -> {
            JSObject result = new JSObject();
            if (status != TextToSpeech.SUCCESS) {
                result.put("available", false);
                result.put("status", "init_failed");
                call.resolve(result);
                if (holder[0] != null) holder[0].shutdown();
                return;
            }
            int avail = holder[0].isLanguageAvailable(locale);
            boolean supported = avail >= TextToSpeech.LANG_AVAILABLE;
            result.put("available", supported);
            result.put("code", avail);
            result.put("lang", locale.toLanguageTag());
            call.resolve(result);
            holder[0].shutdown();
        });
    }

    @PluginMethod
    public void startChapter(PluginCall call) {
        Context context = getContext();
        String title = call.getString("title", "Bible Audio");
        String subtitle = call.getString("subtitle", "Praise My Lord");
        String langCode = call.getString("langCode", "en");
        int startIndex = call.getInt("startVerseIndex", 0);
        float rate = call.getFloat("rate", 1.0f);
        JSArray versesArr = call.getArray("verses", new JSArray());

        ArrayList<String> verses = new ArrayList<>();
        for (int i = 0; i < versesArr.length(); i++) {
            try {
                verses.add(versesArr.getString(i));
            } catch (JSONException e) {
                verses.add("");
            }
        }

        Intent intent = new Intent(context, BibleAudioService.class);
        intent.setAction(BibleAudioService.ACTION_START);
        intent.putExtra(BibleAudioService.EXTRA_TITLE, title);
        intent.putExtra(BibleAudioService.EXTRA_SUBTITLE, subtitle);
        intent.putExtra(BibleAudioService.EXTRA_LANG, langCode);
        intent.putStringArrayListExtra(BibleAudioService.EXTRA_VERSES, verses);
        intent.putExtra(BibleAudioService.EXTRA_START_INDEX, startIndex);
        intent.putExtra(BibleAudioService.EXTRA_RATE, rate);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(intent);
        } else {
            context.startService(intent);
        }
        call.resolve();
    }

    @PluginMethod
    public void pause(PluginCall call) {
        sendAction(BibleAudioService.ACTION_PAUSE);
        call.resolve();
    }

    @PluginMethod
    public void resume(PluginCall call) {
        sendAction(BibleAudioService.ACTION_PLAY);
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        sendAction(BibleAudioService.ACTION_STOP);
        call.resolve();
    }

    @PluginMethod
    public void setRate(PluginCall call) {
        float rate = call.getFloat("rate", 1.0f);
        Intent intent = new Intent(getContext(), BibleAudioService.class);
        intent.setAction(BibleAudioService.ACTION_RATE);
        intent.putExtra(BibleAudioService.EXTRA_RATE, rate);
        getContext().startService(intent);
        call.resolve();
    }

    @PluginMethod
    public void seekToVerse(PluginCall call) {
        int verseIndex = call.getInt("verseIndex", 0);
        Intent intent = new Intent(getContext(), BibleAudioService.class);
        intent.setAction(BibleAudioService.ACTION_SEEK);
        intent.putExtra(BibleAudioService.EXTRA_START_INDEX, verseIndex);
        getContext().startService(intent);
        call.resolve();
    }

    @PluginMethod
    public void openTtsSettings(PluginCall call) {
        try {
            Intent intent = new Intent("com.android.settings.TTS_SETTINGS");
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open Text-to-Speech settings.");
        }
    }

    private void sendAction(String action) {
        Intent intent = new Intent(getContext(), BibleAudioService.class);
        intent.setAction(action);
        getContext().startService(intent);
    }
}
