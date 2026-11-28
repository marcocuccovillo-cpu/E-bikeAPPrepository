package com.voltpilot.app;

import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/**
 * Servizio di sistema "Accesso alle notifiche": riceve le notifiche del telefono e
 * abilita la lettura delle sessioni multimediali (Spotify, YouTube Music, ...).
 * Inoltra tutto al plugin VoltMedia; niente lascia il telefono.
 */
public class VpNotificationListener extends NotificationListenerService {

    static volatile VpNotificationListener instance;

    @Override
    public void onListenerConnected() {
        instance = this;
        VoltMediaPlugin p = VoltMediaPlugin.current;
        if (p != null) p.onListenerChanged();
    }

    @Override
    public void onListenerDisconnected() {
        instance = null;
        VoltMediaPlugin p = VoltMediaPlugin.current;
        if (p != null) p.onListenerChanged();
    }

    @Override
    public void onDestroy() {
        instance = null;
        super.onDestroy();
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        VoltMediaPlugin p = VoltMediaPlugin.current;
        if (p != null) p.onNotificationPosted(sbn);
    }

    @Override
    public void onNotificationRemoved(StatusBarNotification sbn) {
        VoltMediaPlugin p = VoltMediaPlugin.current;
        if (p != null) p.onNotificationRemoved(sbn);
    }
}
