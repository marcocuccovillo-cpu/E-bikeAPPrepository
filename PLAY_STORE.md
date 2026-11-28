# VoltPilot su Google Play – cosa serve per pubblicare

## 1. Bloccanti (da risolvere prima di vendere)

### Servizi esterni gratuiti: le loro regole non permettono un'app a pagamento
L'app oggi usa servizi gratuiti pensati per uso personale o non commerciale:

| Funzione | Servizio attuale | Problema | Alternativa |
|---|---|---|---|
| Mappa | `tile.openstreetmap.org` | La policy OSM vieta l'uso intensivo da app; un'app venduta rischia il blocco | MapTiler, Stadia Maps, Thunderforest (piani a pagamento, chiave API) |
| Percorsi bici | `routing.openstreetmap.de` | Server di volontari, non per uso commerciale | OpenRouteService, GraphHopper, Mapbox Directions |
| Ricerca indirizzi | `nominatim.openstreetmap.org` | Max 1 richiesta/s, niente uso commerciale intensivo | Servizi di geocoding a pagamento (MapTiler, LocationIQ, Geoapify) |
| Meteo | Open-Meteo | Gratis solo per uso non commerciale | Piano commerciale Open-Meteo |
| Radar pioggia | RainViewer | Controllare i termini attuali dell'API | Piano a pagamento o rimozione |

Le chiavi API non vanno messe in chiaro nel codice: serve un piccolo proxy (es. Cloudflare Worker)
oppure chiavi limitate al pacchetto `com.voltpilot.app`.

### Chiave di firma
Per il Play Store **non usare** `android/app/voltpilot.keystore` (è pubblica nel repository).
1. Crea una chiave privata di upload (Android Studio → Build → Generate Signed Bundle, oppure `keytool`).
2. Salvala in un posto sicuro, con un backup: se la perdi non puoi più aggiornare l'app.
3. In GitHub → Settings → Secrets → Actions aggiungi:
   `ANDROID_KEYSTORE_BASE64` (il file in base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
4. Attiva **Play App Signing** in Play Console (Google custodisce la chiave finale).

Nota: l'APK attuale e quello del Play Store avranno firme diverse. Chi usa l'APK dovrà disinstallarlo
una volta (dopo un backup) prima di installare la versione dello Store.

### Identificativo dell'app
`com.voltpilot.app` diventa definitivo alla prima pubblicazione. Cambialo ora se preferisci un altro dominio
(es. `it.tuonome.voltpilot`): va modificato in `capacitor.config.json` e `android/app/build.gradle`.

## 2. Play Console (account sviluppatore: 25 $ una tantum)
- **Pacchetto**: carica `VoltPilot-playstore.aab` (lo trovi in ogni Release su GitHub).
- **Prezzo**: app a pagamento oppure gratuita con acquisto in-app. Serve un profilo pagamenti
  (attività/partita IVA per vendere dall'Italia).
- **Informativa privacy**: `privacy.html` (compila i campi tra [ ]). Una volta su `main` è online con GitHub Pages:
  `https://marcocuccovillo-cpu.github.io/E-bikeAPPrepository/privacy.html`.
- **Sicurezza dei dati**: dichiara posizione (funzionalità dell'app, non condivisa), nessun dato raccolto
  per pubblicità, dati non trasferiti a terzi tranne le richieste ai servizi mappe/meteo.
- **Accesso alle notifiche**: è consentito ma Google chiede che sia spiegato chiaramente. L'app mostra già
  una schermata che spiega a cosa serve prima di mandare alle impostazioni. Nella scheda dello Store citalo.
- **Posizione**: usata solo in primo piano. Niente posizione in background, quindi nessun modulo extra.
- **Test chiuso**: gli account sviluppatore personali nuovi devono fare un test chiuso con almeno
  12 tester per 14 giorni prima della produzione.
- **Scheda**: icona 512×512, grafica in evidenza 1024×500, almeno 2 screenshot telefono, descrizione breve e lunga.
- **Classificazione contenuti** e **pubblico di destinazione** (non per bambini).

## 3. Consigli per vendere
- Prova gratuita o versione base gratis + "Pro" in-app (BMS, percorsi, musica) converte meglio di un prezzo fisso.
- Controlla che il nome "VoltPilot" non sia già un marchio registrato nel tuo settore (EUIPO / UIBM).
- Avviso di sicurezza alla prima apertura: "non usare il telefono mentre guidi".
