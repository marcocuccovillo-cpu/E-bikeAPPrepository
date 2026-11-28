// Prepara www/ (la cartella che Capacitor mette nell'APK Android) a partire dai file della PWA.
// La PWA nella root resta invariata: solo la copia per l'app riceve capacitor.js + native-bridge.js.
import { rmSync, mkdirSync, copyFileSync, cpSync, readFileSync, writeFileSync } from 'node:fs';

const files = ['manifest.webmanifest', 'sw.js', 'native-bridge.js', 'native-features.js', 'hud.css', 'hud.js', 'pointer.js',
  'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of files) copyFileSync(f, 'www/' + f);
copyFileSync('node_modules/@capacitor/core/dist/capacitor.js', 'www/capacitor.js');
// Leaflet dentro l'APK: la mappa e gli strumenti partono anche senza rete
mkdirSync('www/lib/leaflet', { recursive: true });
for (const f of ['leaflet.js', 'leaflet.css']) copyFileSync('node_modules/leaflet/dist/' + f, 'www/lib/leaflet/' + f);
cpSync('node_modules/leaflet/dist/images', 'www/lib/leaflet/images', { recursive: true });
copyFileSync('node_modules/leaflet-rotate/dist/leaflet-rotate-src.js', 'www/lib/leaflet/leaflet-rotate.js');

const html = readFileSync('index.html', 'utf8')
  .replace('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css', 'lib/leaflet/leaflet.css')
  .replace('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', 'lib/leaflet/leaflet.js')
  .replace('https://unpkg.com/leaflet-rotate@0.2.8/dist/leaflet-rotate-src.js', 'lib/leaflet/leaflet-rotate.js');
if (html.includes('cdnjs.cloudflare.com/ajax/libs/leaflet')) throw new Error('Leaflet CDN non sostituito');
const tag = '<script src="capacitor.js"></script>\n<script src="native-bridge.js"></script>\n<script src="native-features.js" defer></script>\n';
if (!/<head[^>]*>/i.test(html)) throw new Error('index.html senza <head>');
writeFileSync('www/index.html', html.replace(/<head[^>]*>/i, m => m + '\n' + tag));
console.log('www/ pronto');
