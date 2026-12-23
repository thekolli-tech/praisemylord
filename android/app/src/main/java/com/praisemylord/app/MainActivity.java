package com.praisemylord.app;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppUpdaterPlugin.class);
        registerPlugin(BibleAudioPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().addJavascriptInterface(new ThemeBridge(), "AndroidTheme");
        }
    }

    private class ThemeBridge {
        @JavascriptInterface
        public void setDarkMode(boolean isDark) {
            runOnUiThread(() -> {
                Window window = getWindow();
                if (window == null) return;
                window.setStatusBarColor(isDark ? Color.BLACK : Color.WHITE);
                window.setNavigationBarColor(isDark ? Color.BLACK : Color.WHITE);
                View decor = window.getDecorView();
                WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decor);
                controller.setAppearanceLightStatusBars(!isDark);
                controller.setAppearanceLightNavigationBars(!isDark);
            });
        }
    }
}
