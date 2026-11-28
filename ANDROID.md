# VoltPilot – app Android (APK)

L'APK viene creato automaticamente da GitHub Actions (`.github/workflows/android-apk.yml`)
a ogni push: lo trovi in **Releases** come `VoltPilot.apk`.

## Installare
1. Dal telefono apri la pagina *Releases* del repository e scarica `VoltPilot.apk`.
2. Aprilo e consenti "Installa app sconosciute" quando Android lo chiede.
3. Al primo avvio concedi Posizione (GPS) e Dispositivi nelle vicinanze (Bluetooth BMS).

## Come funziona
- L'app è la stessa PWA (`index.html`) dentro Capacitor; i file sono nell'APK, quindi parte anche offline.
- `native-bridge.js` (incluso solo nell'APK) sostituisce le API che la WebView di Android non ha:
  Web Bluetooth → plugin BLE nativo (con selettore dispositivi), condivisione/salvataggio backup →
  foglio di condivisione Android, schermo sempre acceso → KeepAwake.
- Nota: i dati salvati nella PWA del browser non passano da soli all'app: usa *Backup* → *Ripristina*.

## Compilare in locale
Servono Node 22, JDK 21 e Android SDK: `npm ci && npm run apk`
(APK in `android/app/build/outputs/apk/release/`).

## Firma
Di default l'APK è firmato con `android/app/voltpilot.keystore` (password `voltpilot`), così ogni
aggiornamento si installa sopra il precedente. Per una chiave privata imposta i Secrets
`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`
(cambiare chiave richiede di disinstallare una volta l'app).
