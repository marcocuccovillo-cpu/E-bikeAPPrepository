package com.voltpilot.app;

import android.app.Notification;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.service.notification.StatusBarNotification;
import android.util.Base64;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.util.List;

/** Musica in riproduzione + notifiche del telefono, esposte a JavaScript come plugin "VoltMedia". */
@CapacitorPlugin(name = "VoltMedia")
public class VoltMediaPlugin extends Plugin {

    static volatile VoltMediaPlugin current;

    private final Handler main = new Handler(Looper.getMainLooper());
    private MediaSessionManager msm;
    private MediaSessionManager.OnActiveSessionsChangedListener sessionsListener;
    private MediaController controller;
    private MediaController.Callback controllerCb;
    private String artKey;
    private String artData;

    @Override
    public void load() {
        current = this;
        startMedia();
    }

    @Override
    protected void handleOnResume() {
        startMedia();
        emitStatus();
    }

    @Override
    protected void handleOnDestroy() {
        stopMedia();
        if (current == this) current = null;
    }

    // ───────────── Permesso ─────────────

    private boolean granted() {
        Context c = getContext();
        return NotificationManagerCompat.getEnabledListenerPackages(c).contains(c.getPackageName());
    }

    private ComponentName listenerComponent() {
        return new ComponentName(getContext(), VpNotificationListener.class);
    }

    private JSObject status() {
        JSObject o = new JSObject();
        o.put("granted", granted());
        o.put("connected", VpNotificationListener.instance != null);
        o.put("sdk", Build.VERSION.SDK_INT);
        return o;
    }

    private void emitStatus() {
        notifyListeners("status", status());
    }

