// VoltPilot · puntatore sulla mappa (modelli di e-bike) e orientamento mappa (direzione / nord in alto).
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var K = 'ebike-pointer';
  var S = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  var MODELS = [
    { id: 'arrow', n: 'Freccia' },
    { id: 'city', n: 'City', s: '<circle cx="7.5" cy="22" r="5.5"/><circle cx="24.5" cy="22" r="5.5"/><path d="M7.5 22h6.5q1-6 7-8.5M14 22l-2-9M9.5 12.5h5M20.5 10.5l4 11.5M19 10h3.5"/><rect x="22.5" y="11" width="6" height="4" rx="1"/><path d="M15.5 19.5l4-3.5" stroke-width="3.2"/>' },
    { id: 'mtb', n: 'E-MTB', s: '<circle cx="7" cy="22" r="6"/><circle cx="25" cy="22" r="6"/><path d="M7 22h7.5l6.5-9.5H12.5zM12.5 12.5 7 22M11 11.5h4M21 12.5 25 22M22.5 13.5 26 21.5M19 10.5h4.5"/><path d="M14.8 20.6l4.6-6.4" stroke-width="3.4"/>' },
    { id: 'fat', n: 'Fat bike', s: '<circle cx="7.5" cy="22" r="5.5" stroke-width="3.4"/><circle cx="24.5" cy="22" r="5.5" stroke-width="3.4"/><path d="M7.5 22h7l6-9H12zM12 13 7.5 22M10.5 12h4M20.5 13l4 9M18.5 10.5h4.5"/><path d="M15.2 20.2l4-5.6" stroke-width="3.2"/>' },
    { id: 'cargo', n: 'Cargo', s: '<circle cx="6" cy="24" r="3.8"/><circle cx="25.5" cy="22" r="5.5"/><path d="M4 13h12v7H4zM16 18h4l5.5 4M20 18l-1.5-6.5M16.5 11.5h4M7 13l-1-3h3"/><path d="M6 24l1-4"/>' },
    { id: 'road', n: 'Gravel', s: '<circle cx="7" cy="22" r="6"/><circle cx="25" cy="22" r="6"/><path d="M7 22h7l7-10H12zM12 12 7 22M10.5 11h4M21 12l4 10M21 12h2.5q2 0 1.5 2.5"/><path d="M14.6 20.4l4.8-6.6" stroke-width="3"/>' },
    { id: 'fold', n: 'Pieghevole', s: '<circle cx="8" cy="24" r="4"/><circle cx="24" cy="24" r="4"/><path d="M8 24l8-7 8 7M16 17l-1.5-6M12.5 11h4M22 24l-1-14M19 10h4"/><path d="M11 21.4l3.6-3.2" stroke-width="3"/>' },
    { id: 'scooter', n: 'Monopattino', s: '<circle cx="7" cy="24.5" r="3"/><circle cx="24" cy="24.5" r="3"/><path d="M7 24.5h4l1.5-2H21l3 2M21 22.5 24 8M21.5 8h5"/><path d="M12.5 22.5h7" stroke-width="3"/>' }
  ];
  var cur = localStorage.getItem(K) || 'arrow';
  var orig = null, rot = 0;

  function me() { return document.querySelector('.leaflet-marker-pane .me'); }
  function apply() {
    var m = me(); if (!m) return;
    if (orig == null) orig = m.innerHTML;
    var def = MODELS.filter(function (x) { return x.id === cur; })[0] || MODELS[0];
    m.classList.toggle('vp-bikeptr', def.id !== 'arrow');
    if (def.id === 'arrow') { m.innerHTML = orig; return; }
    m.innerHTML = '<svg class="vp-cone" viewBox="0 0 60 60" width="60" height="60" aria-hidden="true"><path d="M30 1 39 13H21Z"/></svg>' +
      '<div class="vp-badge"><svg class="vp-bike" viewBox="0 0 32 32" width="30" height="30" ' + S + ' aria-hidden="true">' + def.s + '</svg></div>';
    upright();
  }
  function upright() { var b = document.querySelector('.leaflet-marker-pane .me .vp-bike'); if (b) b.style.transform = 'rotate(' + (-rot) + 'deg)'; }

  // il puntatore ruota (direzione di marcia), il disegno della bici resta dritto
  addEventListener('vp-orient', function (e) {
    var d = e.detail || {};
    rot = d.heading == null ? 0 : d.heading + (d.bearing || 0);
    upright(); fab();
  });

  // ───────── tasto orientamento mappa ─────────
  var btn = null;
  function fab() {
    if (!btn) return;
    var mp = window.vpMap, b = mp && mp.getBearing ? mp.getBearing() : 0;
    var heading = window.vpMapMode === 'heading';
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

  // ───────── scelta del puntatore (foglio "Altro") ─────────
  function openPicker() {
    var ov = document.createElement('div'); ov.className = 'vpn-ov';
    ov.innerHTML = '<div class="vpn-sheet"><h3>Puntatore sulla mappa</h3><div class="muted">Scegli la tua e-bike. Il triangolo indica la direzione di marcia.</div>' +
      '<div class="vp-ptr-grid">' + MODELS.map(function (m) {
        var prev = m.id === 'arrow'
          ? '<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><path d="M20 3 L33 35 L20 28 L7 35 Z" fill="var(--accent)" stroke="var(--bg)" stroke-width="2.5" stroke-linejoin="round"/></svg>'
          : '<svg viewBox="0 0 32 32" width="40" height="40" ' + S + ' aria-hidden="true">' + m.s + '</svg>';
        return '<button type="button" data-m="' + m.id + '" class="vp-ptr' + (m.id === cur ? ' on' : '') + '">' + prev + '<span>' + m.n + '</span></button>';
      }).join('') + '</div><button type="button" data-close>FATTO</button></div>';
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]');
      if (b) {
        cur = b.getAttribute('data-m'); try { localStorage.setItem(K, cur); } catch (er) {}
        ov.querySelectorAll('.vp-ptr').forEach(function (x) { x.classList.toggle('on', x === b); });
        apply(); return;
      }
      if (e.target === ov || e.target.closest('[data-close]')) ov.remove();
    });
    document.body.appendChild(ov);
  }
  window.openPointerPicker = openPicker;

  function init() { apply(); makeFab(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
