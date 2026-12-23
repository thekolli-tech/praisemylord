package com.praisemylord.app;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    private static final int MAX_REDIRECTS = 6;
    private static final String UPDATE_DIR = "updates";
    private static final String UPDATE_FILENAME = "praise-my-lord.apk";

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String apkUrl = call.getString("apkUrl");
        String expectedSha256 = call.getString("expectedSha256");
        if (apkUrl == null || !apkUrl.startsWith("https://")) {
            call.reject("Invalid update URL. HTTPS is required.");
            return;
        }

        new Thread(() -> {
            HttpURLConnection conn = null;
            File apkFile = null;
            try {
                Context context = getContext();
                File updatesDir = new File(context.getCacheDir(), UPDATE_DIR);
                if (!updatesDir.exists() && !updatesDir.mkdirs()) {
                    call.reject("Unable to prepare update storage directory.");
                    return;
                }
                apkFile = new File(updatesDir, UPDATE_FILENAME);
                if (apkFile.exists()) {
                    // Replace only the temporary cached installer file, never app data
                    //noinspection ResultOfMethodCallIgnored
                    apkFile.delete();
                }

                // Follow HTTPS redirects manually (GitHub Releases redirects across hosts)
                String currentUrl = apkUrl;
                int responseCode = -1;
                for (int i = 0; i < MAX_REDIRECTS; i++) {
                    if (!currentUrl.startsWith("https://")) {
                        call.reject("Update redirect blocked: non-HTTPS URL.");
                        return;
                    }
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "PraiseMyLord-Android-Updater");
                    responseCode = conn.getResponseCode();

                    if (responseCode == HttpURLConnection.HTTP_MOVED_TEMP
                            || responseCode == HttpURLConnection.HTTP_MOVED_PERM
                            || responseCode == HttpURLConnection.HTTP_SEE_OTHER
                            || responseCode == 307
                            || responseCode == 308) {
                        String location = conn.getHeaderField("Location");
                        conn.disconnect();
                        conn = null;
                        if (location == null || location.isEmpty()) {
                            call.reject("Invalid redirect received while downloading update.");
                            return;
                        }
                        currentUrl = new URL(url, location).toString();
                        continue;
                    }
                    break;
                }

                if (conn == null || responseCode != HttpURLConnection.HTTP_OK) {
                    call.reject("Download failed (HTTP " + responseCode + "). Please try again.");
                    return;
                }

                long totalBytes = conn.getContentLengthLong();
                long downloadedBytes = 0;
                int lastPercent = -1;

                try (InputStream in = new BufferedInputStream(conn.getInputStream());
                     FileOutputStream out = new FileOutputStream(apkFile)) {
                    byte[] buffer = new byte[8192];
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        out.write(buffer, 0, read);
                        downloadedBytes += read;
                        int percent = totalBytes > 0
                                ? (int) Math.min(100, (downloadedBytes * 100L) / totalBytes)
                                : -1;
                        if (percent != lastPercent || totalBytes <= 0) {
                            lastPercent = percent;
                            JSObject progress = new JSObject();
                            progress.put("progress", percent);
                            progress.put("downloadedBytes", downloadedBytes);
                            progress.put("totalBytes", totalBytes);
                            notifyListeners("downloadProgress", progress);
                        }
                    }
                    out.flush();
                }

                // Optional SHA-256 checksum verification from signed/published manifest
                if (expectedSha256 != null && !expectedSha256.trim().isEmpty()) {
                    String actualSha = computeSha256(apkFile);
                    if (!expectedSha256.trim().equalsIgnoreCase(actualSha)) {
                        //noinspection ResultOfMethodCallIgnored
                        apkFile.delete();
                        call.reject("APK checksum mismatch. Download may be corrupted or tampered with.");
                        return;
                    }
                }

                // Verify APK integrity, package ID, and versionCode before installing
                String validationError = verifyApk(context, apkFile);
                if (validationError != null) {
                    //noinspection ResultOfMethodCallIgnored
                    apkFile.delete();
                    call.reject(validationError);
                    return;
                }

                // Require user confirmation for unknown-app install permission on Android 8+
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                        && !context.getPackageManager().canRequestPackageInstalls()) {
                    Intent permIntent = new Intent(
                            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + context.getPackageName())
                    );
                    permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    context.startActivity(permIntent);

                    JSObject result = new JSObject();
                    result.put("status", "permission_required");
                    call.resolve(result);
                    return;
                }

                // Launch Android Package Installer (never silent, never uninstalls existing app)
                Uri apkUri = FileProvider.getUriForFile(
                        context,
                        context.getPackageName() + ".fileprovider",
                        apkFile
                );
                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(installIntent);

                JSObject result = new JSObject();
                result.put("status", "installer_launched");
                call.resolve(result);
            } catch (Exception e) {
                if (apkFile != null && apkFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    apkFile.delete();
                }
                String msg = e.getMessage() != null ? e.getMessage() : "Unable to download update.";
                call.reject(msg);
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        }).start();
    }

    private String verifyApk(Context context, File apkFile) {
        if (apkFile == null || !apkFile.exists() || apkFile.length() < 1024) {
            return "Downloaded update file is incomplete or corrupted.";
        }

        PackageManager pm = context.getPackageManager();
        PackageInfo archiveInfo = pm.getPackageArchiveInfo(apkFile.getAbsolutePath(), 0);
        if (archiveInfo == null || archiveInfo.packageName == null) {
            return "Downloaded file is not a valid Android APK package.";
        }

        String expectedPkg = context.getPackageName();
        if (!expectedPkg.equals(archiveInfo.packageName)) {
            return "Update package ID mismatch. Installation blocked for safety.";
        }

        try {
            PackageInfo installedInfo = pm.getPackageInfo(expectedPkg, 0);
            long archiveCode = getLongVersionCode(archiveInfo);
            long installedCode = getLongVersionCode(installedInfo);
            if (archiveCode <= installedCode) {
                return "Downloaded APK is not newer than the installed version.";
            }
        } catch (PackageManager.NameNotFoundException ignored) {
            // If current info cannot be read, allow package installer to validate
        }

        return null;
    }

    private String computeSha256(File file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (InputStream fis = new BufferedInputStream(new FileInputStream(file))) {
            byte[] buf = new byte[8192];
            int n;
            while ((n = fis.read(buf)) > 0) {
                digest.update(buf, 0, n);
            }
        }
        StringBuilder sb = new StringBuilder();
        for (byte b : digest.digest()) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }

    private long getLongVersionCode(PackageInfo info) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            return info.getLongVersionCode();
        }
        //noinspection deprecation
        return info.versionCode;
    }
}
