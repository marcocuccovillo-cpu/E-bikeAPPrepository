// VoltPilot · segnaposto della posizione sulla mappa: e-bike realistiche viste dall'alto,
// con ciclista e faro opzionali, colore del telaio a scelta. Gestisce anche il tasto
// di orientamento della mappa (direzione / nord in alto).
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var K = 'ebike-pointer', KC = 'ebike-pointer-color', KR = 'ebike-pointer-rider';
  var MODELS = [
    { id: 'city', n: 'City' }, { id: 'mtb', n: 'E-MTB' }, { id: 'fat', n: 'Fat bike' }, { id: 'gravel', n: 'Gravel' },
    { id: 'cargo', n: 'Cargo' }, { id: 'fold', n: 'Pieghevole' }, { id: 'scooter', n: 'Monopattino' }, { id: 'arrow', n: 'Freccia' }
  ];
  var COLORS = ['#14B8A6', '#E11D48', '#F97316', '#2563EB', '#FACC15', '#F8FAFC', '#1F2937', '#7C3AED'];
  function load(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var cur = load(K, 'city'), col = load(KC, COLORS[0]), rider = load(KR, '1') === '1';
  if (!MODELS.some(function (m) { return m.id === cur; })) cur = 'city';

  // ───────── colori ─────────
  function mix(hex, t, w) { // mescola hex con t (hex) di peso w
    var a = parseInt(hex.slice(1), 16), b = parseInt(t.slice(1), 16);
    var r = Math.round(((a >> 16) & 255) * (1 - w) + ((b >> 16) & 255) * w),
        g = Math.round(((a >> 8) & 255) * (1 - w) + ((b >> 8) & 255) * w),
        c = Math.round((a & 255) * (1 - w) + (b & 255) * w);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + c).toString(16).slice(1);
  }

  // ───────── disegno (viewBox 60×120, bici al centro che punta in alto) ─────────
  function bikeSVG(model, color, withRider, uid) {
    var u = uid || 'm';
    var dk = mix(color, '#000000', .45), lt = mix(color, '#ffffff', .45);
    var g = '<defs>' +
      '<linearGradient id="t' + u + '" x1="0" x2="1"><stop offset="0" stop-color="#0b0b0c"/><stop offset=".5" stop-color="#3b3d42"/><stop offset="1" stop-color="#0b0b0c"/></linearGradient>' +
      '<linearGradient id="f' + u + '" x1="0" x2="1"><stop offset="0" stop-color="' + dk + '"/><stop offset=".45" stop-color="' + lt + '"/><stop offset="1" stop-color="' + dk + '"/></linearGradient>' +
      '<linearGradient id="b' + u + '" x1="0" x2="1"><stop offset="0" stop-color="#16181c"/><stop offset=".5" stop-color="#454a52"/><stop offset="1" stop-color="#16181c"/></linearGradient>' +
      '<radialGradient id="h' + u + '" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="' + lt + '"/><stop offset=".55" stop-color="' + color + '"/><stop offset="1" stop-color="' + dk + '"/></radialGradient>' +
      '<radialGradient id="s' + u + '" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#4b5563"/><stop offset="1" stop-color="#1f2937"/></radialGradient>' +
      '<linearGradient id="l' + u + '" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fffbe6" stop-opacity=".85"/><stop offset="1" stop-color="#fffbe6" stop-opacity="0"/></linearGradient>' +
      '</defs>';
    var beam = '<path class="beam" d="M27.5 27 6 0h48L32.5 27Z" fill="url(#l' + u + ')"/>';
    var tire = function (y, h, w) { return '<rect x="' + (30 - w / 2) + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (w / 2) + '" fill="url(#t' + u + ')"/>' +
      '<rect x="' + (30 - w / 2 + w * .32) + '" y="' + (y + 1.5) + '" width="' + (w * .18) + '" height="' + (h - 3) + '" rx="' + (w * .09) + '" fill="#fff" opacity=".12"/>'; };
    var knobs = function (y, h, w) { var s = ''; for (var i = y + 2; i < y + h - 1; i += 2.6) s += '<path d="M' + (30 - w / 2) + ' ' + i + 'h' + w + '" stroke="#000" stroke-width=".7" opacity=".55"/>'; return s; };
    var bar = function (y, w, curve) {
      return (curve ? '<path d="M' + (30 - w / 2) + ' ' + (y + 4) + 'Q' + (30 - w / 2 + 2) + ' ' + y + ' 30 ' + y + 'Q' + (30 + w / 2 - 2) + ' ' + y + ' ' + (30 + w / 2) + ' ' + (y + 4) + '" fill="none" stroke="url(#b' + u + ')" stroke-width="2.6" stroke-linecap="round"/>'
        : '<rect x="' + (30 - w / 2) + '" y="' + (y - 1.3) + '" width="' + w + '" height="2.6" rx="1.3" fill="url(#b' + u + ')"/>') +
        '<rect x="' + (30 - w / 2 - .6) + '" y="' + (y - 2 + (curve ? 3.2 : 0)) + '" width="4" height="4" rx="1.6" fill="#0d0f12"/><rect x="' + (30 + w / 2 - 3.4) + '" y="' + (y - 2 + (curve ? 3.2 : 0)) + '" width="4" height="4" rx="1.6" fill="#0d0f12"/>';
    };
    var frame = function (y1, y2, w) { return '<rect x="' + (30 - w / 2) + '" y="' + y1 + '" width="' + w + '" height="' + (y2 - y1) + '" rx="' + (w / 2) + '" fill="url(#f' + u + ')"/>'; };
    var battery = function (y, h) { return '<rect x="26.6" y="' + y + '" width="6.8" height="' + h + '" rx="2.2" fill="#1b1e23" stroke="#000" stroke-opacity=".4" stroke-width=".5"/>' +
      '<rect x="28" y="' + (y + 1.6) + '" width="1.2" height="' + (h - 3.2) + '" rx=".6" fill="#fff" opacity=".18"/><circle cx="30" cy="' + (y + h - 2.2) + '" r=".9" fill="#34d399"/>'; };
    var saddle = function (y) { return '<path d="M26.4 ' + y + 'q3.6-3.2 7.2 0l-1.4 8.4q-2.2 1.6-4.4 0Z" fill="#1c1d21"/><path d="M28 ' + (y - .4) + 'q2-1.3 4 0" stroke="#fff" stroke-opacity=".2" stroke-width=".7" fill="none"/>'; };
    var lights = function (fy, ry) { return '<circle cx="30" cy="' + fy + '" r="1.6" fill="#fffde7"/><circle cx="30" cy="' + fy + '" r="3" fill="#fffde7" opacity=".35"/><rect x="28.2" y="' + ry + '" width="3.6" height="1.6" rx=".8" fill="#ff2d3d"/><rect x="27" y="' + (ry - .6) + '" width="6" height="2.8" rx="1.4" fill="#ff2d3d" opacity=".3"/>'; };
    var person = function (hy, barY, barW, standing, hipY) {
      var sy = hy + 2.5, gx = barW / 2 - 1.5, hp = hipY || (hy + 14);
      var torso = standing ? '' : '<path d="M20.5 ' + (sy + 1) + 'Q30 ' + (sy - 3.5) + ' 39.5 ' + (sy + 1) + 'L35.4 ' + hp + 'Q30 ' + (hp + 3) + ' 24.6 ' + hp + 'Z" fill="url(#s' + u + ')"/>' +
        '<path d="M30 ' + (sy + 1) + 'V' + (hp + .5) + '" stroke="' + color + '" stroke-width="2.2" opacity=".9"/>';
      return torso + '<path d="M' + (30 - 9.5) + ' ' + sy + 'L' + (30 - gx) + ' ' + (barY + 1) + 'M' + (30 + 9.5) + ' ' + sy + 'L' + (30 + gx) + ' ' + (barY + 1) + '" stroke="#1f2937" stroke-width="3.4" stroke-linecap="round"/>' +
        '<path d="M' + (30 - gx) + ' ' + (barY + 1) + 'l.1 .1M' + (30 + gx) + ' ' + (barY + 1) + 'l.1 .1" stroke="#e5b48f" stroke-width="3" stroke-linecap="round"/>' +
        '<ellipse cx="30" cy="' + (sy + (standing ? 0 : 1.5)) + '" rx="10.5" ry="5.6" fill="url(#s' + u + ')"/>' +
        '<ellipse cx="30" cy="' + hy + '" rx="5.4" ry="6.6" fill="url(#h' + u + ')"/>' +
        '<path d="M27.6 ' + (hy - 4.2) + 'v3.4M30 ' + (hy - 5) + 'v4M32.4 ' + (hy - 4.2) + 'v3.4" stroke="#000" stroke-opacity=".35" stroke-width=".8" stroke-linecap="round"/>' +
        '<path d="M26 ' + (hy - 2.4) + 'q4-3 8 0" stroke="#111827" stroke-opacity=".55" stroke-width="1.1" fill="none"/>';
    };
    var body = '';
    switch (model) {
      case 'mtb':
        body = tire(66, 26, 7) + knobs(66, 26, 7) + tire(28, 26, 7) + knobs(28, 26, 7) +
          '<rect x="26.8" y="30" width="1.6" height="12" rx=".8" fill="#c9a227"/><rect x="31.6" y="30" width="1.6" height="12" rx=".8" fill="#c9a227"/>' +
          frame(41, 80, 3.6) + battery(45, 16) + saddle(66) + bar(40, 34) + lights(29, 92) + (withRider ? person(55, 40, 34, false, 69) : '');
        break;
      case 'fat':
        body = tire(64, 28, 11) + knobs(64, 28, 11) + tire(27, 28, 11) + knobs(27, 28, 11) +
          frame(42, 80, 4) + battery(45, 17) + saddle(66) + bar(40, 30) + lights(28, 92) + (withRider ? person(55, 40, 30, false, 69) : '');
        break;
      case 'gravel':
        body = tire(66, 26, 4.2) + tire(28, 26, 4.2) + frame(41, 80, 3) + battery(46, 14) + saddle(66) +
          '<path d="M21 46q-1-6 3-6h12q4 0 3 6" fill="none" stroke="url(#b' + u + ')" stroke-width="2.6" stroke-linecap="round"/>' +
          '<rect x="19.6" y="43" width="3.6" height="5" rx="1.6" fill="#0d0f12"/><rect x="36.8" y="43" width="3.6" height="5" rx="1.6" fill="#0d0f12"/>' +
          lights(29, 92) + (withRider ? person(56, 43, 19, false, 69) : '');
        break;
      case 'cargo':
        body = tire(70, 24, 5.4) + tire(6, 18, 4.6) +
          '<rect x="17" y="12" width="26" height="24" rx="3" fill="#a16207"/><rect x="19" y="14" width="22" height="20" rx="2" fill="#ca8a04"/>' +
          '<path d="M19 20h22M19 27h22" stroke="#854d0e" stroke-width="1"/><rect x="17" y="12" width="26" height="24" rx="3" fill="none" stroke="' + dk + '" stroke-width="1.4"/>' +
          frame(36, 84, 3.6) + battery(50, 14) + saddle(70) + bar(46, 28) + '<circle cx="30" cy="11" r="1.6" fill="#fffde7"/><rect x="28.2" y="94" width="3.6" height="1.6" rx=".8" fill="#ff2d3d"/>' +
          (withRider ? person(60, 46, 28, false, 73) : '');
        break;
      case 'fold':
        body = tire(72, 18, 4.6) + tire(32, 18, 4.6) + frame(38, 82, 4.4) +
          '<rect x="27.4" y="54" width="5.2" height="3" rx="1" fill="' + dk + '"/>' + battery(58, 12) + saddle(68) + bar(38, 26) + lights(32, 90) +
          (withRider ? person(56, 38, 26, false, 71) : '');
        break;
      case 'scooter':
        body = tire(78, 14, 4.4) + tire(30, 14, 4.4) +
          '<rect x="25" y="44" width="10" height="38" rx="4" fill="url(#f' + u + ')"/><rect x="26.6" y="47" width="6.8" height="32" rx="2.6" fill="#1b1e23"/>' +
          '<path d="M27.5 51h5M27.5 55h5M27.5 59h5M27.5 63h5M27.5 67h5M27.5 71h5M27.5 75h5" stroke="#2c3038" stroke-width=".8"/>' +
          '<rect x="28.4" y="36" width="3.2" height="10" rx="1.4" fill="url(#b' + u + ')"/>' + bar(38, 24) + lights(31, 91) +
          (withRider ? '<ellipse cx="27.4" cy="66" rx="2.6" ry="5" fill="#111827"/><ellipse cx="32.6" cy="60" rx="2.6" ry="5" fill="#111827"/>' + person(56, 38, 24, true) : '');
        break;
      default: // city
        body = tire(66, 26, 5) + tire(28, 26, 5) +
          '<rect x="26.6" y="65" width="6.8" height="25" rx="3.2" fill="' + lt + '" opacity=".55"/><rect x="26.6" y="29" width="6.8" height="22" rx="3.2" fill="' + lt + '" opacity=".55"/>' +
          frame(40, 80, 3.4) + '<path d="M28 46q-6 6 0 14" stroke="url(#f' + u + ')" stroke-width="3" fill="none" stroke-linecap="round"/>' + battery(47, 15) +
          '<rect x="25" y="71" width="10" height="15" rx="1.6" fill="none" stroke="#2a2f36" stroke-width="1.6"/><path d="M25 76h10M25 81h10" stroke="#2a2f36" stroke-width="1.1"/>' +
          saddle(64) +
          '<rect x="23" y="17" width="14" height="11" rx="2" fill="#7c5a32"/><path d="M23 20.5h14M23 24h14M26.5 17v11M30 17v11M33.5 17v11" stroke="#5b4023" stroke-width=".9"/>' +
          bar(37, 26, true) + lights(30, 92) + (withRider ? person(53, 40, 24, false, 67) : '');
    }
    return '<svg class="vp-bike" viewBox="0 0 60 120" width="60" height="120" aria-hidden="true">' + g + beam + body + '</svg>';
  }
  window.vpBikeSVG = bikeSVG;

  // ───────── applica al segnaposto ─────────
  var orig = null;
  function me() { return document.querySelector('.leaflet-marker-pane .me'); }
  function apply() {
    var m = me(); if (!m) return;
    if (orig == null) orig = m.innerHTML;
    var isBike = cur !== 'arrow';
    m.classList.toggle('vp-bikeptr', isBike);
    m.innerHTML = isBike ? bikeSVG(cur, col, rider, 'me') : orig;
  }
  addEventListener('vp-orient', function () { fab(); });

  // ───────── tasto orientamento mappa ─────────
  var btn = null;
  function fab() {
    if (!btn) return;
    var mp = window.vpMap, b = mp && mp.getBearing ? mp.getBearing() : 0, heading = window.vpMapMode === 'heading';
    btn.classList.toggle('on', heading);
    btn.querySelector('.ndl').style.transform = 'rotate(' + b + 'deg)';
    btn.setAttribute('aria-label', heading ? 'Mappa: direzione in alto (tocca per nord in alto)' : 'Mappa: nord in alto (tocca per direzione in alto)');
    btn.querySelector('small').textContent = heading ? 'DIR' : 'NORD';
  }
  function makeFab() {
    var box = $('hud-fab'); if (!box || !window.vpSetMapMode) return;
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'hud-fab hud-glass vp-orient';
    btn.innerHTML = '<svg class="ndl" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 2 16 12H8Z" fill="var(--danger)"/><path d="M12 22 8 12h8Z" fill="currentColor" opacity=".45"/></svg><small></small>';
    btn.onclick = function () {
      window.vpSetMapMode(window.vpMapMode === 'heading' ? 'north' : 'heading');
      if (window.toast) toast(window.vpMapMode === 'heading' ? '🧭 Mappa: direzione in alto' : '🧭 Mappa: nord in alto');
      fab();
    };
    box.insertBefore(btn, box.firstChild);
    fab();
  }

  // ───────── scelta (foglio "Altro" → Puntatore) ─────────
  var ARROW = '<svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><path d="M20 3 L33 35 L20 28 L7 35 Z" fill="var(--accent)" stroke="var(--bg)" stroke-width="2.5" stroke-linejoin="round"/></svg>';
  function openPicker() {
    var ov = document.createElement('div'); ov.className = 'vpn-ov';
    function draw() {
      ov.innerHTML = '<div class="vpn-sheet"><h3>La tua e-bike sulla mappa</h3>' +
        '<div class="vp-ptr-grid">' + MODELS.map(function (m, i) {
          return '<button type="button" data-m="' + m.id + '" class="vp-ptr' + (m.id === cur ? ' on' : '') + '" aria-pressed="' + (m.id === cur) + '">' +
            (m.id === 'arrow' ? ARROW : bikeSVG(m.id, col, rider, 'p' + i)) + '<span>' + m.n + '</span></button>';
        }).join('') + '</div>' +
        '<div class="muted">Colore del telaio</div><div class="vp-col-row">' + COLORS.map(function (c) {
          return '<button type="button" data-c="' + c + '" class="vp-col' + (c === col ? ' on' : '') + '" style="background:' + c + '" aria-label="Colore ' + c + '"></button>';
        }).join('') + '</div>' +
        '<label class="vpn-opt"><input type="checkbox" id="vp-rider"' + (rider ? ' checked' : '') + '> Mostra il ciclista</label>' +
        '<button type="button" data-close>FATTO</button></div>';
    }
    draw();
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]'), c = e.target.closest('[data-c]');
      if (b) { cur = b.getAttribute('data-m'); store(K, cur); apply(); draw(); return; }
      if (c) { col = c.getAttribute('data-c'); store(KC, col); apply(); draw(); return; }
      if (e.target === ov || e.target.closest('[data-close]')) ov.remove();
    });
    ov.addEventListener('change', function (e) {
      if (e.target.id === 'vp-rider') { rider = e.target.checked; store(KR, rider ? '1' : '0'); apply(); draw(); }
    });
    document.body.appendChild(ov);
  }
  window.openPointerPicker = openPicker;

  function init() { apply(); makeFab(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
