// Prepara www/ (la cartella che Capacitor mette nell'APK Android) a partire dai file della PWA.
// La PWA nella root resta invariata: solo la copia per l'app riceve capacitor.js + native-bridge.js.
import { rmSync, mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs';

const files = ['manifest.webmanifest', 'sw.js', 'native-bridge.js', 'native-features.js',
  'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of files) copyFileSync(f, 'www/' + f);
copyFileSync('node_modules/@capacitor/core/dist/capacitor.js', 'www/capacitor.js');

const html = readFileSync('index.html', 'utf8');
const tag = '<script src="capacitor.js"></script>\n<script src="native-bridge.js"></script>\n<script src="native-features.js" defer></script>\n';
if (!/<head[^>]*>/i.test(html)) throw new Error('index.html senza <head>');
writeFileSync('www/index.html', html.replace(/<head[^>]*>/i, m => m + '\n' + tag));
console.log('www/ pronto');