    void onListenerChanged() {
        main.post(() -> {
            startMedia();
            emitStatus();
        });
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(status());
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        Context c = getContext();
        Intent i = null;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            i = new Intent("android.settings.NOTIFICATION_LISTENER_DETAIL_SETTINGS");
            i.putExtra("android.provider.extra.NOTIFICATION_LISTENER_COMPONENT_NAME", listenerComponent().flattenToString());
        }
        try {
            if (i == null) throw new Exception();
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
        } catch (Exception e) {
            Intent g = new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS");
            g.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(g);
        }
        call.resolve();
    }

    @PluginMethod
    public void openAppDetails(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    @PluginMethod
    public void openApp(PluginCall call) {
        String pkg = call.getString("package", "");
        Intent i = getContext().getPackageManager().getLaunchIntentForPackage(pkg);
        if (i == null) {
            call.reject("App non trovata");
            return;
        }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    // ───────────── Musica ─────────────

    private void startMedia() {
        if (!granted()) {
            stopMedia();
            return;
        }
        try {
            if (msm == null) msm = (MediaSessionManager) getContext().getSystemService(Context.MEDIA_SESSION_SERVICE);
            if (sessionsListener == null) {
                sessionsListener = this::pickController;
                msm.addOnActiveSessionsChangedListener(sessionsListener, listenerComponent(), main);
            }
            pickController(msm.getActiveSessions(listenerComponent()));
        } catch (SecurityException e) {
            // il servizio non è ancora collegato: riproveremo a onListenerConnected
        }
    }

    private void stopMedia() {
        if (msm != null && sessionsListener != null) {
            try { msm.removeOnActiveSessionsChangedListener(sessionsListener); } catch (Exception ignored) { }
        }
        sessionsListener = null;
        setController(null);
    }

    private static boolean isPlaying(MediaController mc) {
        PlaybackState s = mc.getPlaybackState();
        return s != null && (s.getState() == PlaybackState.STATE_PLAYING || s.getState() == PlaybackState.STATE_BUFFERING);
    }

    private void pickController(List<MediaController> list) {
        MediaController best = null;
        if (list != null) {
            for (MediaController mc : list) {
                if (mc.getPackageName().equals(getContext().getPackageName())) continue;
                if (isPlaying(mc)) { best = mc; break; }
                if (best == null) best = mc;
            }
        }
        // resta sulla sessione attuale se è ancora attiva e nessun'altra sta suonando
        if (best != null && controller != null && !isPlaying(best)) {
            for (MediaController mc : list) if (mc.getSessionToken().equals(controller.getSessionToken())) best = mc;
        }
        if (best == null || controller == null || !best.getSessionToken().equals(controller.getSessionToken())) setController(best);
        emitNowPlaying();
    }

    private void setController(MediaController mc) {
        if (controller != null && controllerCb != null) controller.unregisterCallback(controllerCb);
        controller = mc;
        controllerCb = null;
        if (mc != null) {
            controllerCb = new MediaController.Callback() {
                @Override public void onPlaybackStateChanged(PlaybackState state) { emitNowPlaying(); }
                @Override public void onMetadataChanged(MediaMetadata metadata) { emitNowPlaying(); }
                @Override public void onSessionDestroyed() { main.post(() -> { setController(null); startMedia(); }); }
            };
            mc.registerCallback(controllerCb, main);
        }
    }

    private void emitNowPlaying() {
        notifyListeners("nowPlaying", nowPlaying());
    }

    private String appLabel(String pkg, ApplicationInfo hint) {
        PackageManager pm = getContext().getPackageManager();
        try {
            if (hint != null) return hint.loadLabel(pm).toString();
            return pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString();
        } catch (Exception e) {
            return "";
        }
    }

    private JSObject nowPlaying() {
        JSObject o = new JSObject();
        MediaController mc = controller;
        o.put("granted", granted());
        if (mc == null) {
            o.put("active", false);
            return o;
        }
        MediaMetadata md = mc.getMetadata();
        PlaybackState st = mc.getPlaybackState();
        o.put("active", md != null);
        o.put("package", mc.getPackageName());
        o.put("app", appLabel(mc.getPackageName(), null));
        o.put("playing", isPlaying(mc));
        if (md != null) {
            o.put("title", str(md.getString(MediaMetadata.METADATA_KEY_TITLE), md.getString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE)));
            o.put("artist", str(md.getString(MediaMetadata.METADATA_KEY_ARTIST), md.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST)));
            o.put("album", str(md.getString(MediaMetadata.METADATA_KEY_ALBUM), ""));
            o.put("duration", md.getLong(MediaMetadata.METADATA_KEY_DURATION));
            o.put("art", art(md));
        }
        if (st != null) {
            long pos = st.getPosition();
            if (st.getState() == PlaybackState.STATE_PLAYING && st.getLastPositionUpdateTime() > 0) {
                pos += (long) ((SystemClock.elapsedRealtime() - st.getLastPositionUpdateTime()) * st.getPlaybackSpeed());
            }
            o.put("position", Math.max(0, pos));
            long a = st.getActions();
            o.put("canNext", (a & PlaybackState.ACTION_SKIP_TO_NEXT) != 0);
            o.put("canPrev", (a & PlaybackState.ACTION_SKIP_TO_PREVIOUS) != 0);
        }
        return o;
    }

    private static String str(String a, String b) {
        return a != null && !a.isEmpty() ? a : (b != null ? b : "");
    }

    private String art(MediaMetadata md) {
        String key = md.getString(MediaMetadata.METADATA_KEY_TITLE) + "|" + md.getString(MediaMetadata.METADATA_KEY_ALBUM);
        if (key.equals(artKey)) return artData;
        Bitmap b = md.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART);
        if (b == null) b = md.getBitmap(MediaMetadata.METADATA_KEY_ART);
        if (b == null) b = md.getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON);
        String data = "";
        if (b != null) {
            try {
                int s = 256;
                Bitmap sc = Bitmap.createScaledBitmap(b, s, Math.max(1, b.getHeight() * s / Math.max(1, b.getWidth())), true);
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                sc.compress(Bitmap.CompressFormat.JPEG, 82, bos);
                data = "data:image/jpeg;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
            } catch (Exception ignored) { }
        }
        artKey = key;
        artData = data;
        return data;
    }

    @PluginMethod
    public void getNowPlaying(PluginCall call) {
        startMedia();
        call.resolve(nowPlaying());
    }

    @PluginMethod
    public void control(PluginCall call) {
        MediaController mc = controller;
        if (mc == null) {
            call.reject("Nessuna musica attiva");
            return;
        }
        MediaController.TransportControls t = mc.getTransportControls();
        String a = call.getString("action", "toggle");
        switch (a) {
            case "play": t.play(); break;
            case "pause": t.pause(); break;
            case "next": t.skipToNext(); break;
            case "previous": t.skipToPrevious(); break;
            default: if (isPlaying(mc)) t.pause(); else t.play();
        }
        call.resolve();
    }

    // ───────────── Notifiche ─────────────

    void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null) return;
        Notification n = sbn.getNotification();
        if (n == null) return;
        Bundle ex = n.extras;
        // le notifiche dei lettori musicali aggiornano la sessione: ricontrolla la musica
        if (ex != null && ex.containsKey(Notification.EXTRA_MEDIA_SESSION)) {
            main.post(this::startMedia);
            return;
        }
        if (sbn.getPackageName().equals(getContext().getPackageName())) return;
        if (sbn.isOngoing() || (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
        if (Notification.CATEGORY_PROGRESS.equals(n.category) || Notification.CATEGORY_TRANSPORT.equals(n.category)
                || Notification.CATEGORY_SERVICE.equals(n.category) || Notification.CATEGORY_SYSTEM.equals(n.category)) return;
        if (ex == null) return;
        CharSequence title = ex.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence text = ex.getCharSequence(Notification.EXTRA_BIG_TEXT);
        if (text == null) text = ex.getCharSequence(Notification.EXTRA_TEXT);
        if (title == null && text == null) return;
        ApplicationInfo ai = null;
        try { ai = ex.getParcelable("android.appInfo"); } catch (Exception ignored) { }

        JSObject o = new JSObject();
        o.put("key", sbn.getKey());
        o.put("package", sbn.getPackageName());
        o.put("app", appLabel(sbn.getPackageName(), ai));
        o.put("title", title != null ? title.toString() : "");
        o.put("text", text != null ? text.toString() : "");
        o.put("category", n.category != null ? n.category : "");
        o.put("time", sbn.getPostTime());
        notifyListeners("notification", o);
    }

    void onNotificationRemoved(StatusBarNotification sbn) {
        if (sbn == null) return;
        JSObject o = new JSObject();
        o.put("key", sbn.getKey());
        notifyListeners("notificationRemoved", o);
    }
}
