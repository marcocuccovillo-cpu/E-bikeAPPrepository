package com.voltpilot.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(VoltMediaPlugin.class);
        super.onCreate(savedInstanceState);
        // Gestisce i link "intent://" (Google Maps, Spotify) che la WebView da sola non sa aprire
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith("intent:")) return openIntentUrl(url);
                return super.shouldOverrideUrlLoading(view, request);
            }
        });
    }

    private boolean openIntentUrl(String url) {
        Intent intent;
        try {
            intent = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
        } catch (Exception e) {
            return true;
        }
        intent.addCategory(Intent.CATEGORY_BROWSABLE);
        intent.setComponent(null);
        intent.setSelector(null);
        try {
            startActivity(intent);
            return true;
        } catch (ActivityNotFoundException e) {
            // App non installata: prova senza pacchetto (es. apre il browser), poi lo Store
            String fallback = intent.getStringExtra("browser_fallback_url");
            String pkg = intent.getPackage();
            try {
                if (fallback != null) {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(fallback)));
                } else if (intent.getData() != null && pkg != null) {
                    Intent generic = new Intent(Intent.ACTION_VIEW, intent.getData());
                    try {
                        startActivity(generic);
                    } catch (ActivityNotFoundException e2) {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + pkg)));
                    }
                }
            } catch (ActivityNotFoundException ignored) { }
            return true;
        }
    }
}
