// VoltPilot · tema "Map-first HUD".
// Riorganizza l'interfaccia esistente: la logica (GPS, BMS, navigazione, garage…) resta
// quella di index.html; qui si spostano gli elementi e si creano comandi che richiamano i tasti originali.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var body = document.body;
  body.classList.add('hud');

  var I = {
    bt: '<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',
    play: '<path d="M7 4v16l13-8L7 4Z"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    nav: '<path d="M3 11 22 2l-9 19-2-8-8-2Z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    rain: '<path d="M20 15.5A4.5 4.5 0 0 0 17.5 7h-1.3A7 7 0 1 0 4 13"/><path d="M8 19v2M12 17v2M16 19v2"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
    reset: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    theme: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    wake: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    home: '<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    pin: '<path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/>',
    heat: '<path d="M12 22a7 7 0 0 0 7-7c0-4-3-6-4-9-1 2-2 3-4 3 0-2 0-4-2-6-1 4-4 6-4 12a7 7 0 0 0 7 7Z"/>',
    bike: '<circle cx="5.5" cy="17" r="3.5"/><circle cx="18.5" cy="17" r="3.5"/><path d="M5.5 17 9 9h6l3.5 8M9 9 12 17h-1M15 9l-1-3h-3"/>',
    save: '<path d="M5 3h11l5 5v13H3V3h2Z"/><path d="M7 3v6h8V3M7 21v-7h10v7"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    share: '<path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><path d="M12 7v6M9 10h6"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    batt: '<rect x="2" y="7" width="18" height="10" rx="2"/><path d="M22 11v2M6 10v4M10 10v4"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
    odo: '<path d="M12 14l4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    partly: '<path d="M12 2v2M4.9 4.9l1.4 1.4M2 12h2M19.1 4.9l-1.4 1.4"/><path d="M15.9 9.5A4 4 0 0 0 8 12"/><path d="M17 20H9a4 4 0 1 1 .9-7.9A5 5 0 0 1 19 14a3 3 0 0 1-2 6Z"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9Z"/>',
    fog: '<path d="M4 14h16M4 18h12M6 10h14"/>',
    drops: '<path d="M20 15.5A4.5 4.5 0 0 0 17.5 7h-1.3A7 7 0 1 0 4 13"/><path d="M8 19v2M12 17v2M16 19v2"/>',
    snow: '<path d="M12 2v20M4.9 7l14.2 10M4.9 17 19.1 7"/>',
    storm: '<path d="M19 16.9A5 5 0 0 0 18 7h-1.3A8 8 0 1 0 4 15.3"/><path d="m13 11-4 6h6l-4 6"/>',
    pointer: '<path d="M12 2 19 21 12 17 5 21Z"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
    therm: '<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0Z"/>'
  };
  var WX = { '☀️': 'sun', '🌤️': 'partly', '⛅': 'partly', '☁️': 'cloud', '🌫️': 'fog', '🌦️': 'drops', '🌧️': 'drops', '❄️': 'snow', '⛈️': 'storm' };
  function svg(name, w) { return '<svg viewBox="0 0 24 24" width="' + (w || 22) + '" height="' + (w || 22) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[name] + '</svg>'; }
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  function click(id) { var b = $(id); if (b) b.click(); }

  // ───────── font ─────────
  if (!document.querySelector('link[href*="family=Sora"]')) {
    document.head.appendChild(el('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700&display=swap' }));
  }

  // ───────── struttura ─────────
  body.appendChild(el('div', { id: 'hud-fade' }));

  var top = el('div', { id: 'hud-top' });
  var header = document.querySelector('header');
  if (header) top.appendChild(header);
  var clock = el('div', { id: 'hud-clock', class: 'hud-glass num' }, '<span id="hud-time">--:--</span><small id="hud-temp"></small>');
  top.appendChild(clock);
  body.appendChild(top);

  var fab = el('div', { id: 'hud-fab' });
  if ($('recenter')) fab.appendChild($('recenter'));
  var fabRain = el('button', { class: 'hud-fab hud-glass', 'aria-label': 'Radar pioggia', type: 'button' }, svg('rain'));
  fabRain.onclick = function () { click('btn-rain'); };
  if ($('btn-rain')) fab.appendChild(fabRain);
  body.appendChild(fab);

  var bottom = el('div', { id: 'hud-bottom' });
  bottom.innerHTML =
    '<nav id="hud-dock" class="hud-glass" aria-label="Comandi principali">' +
      '<button class="hud-dk" id="hud-d-bt" type="button">' + svg('bt') + '<span>BMS</span></button>' +
      '<button class="hud-dk primary" id="hud-d-gps" type="button">' + svg('play') + '<span>Avvia</span></button>' +
      '<button class="hud-dk" id="hud-d-nav" type="button">' + svg('nav') + '<span>Naviga</span></button>' +
      '<button class="hud-dk" id="hud-d-tel" type="button">' + svg('phone') + '<span>Telefono</span></button>' +
      '<button class="hud-dk" id="hud-d-more" type="button" aria-haspopup="dialog">' + svg('grid') + '<span>Altro</span></button>' +
    '</nav>' +
    '<div id="hud-main">' +
    '<div id="hud-media"></div>' +
    '<div id="hud-info">' +
      '<button id="hud-cmp" class="hud-glass hud-chip" type="button" aria-label="Bussola e destinazioni">' +
        '<svg class="dial" viewBox="0 0 100 100" width="40" height="40" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="var(--border)" stroke-width="6"/>' +
        '<text x="50" y="27" text-anchor="middle" font-size="20" font-weight="700" fill="var(--muted)">N</text>' +
        '<g id="hud-needle"><polygon points="50,14 60,56 50,48 40,56" fill="var(--accent)"/></g><g id="hud-dest" style="display:none"><circle cx="50" cy="8" r="8" fill="var(--warn)"/></g></svg>' +
        '<span class="tx"><b id="hud-head">—</b><small id="hud-dst">bussola</small></span></button>' +
      '<div id="hud-wx" class="hud-glass hud-chip"><span id="hud-wxi" class="ic">' + svg('therm', 24) + '</span><span class="tx"><b id="hud-tmp">—°</b><small id="hud-wxd">meteo</small></span></div>' +
      '<button id="hud-odo" class="hud-glass hud-chip" type="button" aria-label="Km totali percorsi"><span class="ic">' + svg('odo', 24) + '</span><span class="tx"><b id="hud-tot">—</b><small>km totali</small></span></button>' +
      '<button id="hud-sun" class="hud-glass hud-chip" type="button" aria-label="Modalità giorno o notte"><span class="ic" id="hud-sun-i">' + svg('moon', 24) + '</span><span class="tx"><b id="hud-sun-t">Notte</b><small>tema</small></span></button>' +
      '<button id="hud-wake" class="hud-glass hud-chip" type="button" aria-label="Schermo sempre acceso"><span class="ic">' + svg('wake', 24) + '</span><span class="tx"><b id="hud-wake-t">Auto</b><small>schermo</small></span></button>' +
    '</div>' +
    '<div id="hud-cluster">' +
      '<div id="hud-speed" class="hud-glass"><div class="v" id="hud-v">0</div><div class="u">km/h</div><div class="u">media <b id="hud-avg">—</b> · <b id="hud-dist">0,00 km</b></div></div>' +
      '<button id="hud-batt" class="hud-glass" type="button" aria-label="Batteria e dettagli">' +
        '<div id="hud-ring"><svg width="92" height="92" viewBox="0 0 92 92" fill="none" aria-hidden="true"><circle cx="46" cy="46" r="38" stroke="var(--surface2)" stroke-width="8"/>' +
        '<circle id="hud-arc" cx="46" cy="46" r="38" stroke="var(--accent)" stroke-width="8" stroke-linecap="round" stroke-dasharray="0 239" transform="rotate(-90 46 46)" style="transition:stroke-dasharray .6s"/></svg>' +
        '<div class="c"><div class="p" id="hud-pct">—</div><div class="s" id="hud-sub">batteria</div></div></div>' +
        '<div class="r" id="hud-range">Collega il BMS</div>' +
      '</button>' +
    '</div>' +
    '</div>';
  body.appendChild(bottom);
  var top2 = el('div', { id: 'hud-top2' });
  top2.appendChild($('hud-cmp')); top2.appendChild($('hud-wx'));
  body.appendChild(top2);

  // ───────── foglio "Altro" ─────────
  var scrim = el('div', { id: 'hud-scrim' });
  var sheet = el('div', { id: 'hud-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Dettagli e strumenti' });
  sheet.innerHTML = '<div class="grab"></div><div class="hd"><b>Dettagli e strumenti</b><button class="hud-x" id="hud-x" type="button" aria-label="Chiudi">' + svg('close', 20) + '</button></div>' +
    '<h5>Strumenti</h5><div id="hud-tools"></div><div id="hud-details"></div>';
  body.appendChild(scrim); body.appendChild(sheet);

  var details = sheet.querySelector('#hud-details');
  ['batt-section', 'cells-section'].forEach(function (id) {
    var n = $(id); if (n) details.appendChild(n);
  });
  // riquadri già mostrati sul cruscotto: restano nel DOM (li aggiorna la logica) ma nascosti
  var hold = el('div', { id: 'hud-hold', hidden: '' });
  ['trip-section', 'extra-section', 'weather-section', 'compass-section'].forEach(function (id) {
    var n = $(id); if (n) hold.appendChild(n);
  });
  var qr = document.querySelector('.quick-row'); if (qr) hold.appendChild(qr);
  body.appendChild(hold);
  // km di oggi / settimana / mese in alto, tra lo stato e l'ora
  if ($('km-strip')) { $('km-strip').classList.add('hud-glass'); top.insertBefore($('km-strip'), clock); }

  var TOOLS = [
    { id: 'btn-history', ic: 'history', t: 'Storico' },
    { fn: function () { window.resetTrip && resetTrip(); }, ic: 'reset', t: 'Azzera trip' },
    { id: 'btn-home', ic: 'home', t: 'Torna a casa' },
    { id: 'btn-poi', ic: 'pin', t: 'Segna punto' },
    { id: 'btn-rain', ic: 'rain', t: 'Radar pioggia', on: function () { var b = $('btn-rain'); return b && b.classList.contains('on'); } },
    { id: 'btn-heat', ic: 'heat', t: 'Heatmap', on: function () { return body.classList.contains('heat-on'); } },
    { id: 'btn-garage', ic: 'bike', t: 'Garage' },
    { id: 'btn-backup', ic: 'save', t: 'Backup' },
    { id: 'btn-spot', ic: 'music', t: 'Spotify' },
    { id: 'btn-wa', ic: 'share', t: 'Invia posizione' },
    { fn: function () { var s = $('batt-section'); if (s) s.click(); }, ic: 'batt', t: 'Batteria 2' },
    { fn: function () { window.openPointerPicker && openPointerPicker(); }, ic: 'pointer', t: 'Puntatore', need: function () { return !!window.L; } },
    { fn: function () { var c = $('compass-section'); if (c) c.click(); }, ic: 'compass', t: 'Destinazioni', need: 'compass-section' },
    { fn: function () { window.openNotifySettings && openNotifySettings(); }, ic: 'bell', t: 'Musica e notifiche', need: function () { return !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()); } }
  ];
  var toolsBox = sheet.querySelector('#hud-tools'), toolEls = [];
  TOOLS.forEach(function (t) {
    if (t.id && !$(t.id)) return;
    if (typeof t.need === 'string' && !$(t.need)) return;
    if (typeof t.need === 'function' && !t.need()) return;
    var b = el('button', { class: 'hud-tile', type: 'button' }, svg(t.ic, 24) + '<span>' + t.t + '</span>');
    b.onclick = function () {
      var keep = t.on; // i toggle restano nel foglio, le altre azioni lo chiudono
      if (!keep) closeSheet(true);
      if (t.id) click(t.id); else t.fn();
      setTimeout(sync, 60);
    };
    toolsBox.appendChild(b); toolEls.push({ b: b, t: t });
  });

  var open = false;
  function openSheet() {
    if (open) return; open = true; body.classList.add('hud-open');
    try { history.pushState({ hud: 1 }, ''); } catch (e) {}
  }
  function closeSheet(fromAction) {
    if (!open) return; open = false; body.classList.remove('hud-open');
    if (!fromAction) { try { if (history.state && history.state.hud) history.back(); } catch (e) {} }
    else { try { if (history.state && history.state.hud) history.replaceState(null, ''); } catch (e) {} }
  }
  addEventListener('popstate', function () { if (open) { open = false; body.classList.remove('hud-open'); } });
  scrim.onclick = function () { closeSheet(); };
  sheet.querySelector('#hud-x').onclick = function () { closeSheet(); };
  $('hud-d-more').onclick = openSheet;
  $('hud-batt').onclick = function () {
    var connected = $('btn-bt') && $('btn-bt').classList.contains('connected');
    if (!connected && !document.querySelector('#batt-content .batt-pct')) { click('btn-bt'); return; }
    openSheet();
  };
  $('hud-d-bt').onclick = function () { click('btn-bt'); };
  $('hud-d-gps').onclick = function () { click('btn-gps'); };
  $('hud-d-nav').onclick = function () { click('btn-nav'); };
  $('hud-d-tel').onclick = function () { if ($('btn-call')) click('btn-call'); else location.href = 'tel:'; };
  $('hud-cmp').onclick = function () { var c = $('compass-section'); if (c) c.click(); };
  $('hud-odo').onclick = function () { var o = $('odo-tile'); if (o) o.click(); };
  $('hud-sun').onclick = function () { click('btn-theme'); setTimeout(sync, 60); };
  $('hud-wake').onclick = function () { click('btn-wake'); setTimeout(sync, 300); };
  if (!$('compass-section')) $('hud-cmp').style.display = 'none';

  // ───────── sincronizzazione con gli elementi originali ─────────
  function txt(id) { var n = $(id); return n ? n.textContent.trim() : ''; }
  function sync() {
    $('hud-v').textContent = txt('speed-display') || '0';
    var avg = txt('avgspeed-display'); $('hud-avg').textContent = avg && avg !== '—' ? avg.replace(' km/h', '').replace('.', ',') : '—';
    $('hud-dist').textContent = (txt('dist-display2') || '0.00 km').replace('.', ',');

    var pctEl = document.querySelector('#batt-content .batt-pct'), rangeEl = document.querySelector('#batt-content .batt-range-km');
    var pct = pctEl ? parseInt(pctEl.textContent, 10) : NaN;
    var arc = $('hud-arc');
    if (!isNaN(pct)) {
      $('hud-pct').textContent = pct + '%';
      arc.setAttribute('stroke-dasharray', (Math.max(0, Math.min(100, pct)) * 2.39).toFixed(1) + ' 239');
      arc.setAttribute('stroke', pct < 15 ? 'var(--danger)' : pct < 30 ? 'var(--warn)' : 'var(--accent)');
      var sub = document.querySelector('#batt-content .batt-sub');
      $('hud-sub').textContent = sub && /B2/.test(sub.textContent) ? 'stima' : (typeof state !== 'undefined' && state.voltage ? state.voltage.toFixed(1).replace('.', ',') + ' V' : 'batteria');
      $('hud-range').innerHTML = rangeEl ? '<b>' + rangeEl.firstChild.textContent.trim().replace('.', ',') + ' km</b> rimasti' : '';
    } else {
      $('hud-pct').textContent = '—'; $('hud-sub').textContent = 'batteria';
      arc.setAttribute('stroke-dasharray', '0 239');
      $('hud-range').textContent = 'Tocca per collegare il BMS';
    }

    var bt = $('btn-bt'), gps = $('btn-gps');
    var btOn = bt && bt.classList.contains('connected'), gpsOn = gps && gps.classList.contains('active');
    $('hud-d-bt').classList.toggle('on', !!btOn);
    $('hud-d-bt').lastChild.textContent = btOn ? 'BMS ok' : 'BMS';
    var g = $('hud-d-gps'); g.classList.toggle('on', !!gpsOn);
    g.innerHTML = svg(gpsOn ? 'stop' : 'play') + '<span>' + (gpsOn ? 'Stop' : 'Avvia') + '</span>';
    var navOn = $('nav-banner') && $('nav-banner').style.display === 'block';
    body.classList.toggle('nav-on', !!navOn);
    $('hud-d-nav').classList.toggle('on', !!navOn);
    fabRain.classList.toggle('on', !!($('btn-rain') && $('btn-rain').classList.contains('on')));
    toolEls.forEach(function (x) { if (x.t.on) x.b.classList.toggle('on', !!x.t.on()); });

    var c = txt('clock-display'); if (c) $('hud-time').textContent = c.slice(0, 5);
    $('hud-temp').textContent = '';

    // bussola
    var nd = $('cp-needle');
    if (!$('hud-dst')) nd = null;
    if (nd) {
      $('hud-needle').setAttribute('transform', nd.getAttribute('transform') || '');
      $('hud-needle').style.opacity = nd.style.opacity || 1;
      var ds = $('cp-dest');
      $('hud-dest').style.display = ds && ds.style.display !== 'none' ? '' : 'none';
      if (ds) $('hud-dest').setAttribute('transform', ds.getAttribute('transform') || '');
      $('hud-head').textContent = txt('cp-t') || '—';
      var dd = txt('cp-d'); $('hud-dst').textContent = /non impostato|attendo/.test(dd) || !dd || dd === '—' ? 'bussola' : dd.split(' · ').slice(0, 2).join(' · ');
    }
    // meteo
    var temp = txt('weather-temp');
    $('hud-tmp').textContent = temp && temp.indexOf('—') < 0 ? temp.replace('.', ',').replace('°C', '°') : '—°';
    $('hud-wxd').textContent = (txt('weather-desc') || 'meteo').toLowerCase();
    var wi = WX[txt('weather-icon')]; $('hud-wxi').innerHTML = svg(wi || 'therm', 24);
    // tema e schermo
    var sun = body.classList.contains('sun-mode');
    $('hud-sun').classList.toggle('on', sun);
    $('hud-sun-i').innerHTML = svg(sun ? 'sun' : 'moon', 24);
    $('hud-sun-t').textContent = sun ? 'Giorno' : 'Notte';
    var wk = !!($('btn-wake') && $('btn-wake').classList.contains('active'));
    $('hud-wake').classList.toggle('on', wk);
    $('hud-wake-t').textContent = wk ? 'Sempre on' : 'Auto';
    // km totali
    var tot = txt('odo-total'); $('hud-tot').textContent = tot && tot !== '—' ? Math.round(parseFloat(tot)).toLocaleString('it-IT') : '—';
  }
  ['speed-display', 'avgspeed-display', 'dist-display2', 'batt-content', 'btn-bt', 'btn-gps', 'nav-banner', 'clock-display', 'weather-temp', 'weather-icon', 'weather-desc', 'btn-rain', 'btn-wake', 'cp-t', 'cp-needle', 'cp-dest', 'cp-d', 'odo-total'].forEach(function (id) {
    var n = $(id); if (n) new MutationObserver(sync).observe(n, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
  });
  new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['class'] });
  setInterval(sync, 2000);
  sync();
  if (window.L) setTimeout(function () { dispatchEvent(new Event('resize')); }, 300);
})();
