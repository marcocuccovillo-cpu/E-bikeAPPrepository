// VoltPilot – ponte per l'app Android (Capacitor).
// Viene incluso solo nell'APK: nella WebView di Android mancano Web Bluetooth,
// Web Share con file, download di file e Screen Wake Lock, quindi qui li
// ricostruiamo sopra i plugin nativi, con la stessa API usata da index.html.
(function () {
  'use strict';
  var Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;

  var reg = function (n) { return Cap.registerPlugin(n); };
  var Ble = reg('BluetoothLe');
  var Share = reg('Share');
  var Fs = reg('Filesystem');
  var KeepAwake = reg('KeepAwake');

  function err(name, msg) { var e = new Error(msg); e.name = name; return e; }
  function toHex(v) {
    var u = v instanceof Uint8Array ? v : ArrayBuffer.isView(v) ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength) : new Uint8Array(v);
    var s = ''; for (var i = 0; i < u.length; i++) s += (u[i] < 16 ? '0' : '') + u[i].toString(16);
    return s;
  }
  function fromHex(h) {
    h = (h || '').replace(/[^0-9a-fA-F]/g, '');
    var u = new Uint8Array(h.length >> 1);
    for (var i = 0; i < u.length; i++) u[i] = parseInt(h.substr(i * 2, 2), 16);
    return new DataView(u.buffer);
  }
  function Emitter() { this._l = {}; }
  Emitter.prototype.addEventListener = function (t, f) { (this._l[t] = this._l[t] || []).push(f); };
  Emitter.prototype.removeEventListener = function (t, f) { this._l[t] = (this._l[t] || []).filter(function (x) { return x !== f; }); };
  Emitter.prototype._emit = function (t, ev) { ev = ev || {}; ev.type = t; ev.target = this; (this._l[t] || []).slice().forEach(function (f) { try { f.call(this, ev); } catch (e) { console.error(e); } }, this); };

  // ───────────────────────── Web Bluetooth ─────────────────────────
  var bleReady = null;
  function initBle() {
    if (!bleReady) bleReady = Ble.initialize({}).catch(function (e) { bleReady = null; throw e; });
    return bleReady.then(function () { return Ble.isEnabled(); }).then(function (r) {
      if (r && r.value) return;
      return Ble.requestEnable().catch(function () { throw err('NotAllowedError', 'Attiva il Bluetooth'); });
    });
  }

  function Characteristic(service, uuid, props) {
    Emitter.call(this);
    this.service = service; this.uuid = uuid; this.properties = props || {}; this.value = null; this._sub = null;
  }
  Characteristic.prototype = Object.create(Emitter.prototype);
  Characteristic.prototype._args = function (extra) {
    var o = { deviceId: this.service.device.id, service: this.service.uuid, characteristic: this.uuid };
    for (var k in extra) o[k] = extra[k];
    return o;
  };
  Characteristic.prototype.startNotifications = function () {
    var self = this, key = 'notification|' + this.service.device.id + '|' + this.service.uuid + '|' + this.uuid;
    return Promise.resolve(this._sub && this._sub.remove()).then(function () {
      return Ble.addListener(key, function (ev) {
        self.value = fromHex(ev && ev.value);
        self._emit('characteristicvaluechanged');
      });
    }).then(function (sub) { self._sub = sub; return Ble.startNotifications(self._args()); }).then(function () { return self; });
  };
  Characteristic.prototype.stopNotifications = function () {
    var self = this;
    return Ble.stopNotifications(this._args()).finally(function () { if (self._sub) self._sub.remove(); self._sub = null; }).then(function () { return self; });
  };
  Characteristic.prototype.readValue = function () {
    var self = this;
    return Ble.read(this._args()).then(function (r) { self.value = fromHex(r.value); return self.value; });
  };
  Characteristic.prototype.writeValueWithResponse = function (v) { return Ble.write(this._args({ value: toHex(v) })).then(function () {}); };
  Characteristic.prototype.writeValueWithoutResponse = function (v) { return Ble.writeWithoutResponse(this._args({ value: toHex(v) })).then(function () {}); };
  Characteristic.prototype.writeValue = function (v) {
    var p = this.properties;
    return (p.write === false && p.writeWithoutResponse) ? this.writeValueWithoutResponse(v) : this.writeValueWithResponse(v);
  };

  function Service(device, raw) {
    this.device = device; this.uuid = raw.uuid.toLowerCase(); this.isPrimary = true;
    this._chars = (raw.characteristics || []).map(function (c) { return new Characteristic(this, c.uuid.toLowerCase(), c.properties); }, this);
  }
  Service.prototype.getCharacteristic = function (uuid) {
    uuid = String(uuid).toLowerCase();
    var c = this._chars.filter(function (x) { return x.uuid === uuid; })[0];
    return c ? Promise.resolve(c) : Promise.reject(err('NotFoundError', 'Caratteristica non trovata: ' + uuid));
  };
  Service.prototype.getCharacteristics = function () { return Promise.resolve(this._chars.slice()); };

  function Gatt(device) { this.device = device; this.connected = false; this._services = []; this._disc = null; }
  Gatt.prototype.connect = function () {
    var self = this, d = this.device;
    return Promise.resolve(this._disc && this._disc.remove()).then(function () {
      return Ble.addListener('disconnected|' + d.id, function () {
        if (!self.connected) return;
        self.connected = false; d._emit('gattserverdisconnected');
      });
    }).then(function (sub) {
      self._disc = sub;
      return Ble.connect({ deviceId: d.id, timeout: 15000 });
    }).then(function () { return Ble.getServices({ deviceId: d.id }); }).then(function (r) {
      self._services = (r.services || []).map(function (s) { return new Service(d, s); });
      self.connected = true;
      return self;
    });
  };
  Gatt.prototype.disconnect = function () {
    var self = this, d = this.device, was = this.connected;
    this.connected = false;
    Ble.disconnect({ deviceId: d.id }).catch(function () {}).then(function () {
      if (self._disc) self._disc.remove(); self._disc = null;
      if (was) d._emit('gattserverdisconnected');
    });
  };
  Gatt.prototype.getPrimaryService = function (uuid) {
    uuid = String(uuid).toLowerCase();
    var s = this._services.filter(function (x) { return x.uuid === uuid; })[0];
    return s ? Promise.resolve(s) : Promise.reject(err('NotFoundError', 'Servizio non trovato: ' + uuid));
  };
  Gatt.prototype.getPrimaryServices = function () { return Promise.resolve(this._services.slice()); };

  function Device(id, name) { Emitter.call(this); this.id = id; this.name = name || ''; this.gatt = new Gatt(this); }
  Device.prototype = Object.create(Emitter.prototype);

  // Selettore dispositivi in stile app (sostituisce quello di Chrome)
  function pickDevice(options) {
    var prefixes = ((options && options.filters) || []).map(function (f) { return f.namePrefix || f.name; }).filter(Boolean);
    var known = function (n) { return prefixes.some(function (p) { return n && n.indexOf(p) === 0; }); };
    return new Promise(function (resolve, reject) {
      var found = {}, done = false, timer = null;
      var ov = document.createElement('div');
      ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;font-family:inherit';
      ov.innerHTML = '<div style="background:#14181e;color:#e8edf2;width:100%;max-width:520px;max-height:75vh;border-radius:18px 18px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px;box-shadow:0 -8px 30px rgba(0,0,0,.5)">' +
        '<div style="display:flex;align-items:center;gap:10px"><b style="flex:1;font-size:1.05rem">🔵 Scegli il BMS</b><span id="vpb-st" style="font-size:.8rem;color:#8a96a3">Ricerca…</span></div>' +
        '<div id="vpb-list" style="overflow:auto;display:flex;flex-direction:column;gap:6px;min-height:80px"></div>' +
        '<button id="vpb-x" style="min-height:46px;border-radius:12px;border:1px solid #2a323c;background:#1c222a;color:#e8edf2;font-size:1rem">Annulla</button></div>';
      document.body.appendChild(ov);
      var list = ov.querySelector('#vpb-list'), st = ov.querySelector('#vpb-st');
      list.innerHTML = '<div style="color:#8a96a3;font-size:.85rem;padding:12px 4px">Accendi il BMS e avvicinati alla batteria…</div>';
      function finish(dev, e) {
        if (done) return; done = true; clearTimeout(timer);
        Ble.stopLEScan().catch(function () {});
        if (sub) sub.remove();
        ov.remove();
        dev ? resolve(dev) : reject(e || err('NotFoundError', 'Ricerca annullata'));
      }
      function draw() {
        var ids = Object.keys(found).sort(function (a, b) {
          var A = found[a], B = found[b];
          return (known(B.name) - known(A.name)) || (B.rssi - A.rssi);
        });
        if (!ids.length) return;
        list.innerHTML = '';
        ids.forEach(function (id) {
          var f = found[id], b = document.createElement('button'), k = known(f.name);
          b.style.cssText = 'display:flex;align-items:center;gap:10px;text-align:left;min-height:52px;padding:8px 12px;border-radius:12px;border:1px solid ' + (k ? '#00c46a' : '#2a323c') + ';background:#1c222a;color:#e8edf2;font-size:.95rem';
          b.innerHTML = '<span style="flex:1"><b></b><br><small style="color:#8a96a3"></small></span><small style="color:#8a96a3">' + (f.rssi ? f.rssi + ' dBm' : '') + '</small>';
          b.querySelector('b').textContent = f.name || 'Senza nome';
          b.querySelector('small').textContent = (k ? 'BMS compatibile · ' : '') + id;
          b.onclick = function () { finish(new Device(id, f.name)); };
          list.appendChild(b);
        });
      }
      ov.querySelector('#vpb-x').onclick = function () { finish(null); };
      var sub = null;
      initBle().then(function () {
        return Ble.addListener('onScanResult', function (r) {
          var d = r.device || {}, name = r.localName || d.name;
          if (!d.deviceId || (!name && !options.acceptAllDevices)) return;
          found[d.deviceId] = { name: name, rssi: r.rssi || 0 };
          draw();
        });
      }).then(function (s) {
        sub = s; if (done) { s.remove(); return; }
        return Ble.requestLEScan({ allowDuplicates: false });
      }).then(function () {
        timer = setTimeout(function () { Ble.stopLEScan().catch(function () {}); st.textContent = 'Ricerca terminata'; if (!Object.keys(found).length) list.innerHTML = '<div style="color:#8a96a3;font-size:.85rem;padding:12px 4px">Nessun dispositivo trovato. Controlla che il BMS sia acceso.</div>'; }, 20000);
      }).catch(function (e) { finish(null, err('NotAllowedError', (e && e.message) || 'Bluetooth non disponibile')); });
    });
  }

  var bluetooth = {
    getAvailability: function () { return Promise.resolve(true); },
    requestDevice: function (options) { return pickDevice(options || {}); }
  };
  try { Object.defineProperty(navigator, 'bluetooth', { value: bluetooth, configurable: true }); } catch (e) { navigator.bluetooth = bluetooth; }

  // ───────────────────────── Condivisione e salvataggio file ─────────────────────────
  function blobToBase64(b) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(',')[1] || ''); };
      r.onerror = rej; r.readAsDataURL(b);
    });
  }
  function shareFiles(files, title, text, url) {
    return Promise.all((files || []).map(function (f, i) {
      return blobToBase64(f).then(function (data) {
        return Fs.writeFile({ path: (f.name || ('file-' + i)).replace(/[\\/]/g, '_'), data: data, directory: 'CACHE' });
      }).then(function (r) { return r.uri; });
    })).then(function (uris) {
      var o = { dialogTitle: title || 'Condividi' };
      if (title) o.title = title; if (text) o.text = text; if (url) o.url = url;
      if (uris.length) o.files = uris;
      return Share.share(o);
    }).then(function () {}, function (e) {
      if (/cancel/i.test((e && e.message) || '')) throw err('AbortError', 'Condivisione annullata');
      throw e;
    });
  }
  navigator.canShare = function (d) { return !!d && !!(d.files && d.files.length || d.text || d.url || d.title); };
  navigator.share = function (d) { d = d || {}; return shareFiles(d.files, d.title, d.text, d.url); };

  // I link "download" con blob non funzionano nella WebView: apriamo il foglio di condivisione
  // (da lì si può salvare in File, Drive, inviare su WhatsApp, ecc.)
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[download]');
    if (!a || !/^(blob:|data:)/.test(a.href)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var name = a.getAttribute('download') || 'voltpilot.json';
    fetch(a.href).then(function (r) { return r.blob(); }).then(function (b) {
      return shareFiles([new File([b], name, { type: b.type || 'application/octet-stream' })], name);
    }).catch(function (er) { if (er && er.name !== 'AbortError') console.error(er); });
  }, true);

  // ───────────────────────── Schermo sempre acceso ─────────────────────────
  if (!('wakeLock' in navigator)) {
    var wl = {
      request: function () {
        return KeepAwake.keepAwake().then(function () {
          var s = new Emitter();
          s.type = 'screen'; s.released = false;
          s.release = function () {
            if (s.released) return Promise.resolve();
            s.released = true;
            return KeepAwake.allowSleep().then(function () { s._emit('release'); });
          };
          return s;
        });
      }
    };
    try { Object.defineProperty(navigator, 'wakeLock', { value: wl, configurable: true }); } catch (e) { navigator.wakeLock = wl; }
  }

  // openMaps()/openSpotify() aprono l'app e dopo 1,5 s anche il sito "di riserva":
  // se nel frattempo l'app esterna si è aperta (VoltPilot in background) il sito non serve.
  var hiddenAt = 0;
  document.addEventListener('visibilitychange', function () { if (document.hidden) hiddenAt = Date.now(); });
  var origOpen = window.open;
  window.open = function () {
    if (document.hidden || Date.now() - hiddenAt < 3000) return null;
    return origOpen.apply(window, arguments);
  };

  // Il service worker non serve nell'app (i file sono già nell'APK)
  if (navigator.serviceWorker) {
    navigator.serviceWorker.register = function () { return Promise.reject(new Error('SW disattivato nell\'app')); };
  }
})();
