// VoltPilot – funzioni solo per l'app Android:
//  • riquadro "In riproduzione" (Spotify, YouTube Music, ...) con comandi
//  • avvisi delle notifiche del telefono durante la guida
// Usa il plugin nativo VoltMedia (Accesso alle notifiche di Android). Nessun dato lascia il telefono.
(function () {
  'use strict';
  var Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;
  var VM = Cap.registerPlugin('VoltMedia');

  var SK = 'ebike-notify-settings';
  var cfg = { show: true, scope: 'messages', mediaCard: true };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(SK)) || {}); } catch (e) {}
  function save() { try { localStorage.setItem(SK, JSON.stringify(cfg)); } catch (e) {} }

  var MSG_PKG = /whatsapp|telegram|org\.thoughtcrime|signal|messaging|mms|sms|messenger|orca|instagram|viber|discord|skype|teams|gm$|android\.gm|email|outlook|dialer|telecom|incallui|contacts/i;
  var MSG_CAT = { msg: 1, call: 1, email: 1, missed_call: 1, reminder: 1, alarm: 1 };
  var NAMES = { 'com.whatsapp': 'WhatsApp', 'com.whatsapp.w4b': 'WhatsApp Business', 'org.telegram.messenger': 'Telegram', 'com.spotify.music': 'Spotify', 'com.google.android.apps.messaging': 'Messaggi', 'com.google.android.gm': 'Gmail', 'com.google.android.dialer': 'Telefono', 'com.facebook.orca': 'Messenger', 'com.instagram.android': 'Instagram', 'com.google.android.apps.youtube.music': 'YouTube Music' };
  var ICONS = { WhatsApp: '💬', Telegram: '✈️', Messaggi: '✉️', Gmail: '📧', Telefono: '📞', Messenger: '💬', Instagram: '📷' };
  function appName(o) { return o.app || NAMES[o.package] || (o.package || '').split('.').pop(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(ms) { if (!(ms > 0)) return '0:00'; var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  // ───────────── Stili ─────────────
  var css = document.createElement('style');
  css.textContent = [
    '#np-card{overflow:hidden;grid-column:1/-1;min-width:0}',
    '#np-card .np-row{display:flex;align-items:center;gap:12px;padding:10px 14px}',
    '#np-art{width:56px;height:56px;border-radius:10px;flex:none;background:var(--surface2) center/cover no-repeat;display:flex;align-items:center;justify-content:center;font-size:1.5rem;box-shadow:0 4px 14px rgba(0,0,0,.35)}',
    '#np-meta{flex:1;min-width:0}',
    '#np-title{font-family:Rajdhani,sans-serif;font-weight:700;font-size:1.05rem;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#np-artist{font-size:.8rem;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}',
    '#np-app{font-size:.6rem;letter-spacing:1.5px;text-transform:uppercase;color:var(--accent);margin-bottom:2px}',
    '#np-bar{height:3px;background:var(--surface2);margin:0 14px 10px;border-radius:2px;overflow:hidden}',
    '#np-bar>div{height:100%;width:0;background:linear-gradient(90deg,var(--accent),var(--accent2));transition:width 1s linear}',
    '.np-btns{display:flex;gap:4px;flex:none}',
    '.np-btn{width:40px;height:40px;border-radius:50%;border:1px solid var(--border);background:var(--surface2);color:var(--text);font-size:1.05rem;display:flex;align-items:center;justify-content:center;padding:0}',
    '.np-btn.main{width:50px;height:50px;background:var(--accent);color:#000;border:none;font-size:1.2rem}',
    '.np-btn:active{transform:scale(.92)}',
    '#np-setup{padding:12px 14px;display:flex;align-items:center;gap:12px}',
    '#np-setup button,.vpn-sheet button{min-height:44px;border-radius:10px;border:1px solid var(--accent);background:transparent;color:var(--accent);font-family:Rajdhani,sans-serif;font-weight:700;letter-spacing:1px;padding:0 14px}',
    '#vpn-toast{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translate(-50%,-140%);z-index:9000;width:min(520px,calc(100% - 24px));background:rgba(17,20,24,.96);color:#e8edf5;border:1px solid rgba(0,229,255,.35);border-radius:16px;padding:12px 14px;display:flex;gap:12px;align-items:flex-start;box-shadow:0 10px 30px rgba(0,0,0,.55);transition:transform .35s cubic-bezier(.2,.9,.3,1.2);backdrop-filter:blur(10px)}',
    '#vpn-toast.on{transform:translate(-50%,0)}',
    '#vpn-toast .i{font-size:1.6rem;line-height:1}',
    '#vpn-toast .a{font-size:.62rem;letter-spacing:1.5px;text-transform:uppercase;color:#00e5ff}',
    '#vpn-toast .t{font-family:Rajdhani,sans-serif;font-weight:700;font-size:1.05rem;margin-top:1px}',
    '#vpn-toast .x{font-size:.9rem;color:#b8c2d0;margin-top:2px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
    '#vpn-toast .n{margin-left:auto;font-size:.7rem;color:#8a96a3;white-space:nowrap}',
    '.vpn-ov{position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}',
    '.vpn-sheet{background:var(--surface);color:var(--text);width:100%;max-width:560px;max-height:85vh;overflow:auto;border-radius:18px 18px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px}',
    '.vpn-sheet h3{margin:0;font-family:Rajdhani,sans-serif;font-size:1.2rem;letter-spacing:1px}',
    '.vpn-sheet ol{margin:0;padding-left:20px;font-size:.88rem;line-height:1.5;color:var(--text)}',
    '.vpn-sheet .muted{font-size:.78rem;color:var(--muted);line-height:1.4}',
    '.vpn-opt{display:flex;align-items:center;gap:10px;min-height:44px;font-size:.92rem}',
    '.vpn-opt input{width:22px;height:22px;accent-color:var(--accent)}',
    '.vpn-ok{color:var(--accent2);font-weight:700}'
  ].join('\n');
  document.head.appendChild(css);

  // ───────────── Riquadro "In riproduzione" ─────────────
  var card = document.createElement('div');
  card.className = 'section'; card.id = 'np-card';
  card.innerHTML =
    '<div class="np-row" id="np-play" style="display:none">' +
      '<div id="np-art">🎵</div>' +
      '<div id="np-meta"><div id="np-app">In riproduzione</div><div id="np-title">—</div><div id="np-artist"></div></div>' +
      '<div class="np-btns"><button class="np-btn" data-a="previous" aria-label="Precedente">⏮</button><button class="np-btn main" data-a="toggle" id="np-tg" aria-label="Play/Pausa">▶</button><button class="np-btn" data-a="next" aria-label="Successivo">⏭</button></div>' +
    '</div>' +
    '<div id="np-bar" style="display:none"><div></div></div>' +
    '<div id="np-idle" class="np-row" style="display:none"><div id="np-art2" style="font-size:1.4rem">🎵</div><div style="flex:1;font-size:.82rem;color:var(--muted)">Nessuna musica in riproduzione. Avvia Spotify o un\'altra app musicale.</div><button class="np-btn" id="np-cfg2" aria-label="Impostazioni">⚙</button></div>' +
    '<div id="np-setup" style="display:none"><div style="font-size:1.4rem">🎵</div><div style="flex:1;font-size:.82rem;color:var(--muted)">Mostra la musica di Spotify e le notifiche dei messaggi qui sulla dashboard.</div><button id="np-enable">ATTIVA</button></div>';

  function mountCard() {
    var slot = document.getElementById('hud-media');
    if (slot) { slot.appendChild(card); return; }
    var after = document.getElementById('extra-section') || document.getElementById('weather-section');
    if (after && after.parentNode) after.parentNode.insertBefore(card, after.nextSibling);
    else (document.getElementById('main-content') || document.body).appendChild(card);
  }

  var np = { active: false }, npAt = 0, granted = false;
  function $(id) { return document.getElementById(id); }

  function render() {
    card.style.display = cfg.mediaCard ? '' : 'none';
    $('np-setup').style.display = granted ? 'none' : 'flex';
    var on = granted && np.active && (np.title || np.artist);
    $('np-play').style.display = on ? 'flex' : 'none';
    $('np-bar').style.display = on && np.duration > 0 ? '' : 'none';
    $('np-idle').style.display = granted && !on ? 'flex' : 'none';
    if (!on) return;
    $('np-app').textContent = (np.playing ? '▶ ' : '❚❚ ') + (appName(np) || 'In riproduzione');
    $('np-title').textContent = np.title || '—';
    $('np-artist').textContent = [np.artist, np.album].filter(Boolean).join(' · ');
    var art = $('np-art');
    if (np.art) { art.style.backgroundImage = 'url(' + np.art + ')'; art.textContent = ''; }
    else { art.style.backgroundImage = ''; art.textContent = '🎵'; }
    $('np-tg').textContent = np.playing ? '❚❚' : '▶';
    card.querySelector('[data-a=previous]').style.visibility = np.canPrev === false ? 'hidden' : '';
    card.querySelector('[data-a=next]').style.visibility = np.canNext === false ? 'hidden' : '';
    tick();
  }
  function tick() {
    if (!np.active || !(np.duration > 0)) return;
    var pos = (np.position || 0) + (np.playing ? Date.now() - npAt : 0);
    $('np-bar').firstChild.style.width = Math.min(100, pos / np.duration * 100).toFixed(1) + '%';
  }
  setInterval(tick, 1000);

  card.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]');
    if (b) {
      var a = b.getAttribute('data-a');
      if (a === 'toggle') { np.playing = !np.playing; np.position = (np.position || 0) + (Date.now() - npAt); npAt = Date.now(); render(); }
      VM.control({ action: a }).catch(function () {});
      return;
    }
    if (e.target.closest('#np-enable')) openSetup();
    else if (e.target.closest('#np-cfg2')) openSettings();
    else if (e.target.closest('#np-play') && np.package) openPkg(np.package);
  });
  function openPkg(pkg) { VM.openApp({ package: pkg }).catch(function () {}); }

  // ───────────── Fogli: attivazione e impostazioni ─────────────
  function sheet(html) {
    var ov = document.createElement('div'); ov.className = 'vpn-ov';
    ov.innerHTML = '<div class="vpn-sheet">' + html + '</div>';
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('[data-close]')) ov.remove(); });
    document.body.appendChild(ov);
    return ov;
  }
  var sdk = 0;
  function openSetup() {
    var restricted = sdk >= 33;
    var ov = sheet(
      '<h3>🎵 Musica e notifiche</h3>' +
      '<div class="muted">VoltPilot legge il brano in riproduzione e le notifiche (es. WhatsApp) per mostrarli in grande durante la guida. Tutto resta sul telefono: nessun dato viene inviato.</div>' +
      '<ol>' +
        (restricted ? '<li>Se l\'interruttore è grigio: <b>Impostazioni app</b> → menu <b>⋮</b> in alto → <b>Consenti impostazioni con limitazioni</b>.</li>' : '') +
        '<li>Tocca <b>Apri impostazioni</b> e attiva <b>VoltPilot</b> in "Accesso alle notifiche".</li>' +
        '<li>Torna nell\'app: il riquadro musica si attiva da solo.</li>' +
      '</ol>' +
      '<button id="vpn-go">APRI IMPOSTAZIONI</button>' +
      (restricted ? '<button id="vpn-app">IMPOSTAZIONI APP (sblocco)</button>' : '') +
      '<button data-close style="border-color:var(--border);color:var(--muted)">CHIUDI</button>');
    ov.querySelector('#vpn-go').onclick = function () { VM.openSettings().catch(function () {}); ov.remove(); };
    if (ov.querySelector('#vpn-app')) ov.querySelector('#vpn-app').onclick = function () { VM.openAppDetails().catch(function () {}); };
  }
  function openSettings() {
    var ov = sheet(
      '<h3>🔔 Musica e notifiche</h3>' +
      '<div class="muted">Accesso alle notifiche: ' + (granted ? '<span class="vpn-ok">attivo</span>' : 'non attivo') + '</div>' +
      '<label class="vpn-opt"><input type="checkbox" id="o-card"' + (cfg.mediaCard ? ' checked' : '') + '> Riquadro "In riproduzione"</label>' +
      '<label class="vpn-opt"><input type="checkbox" id="o-show"' + (cfg.show ? ' checked' : '') + '> Mostra le notifiche durante la guida</label>' +
      '<label class="vpn-opt"><input type="radio" name="o-sc" value="messages"' + (cfg.scope !== 'all' ? ' checked' : '') + '> Solo messaggi, chiamate ed email</label>' +
      '<label class="vpn-opt"><input type="radio" name="o-sc" value="all"' + (cfg.scope === 'all' ? ' checked' : '') + '> Tutte le app</label>' +
      '<button id="o-perm">' + (granted ? 'GESTISCI ACCESSO NOTIFICHE' : 'ATTIVA ACCESSO NOTIFICHE') + '</button>' +
      '<button data-close style="border-color:var(--border);color:var(--muted)">FATTO</button>');
    ov.addEventListener('change', function () {
      cfg.mediaCard = ov.querySelector('#o-card').checked;
      cfg.show = ov.querySelector('#o-show').checked;
      cfg.scope = ov.querySelector('input[name=o-sc]:checked').value;
      save(); render();
    });
    ov.querySelector('#o-perm').onclick = function () { ov.remove(); granted ? VM.openSettings().catch(function () {}) : openSetup(); };
  }
  window.openNotifySettings = openSettings;

  // ───────────── Avviso notifiche ─────────────
  var toastEl = null, hideT = null, last = {};
  function showNotification(o) {
    if (!cfg.show) return;
    if (cfg.scope !== 'all' && !MSG_CAT[o.category] && !MSG_PKG.test(o.package || '')) return;
    var sig = o.package + '|' + o.title + '|' + o.text;
    if (last[sig] && Date.now() - last[sig] < 15000) return;
    last[sig] = Date.now();
    if (!toastEl) {
      toastEl = document.createElement('div'); toastEl.id = 'vpn-toast';
      toastEl.addEventListener('click', function () { toastEl.classList.remove('on'); if (toastEl._pkg) openPkg(toastEl._pkg); });
      document.body.appendChild(toastEl);
    }
    var name = appName(o);
    toastEl._pkg = o.package;
    toastEl.innerHTML = '<div class="i">' + (ICONS[name] || (o.category === 'call' ? '📞' : '🔔')) + '</div>' +
      '<div style="flex:1;min-width:0"><div style="display:flex;gap:8px"><span class="a">' + esc(name) + '</span><span class="n">ora</span></div>' +
      '<div class="t">' + esc(o.title) + '</div><div class="x">' + esc(o.text) + '</div></div>';
    clearTimeout(hideT);
    requestAnimationFrame(function () { toastEl.classList.add('on'); });
    try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
    hideT = setTimeout(function () { toastEl.classList.remove('on'); }, o.category === 'call' ? 12000 : 7000);
  }

  // ───────────── Collegamento al plugin ─────────────
  function setNp(o) { np = o || { active: false }; npAt = Date.now(); if (o && typeof o.granted === 'boolean') granted = o.granted; render(); }
  function refresh() {
    VM.getStatus().then(function (s) { granted = !!s.granted; sdk = s.sdk || 0; render(); if (granted) return VM.getNowPlaying().then(setNp); }).catch(function () {});
  }
  function init() {
    mountCard(); render();
    VM.addListener('nowPlaying', setNp);
    VM.addListener('status', function (s) { granted = !!s.granted; render(); });
    VM.addListener('notification', showNotification);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
