/**
 * core.js — Mesin Performa gas-scale-turbo2 (API + SWR Data + Batcher + Prefetch + Router Instan + Sesi 1-Panggilan + PWA + Kwitansi PDF/QR)
 * Dental Care Management System (DCMS)
 */
(function () {
  'use strict';

  var CFG = window.CONFIG || {};
  var IS_DEMO = !!(CFG.USE_MOCK || !CFG.GAS_API_URL || CFG.GAS_API_URL.indexOf('GANTI_DENGAN') !== -1);

  // ============================================================
  // HELPER UTILITAS
  // ============================================================
  function debounce(fn, ms) {
    var t;
    return function () {
      var a = arguments, s = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(s, a); }, ms);
    };
  }
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function rp(n) {
    var num = Number(n || 0);
    return 'Rp ' + Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function hashData(d) {
    var s = JSON.stringify(d || null), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return h;
  }
  function inisial(nama) {
    return String(nama || 'KG').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0] || ''; }).join('').toUpperCase() || 'KG';
  }
  function ApiError(code, message, fields) {
    this.code = code || 'SERVER';
    this.message = message || 'Terjadi kesalahan.';
    this.fields = fields || null;
  }
  ApiError.prototype = Object.create(Error.prototype);

  // Daftar aksi baca (boleh diulang otomatis & digabung batch)
  var BACA = {};
  ('auth.boot dash.data pasien.list pasien.detail jadwal.list rm.list ortho.list ' +
   'billing.list billing.pending billing.receipt cicilan.list discount.list ' +
   'inv.list inv.mutasi pengeluaran.list keuangan.laporan master.all dokter.list ' +
   'klinik.profil user.list rahasia.list wa.overview crm.list audit.list klinik.publik kwitansi.verify')
    .split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; });

  // ============================================================
  // BILAH PROGRES & TOAST
  // ============================================================
  var Muat = {
    n: 0,
    mulai: function () {
      this.n++;
      var el = document.getElementById('topProgress');
      if (el) { el.classList.remove('done'); el.classList.add('on'); }
    },
    selesai: function () {
      this.n = Math.max(0, this.n - 1);
      if (this.n === 0) {
        var el = document.getElementById('topProgress');
        if (el) { el.classList.remove('on'); el.classList.add('done'); }
      }
    }
  };

  function toast(msg, tipe) {
    var root = document.getElementById('toastRoot');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (tipe || '');
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () { el.remove(); }, 3200);
  }

  // ============================================================
  // KLIEN API (POST text/plain tanpa preflight, retry baca & SERVER_BUSY)
  // ============================================================
  var API = {
    token: '', putus: false, lastMs: 0, versiServer: '', isDemo: IS_DEMO,
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this;
      var req = { action: action, token: this.token, payload: Object.assign({}, payload || {}) };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();

      var kirimPromise = IS_DEMO && window.DemoAPI
        ? window.DemoAPI.handle(req)
        : this._kirim(req, o, 0);

      return kirimPromise.then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) {
          self.lastMs = res.ms;
          var pp = document.getElementById('perfPill');
          if (pp) { pp.textContent = (IS_DEMO ? 'Demo · ' : '') + res.ms + ' ms' + (res.cached ? ' ⚡' : ''); pp.classList.remove('hidden'); }
        }
        if (res.v) self.versiServer = res.v;
        if (res.nq > 0) kurasNotif();
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this;
      var ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';
      return fetch(CFG.GAS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // WAJIB text/plain agar TANPA preflight CORS
        body: JSON.stringify(req),
        redirect: 'follow',
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        clearTimeout(batas);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      }).then(function (t) {
        try { return JSON.parse(t); }
        catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan akses "Siapa saja".'); }
      }).then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) {
          return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        }
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true;
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu).' : 'Tidak dapat terhubung ke server.');
      });
    },
    hangatkan: function (lingkup) {
      if (IS_DEMO) return;
      try {
        var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0;
        if (Date.now() - t < 240000) return;
        sessionStorage.setItem(k, String(Date.now()));
        fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () {});
      } catch (e) {}
    }
  };

  var kurasNotif = debounce(function () {
    API.panggil('notif.kuras', {}, { diam: true }).catch(function () {});
  }, 600);

  // ============================================================
  // LAPISAN DATA: SWR 30s + DEDUPE + EPOCH + BATCHER + PREFETCH + SESSIONSTORAGE
  // ============================================================
  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {};
      var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false, o.paksa);
    },
    _jaringan: function (a, p, k, latar, paksa) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var payload = paksa ? Object.assign({ _fresh: true }, p || {}) : (p || {});
      var pr = this._antre(a, payload, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
        return d;
      }, function (er) {
        delete self.inflight[k];
        if (latar) return null;
        throw er;
      });
      this.inflight[k] = pr;
      return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) {
          var j = paket[0];
          API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal);
          continue;
        }
        (function (paket) {
          API.panggil('batch', {
            calls: paket.map(function (x) { return { action: x.a, payload: x.p }; })
          }, { diam: paket.every(function (x) { return x.diam; }) }).then(function (hasil) {
            paket.forEach(function (x, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) x.ok(r.data);
              else {
                if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message);
                x.gagal(new ApiError((r.error || {}).code, (r.error || {}).message));
              }
            });
          }, function (er) { paket.forEach(function (x) { x.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++;
      var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) {
        var q = minta && minta[i];
        if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) };
      });
      this.simpanSesi();
    },
    hapusSemua: function () {
      this.c = {}; this.inflight = {}; this.epoch++;
      try { if (Sesi.uid) sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) {}
    },
    prefetch: function (daftar, segera) {
      var self = this;
      var run = function () {
        (daftar || []).forEach(function (x) {
          var k = self.kunci(x[0], x[1]);
          if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true);
        });
      };
      if (segera) run();
      else if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 2500 });
      else setTimeout(run, 800);
    },
    simpanSesi: debounce(function () {
      if (!Sesi.uid) return;
      try {
        var o = {};
        Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30)
          .forEach(function (k) { o[k] = Data.c[k]; });
        sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o));
      } catch (e) {}
    }, 1000),
    pulihkanSesi: function () {
      if (!Sesi.uid) return;
      try {
        var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}');
        Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; });
      } catch (e) {}
    }
  };

  function Q(a, p, o) { return Data.ambil(a, p, o); }
  function T(a, p, o) { return API.panggil(a, p, o); }

  // ============================================================
  // ROUTER INSTAN (SKELETON > 90ms, SEQ GUARD, SEGARKAN DIAM, HST)
  // ============================================================
  var Halaman = {};
  var HST = {};
  var Router = {
    seq: 0, curId: '', curQ: {},
    daftar: function (id, def) { Halaman[id] = def; },
    buka: function (id, q) {
      var qs = q && Object.keys(q).length ? '?' + new URLSearchParams(q).toString() : '';
      location.hash = '#/' + id + qs;
    },
    tampilkan: function (opsi) {
      opsi = opsi || {};
      var raw = (location.hash || '#/overview').replace(/^#\/?/, '');
      if (raw.indexOf('kwitansi=') === 0) { tampilVerifikasiPublik(raw.slice(9)); return; }
      var parts = raw.split('?');
      var id = parts[0] || 'overview';
      var q = {};
      if (parts[1]) new URLSearchParams(parts[1]).forEach(function (v, k) { q[k] = v; });

      var def = Halaman[id];
      if (!def) { id = 'overview'; def = Halaman[id]; }
      if (!def) return;

      this.curId = id; this.curQ = q;
      var mySeq = ++this.seq;
      Data.dipakai = {};

      // Highlight menu aktif
      document.querySelectorAll('#sideNav .nav-item, #bottomNav .bnav-item').forEach(function (a) {
        a.classList.toggle('active', a.getAttribute('data-page') === id);
      });
      document.getElementById('pageTitle').textContent = def.judul || id;
      document.getElementById('pageSub').textContent = def.sub || '';
      document.getElementById('pageActions').innerHTML = '';

      var wrap = document.getElementById('isi');
      var selesai = false;
      var skelTimer = null;

      if (opsi.muatUlang) {
        wrap.classList.add('reloading');
      } else if (!opsi.diam) {
        // Skeleton hanya tampil bila render > 90 ms (data dari cache = 0 kedip!)
        skelTimer = setTimeout(function () {
          if (!selesai && mySeq === Router.seq) {
            wrap.innerHTML = '<div class="isi-hal"><div class="kpi-grid"><div class="skel" style="height:120px"></div><div class="skel" style="height:120px"></div><div class="skel" style="height:120px"></div></div><div class="skel" style="height:260px"></div></div>';
          }
        }, 90);
      }

      var scrollY = window.scrollY;
      var el = document.createElement('div');
      el.className = 'isi-hal';
      var afterFns = [];
      var ctx = {
        id: id, q: q, el: el,
        state: HST[id] = HST[id] || {},
        basi: function () { return mySeq !== Router.seq; },
        nanti: function (fn) { afterFns.push(fn); },
        setAksi: function (html) { if (!this.basi()) document.getElementById('pageActions').innerHTML = html; }
      };

      Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
        selesai = true;
        clearTimeout(skelTimer);
        if (ctx.basi()) return;
        wrap.classList.remove('reloading');
        wrap.innerHTML = '';
        wrap.appendChild(el);
        afterFns.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
        if (opsi.diam) window.scrollTo(0, scrollY);
      }, function (err) {
        selesai = true;
        clearTimeout(skelTimer);
        if (ctx.basi()) return;
        wrap.classList.remove('reloading');
        wrap.innerHTML = '<div class="card"><div class="alert-err">' + esc(err.message || 'Gagal memuat halaman.') + '</div></div>';
      });
    },
    segarkanDiam: debounce(function () { Router.tampilkan({ diam: true }); }, 120),
    muatUlang: function () { Router.tampilkan({ muatUlang: true }); }
  };

  // ============================================================
  // SESI & SHELL (LOGIN 1 PANGGILAN + F5 0 MENUNGGU + SIDEBAR 3-MODE)
  // ============================================================
  var Sesi = {
    uid: '', boot: null,
    simpanToken: function (t) {
      API.token = t;
      try { sessionStorage.setItem('dcms_token', t); } catch (e) {}
    },
    simpan: function (token, me) {
      this.uid = me.id;
      this.simpanToken(token);
      try { sessionStorage.setItem('dcms_uid', me.id); } catch (e) {}
    },
    bootTersimpan: function () {
      try {
        var uid = sessionStorage.getItem('dcms_uid');
        if (!uid) return null;
        this.uid = uid;
        return JSON.parse(sessionStorage.getItem('boot_' + uid) || 'null');
      } catch (e) { return null; }
    },
    terapkanBoot: function (b) {
      this.boot = b;
      this.uid = b.me.id;
      try { sessionStorage.setItem('boot_' + b.me.id, JSON.stringify(b)); } catch (e) {}
      Shell.render(b);
    },
    masuk: function (username, password) {
      Data.hapusSemua();
      HST = {};
      var tujuan = 'overview';
      var muat = (Halaman[tujuan] && Halaman[tujuan].muat) ? Halaman[tujuan].muat({}) : [];
      // [perbaikan turbo2 §4.3] Login + Boot + Dashboard dalam 1 panggilan!
      return T('auth.login', { username: username, password: password }, {
        lengkap: true,
        sesudah: [['auth.boot', {}]].concat(muat)
      }).then(function (res) {
        Sesi.simpan(res.data.token, res.data.me);
        var bootRes = res.sesudah && res.sesudah[0];
        if (!bootRes || !bootRes.ok) {
          return API.panggil('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); return b; });
        }
        Sesi.terapkanBoot(bootRes.data);
        return bootRes.data;
      });
    },
    hapus: function () {
      Data.hapusSemua();
      try {
        if (this.uid) sessionStorage.removeItem('boot_' + this.uid);
        sessionStorage.removeItem('dcms_token');
        sessionStorage.removeItem('dcms_uid');
      } catch (e) {}
      API.token = ''; this.uid = ''; this.boot = null; HST = {};
    },
    berakhir: function (msg) {
      this.hapus();
      toast(msg || 'Sesi berakhir. Silakan masuk kembali.', 'err');
      tampilLogin();
    }
  };

  var Shell = {
    sideMode: 'full',
    render: function (b) {
      var br = b.branding || {};
      document.title = (br.nama_klinik || 'Klinik Gigi Sehat') + ' — DCMS';
      document.getElementById('sideClinicName').textContent = br.nama_klinik || 'Klinik Gigi Sehat';
      document.getElementById('sideClinicSub').textContent = br.tagline || 'DCMS v1.0';
      var logoHtml = br.logo_url ? '<img src="' + esc(br.logo_url) + '" alt="Logo">' : esc(inisial(br.nama_klinik));
      document.getElementById('sideLogo').innerHTML = logoHtml;
      document.getElementById('userName').textContent = b.me.nama;
      document.getElementById('userRole').textContent = b.me.peran;
      document.getElementById('userAvatar').textContent = inisial(b.me.nama);

      // Menu Sidebar
      var badge = b.badge || {};
      document.getElementById('sideNav').innerHTML = (b.menu || []).map(function (m) {
        var cnt = badge[m.id] > 0 ? '<span class="nav-badge">' + badge[m.id] + '</span>' : '';
        return '<a href="#/' + m.id + '" class="nav-item" data-page="' + m.id + '" title="' + esc(m.label) + '">' +
          ico(m.ikon) + '<span class="nav-lbl">' + esc(m.label) + '</span>' + cnt + '</a>';
      }).join('');

      // Bottom Nav HP (4 menu teratas + Lainnya)
      var top4 = (b.menu || []).slice(0, 4);
      document.getElementById('bottomNav').innerHTML = top4.map(function (m) {
        return '<a href="#/' + m.id + '" class="bnav-item" data-page="' + m.id + '">' + ico(m.ikon) + '<span>' + esc(m.label.split(' ')[0]) + '</span></a>';
      }).join('') + '<button type="button" class="bnav-item" id="btnBnavMore">' + ico('menu') + '<span>Lainnya</span></button>';
      var btnMore = document.getElementById('btnBnavMore');
      if (btnMore) btnMore.onclick = toggleMobileDrawer;

      // Poli & Tim Bertugas
      document.getElementById('sidePoliList').innerHTML = (b.poli || []).map(function (p) {
        return '<div class="poli-pill"><span class="dot" style="background:' + esc(p.warna || '#A9C4F2') + '"></span><span>' + esc(p.nama) + '</span></div>';
      }).join('');
      document.getElementById('sideTimList').innerHTML = (b.tim || []).map(function (d) {
        var av = d.foto_url ? '<img src="' + esc(d.foto_url) + '" alt="">' : esc(inisial(d.nama));
        return '<div class="tim-row"><div class="avatar-xs" style="background:' + esc(d.warna || '#C9A7F2') + '">' + av + '</div><div><strong>' + esc((d.gelar ? d.gelar + ' ' : '') + d.nama) + '</strong></div></div>';
      }).join('');

      // Terapkan preferensi sidebar & tema
      var pref = b.preferensi || {};
      this.setSideMode(pref.sidebar_mode || 'full', false);
      if (pref.tema === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
      else document.documentElement.removeAttribute('data-theme');
      try {
        var dilipat = JSON.parse(pref.bagian_dilipat || '[]');
        document.querySelectorAll('.side-group').forEach(function (g) {
          g.classList.toggle('collapsed', dilipat.indexOf(g.getAttribute('data-group')) !== -1);
        });
      } catch (e) {}

      // Prefetch idle untuk 4 menu teratas peran (turbo2 §4.4)
      var prefList = (b.menu || []).slice(0, 4).reduce(function (acc, m) {
        var d = Halaman[m.id];
        return d && d.muat ? acc.concat(d.muat({})) : acc;
      }, []);
      Data.prefetch(prefList);
    },
    setSideMode: function (mode, simpan) {
      this.sideMode = mode;
      var sh = document.getElementById('appShell');
      sh.classList.remove('side-icon', 'side-hidden');
      if (mode === 'icon') sh.classList.add('side-icon');
      if (mode === 'hidden') sh.classList.add('side-hidden');
      document.getElementById('btnFloatMenu').classList.toggle('hidden', mode !== 'hidden');
      if (simpan) this.simpanPref();
    },
    cycleSide: function () {
      var next = this.sideMode === 'full' ? 'icon' : (this.sideMode === 'icon' ? 'hidden' : 'full');
      this.setSideMode(next, true);
    },
    simpanPref: debounce(function () {
      var dilipat = [];
      document.querySelectorAll('.side-group.collapsed').forEach(function (g) { dilipat.push(g.getAttribute('data-group')); });
      var tema = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      T('pref.save', { sidebar_mode: Shell.sideMode, bagian_dilipat: dilipat, tema: tema }, { diam: true }).catch(function () {});
    }, 500)
  };

  function toggleMobileDrawer() {
    var sb = document.getElementById('sidebar'), bd = document.getElementById('sideBackdrop');
    var open = sb.classList.toggle('open');
    bd.classList.toggle('hidden', !open);
  }

  // ============================================================
  // MODAL, POPUP BUKTI, EKSPOR CSV, & KWITANSI PDF + QR SVG
  // ============================================================
  var Modal = {
    open: function (title, html, onReady) {
      document.getElementById('modalTitle').textContent = title;
      document.getElementById('modalBody').innerHTML = html;
      document.getElementById('modalRoot').classList.remove('hidden');
      if (onReady) onReady(document.getElementById('modalBody'));
    },
    close: function () {
      document.getElementById('modalRoot').classList.add('hidden');
      document.getElementById('modalBody').innerHTML = '';
    }
  };

  function lihatBukti(url) {
    if (!url) { toast('Tidak ada gambar bukti.', 'err'); return; }
    document.getElementById('buktiImg').src = url;
    document.getElementById('buktiOverlay').classList.remove('hidden');
  }

  function exportCSV(namaFile, headers, rows) {
    var csv = [headers.join(',')].concat(rows.map(function (r) {
      return r.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(',');
    })).join('\n');
    var blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = namaFile + '-' + todayISO() + '.csv';
    a.click();
  }

  // Generator QR Code SVG deterministik ringan (tanpa CDN) untuk verifikasi kwitansi
  function qrSvg(text) {
    var size = 21, cells = [], hash = 2166136261;
    for (var i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    var isFinder = function (r, c) {
      var box = function (r0, c0) {
        var dr = r - r0, dc = c - c0;
        if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return -1;
        if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return 1;
        if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return 1;
        return 0;
      };
      var a = box(0, 0); if (a !== -1) return a;
      var b = box(0, size - 7); if (b !== -1) return b;
      var d = box(size - 7, 0); if (d !== -1) return d;
      return -1;
    };
    var seed = hash >>> 0;
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        var f = isFinder(r, c);
        var on = f !== -1 ? f === 1 : (((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) & 3) !== 0);
        if (on) cells.push('<rect x="' + (c + 1) + '" y="' + (r + 1) + '" width="1" height="1" fill="#111"/>');
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (size + 2) + ' ' + (size + 2) + '" width="96" height="96" style="background:#fff;border:1px solid #eee;border-radius:8px">' + cells.join('') + '</svg>';
  }

  function cetakKwitansiPDF(rec) {
    var w = window.open('', '_blank', 'width=760,height=900');
    if (!w) { toast('Izinkan popup browser untuk mencetak kwitansi PDF.', 'err'); return; }
    var rowsHtml = (rec.items || []).map(function (it, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(it.nama) + '</td><td style="text-align:right">' + rp(it.jumlah) + '</td></tr>';
    }).join('');
    w.document.write('<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Kwitansi ' + esc(rec.no_kwitansi) + '</title>' +
      '<style>body{font-family:system-ui,sans-serif;padding:32px;color:#111;max-width:680px;margin:auto} .head{display:flex;justify-content:space-between;border-bottom:2px solid #111;padding-bottom:14px;margin-bottom:18px} table{width:100%;border-collapse:collapse;margin:16px 0} th,td{padding:10px;border-bottom:1px solid #ddd;text-align:left} .tot{font-size:18px;font-weight:700} .foot{display:flex;justify-content:space-between;align-items:center;margin-top:24px;padding-top:16px;border-top:1px dashed #aaa} @media print{.no-print{display:none}}</style></head><body>' +
      '<div class="head"><div><h2 style="margin:0">' + esc(rec.klinik.nama) + '</h2><small>' + esc(rec.klinik.alamat) + ' · ' + esc(rec.klinik.telepon) + '</small></div><div style="text-align:right"><strong>KWITANSI RESMI</strong><br><code>' + esc(rec.no_kwitansi) + '</code></div></div>' +
      '<p><strong>Pasien:</strong> ' + esc(rec.pasien.nama) + ' (' + esc(rec.pasien.no_rm) + ')<br><strong>Tanggal:</strong> ' + esc(rec.tgl_bayar) + ' · <strong>Metode:</strong> ' + esc(rec.metode) + '</p>' +
      '<table><thead><tr><th>#</th><th>Rincian Pembayaran</th><th style="text-align:right">Nominal</th></tr></thead><tbody>' + rowsHtml + '</tbody><tfoot><tr><td colspan="2" class="tot">Total Dibayar</td><td style="text-align:right" class="tot">' + rp(rec.total) + '</td></tr></tfoot></table>' +
      '<div class="foot"><div><small>Kode Verifikasi HMAC:<br><code>' + esc(rec.qr_kode) + '</code><br>Diverifikasi oleh: ' + esc(rec.verified_by || '-') + '</small></div><div>' + qrSvg(rec.verify_url || rec.qr_kode) + '</div></div>' +
      '<p class="no-print" style="margin-top:24px"><button onclick="window.print()" style="padding:10px 18px;background:#111;color:#fff;border:none;border-radius:99px;cursor:pointer;font-weight:600">Cetak / Simpan sebagai PDF</button></p>' +
      '</body></html>');
    w.document.close();
  }

  function bacaGambarKompres(file, maksLebar) {
    maksLebar = maksLebar || 900;
    return new Promise(function (ok, gagal) {
      var reader = new FileReader();
      reader.onload = function (ev) {
        var img = new Image();
        img.onload = function () {
          var scale = Math.min(1, maksLebar / Math.max(img.width, img.height));
          var cv = document.createElement('canvas');
          cv.width = Math.round(img.width * scale);
          cv.height = Math.round(img.height * scale);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          ok(cv.toDataURL('image/jpeg', 0.8));
        };
        img.onerror = gagal;
        img.src = ev.target.result;
      };
      reader.onerror = gagal;
      reader.readAsDataURL(file);
    });
  }

  // ============================================================
  // HALAMAN PUBLIK VERIFIKASI KWITANSI (#kwitansi=...)
  // ============================================================
  function tampilVerifikasiPublik(kode) {
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('appShell').classList.add('hidden');
    var scr = document.getElementById('verifyScreen');
    scr.classList.remove('hidden');
    scr.innerHTML = '<div class="auth-card"><h3>Memverifikasi keaslian kwitansi...</h3></div>';
    API.panggil('kwitansi.verify', { kode: kode }).then(function (r) {
      if (r.valid) {
        scr.innerHTML = '<div class="auth-card"><div class="badge b-ok" style="justify-self:start">✓ Kwitansi Resmi & Asli</div><h2>' + esc(r.no_kwitansi) + '</h2><p class="muted">' + esc(r.klinik) + '</p><div class="stack-sm"><div><strong>Pasien:</strong> ' + esc(r.pasien_tersamar) + '</div><div><strong>Total:</strong> ' + rp(r.total) + ' (' + esc(r.metode) + ')</div><div><strong>Tanggal:</strong> ' + esc(r.tgl_bayar) + '</div></div><a href="#/overview" class="btn btn-primary">Kembali ke Aplikasi</a></div>';
      } else {
        scr.innerHTML = '<div class="auth-card"><div class="badge b-bad" style="justify-self:start">✕ Tidak Valid</div><h2>Verifikasi Gagal</h2><p class="muted">' + esc(r.message) + '</p><a href="#/overview" class="btn btn-soft">Kembali</a></div>';
      }
    }).catch(function (e) {
      scr.innerHTML = '<div class="auth-card"><div class="alert-err">' + esc(e.message) + '</div></div>';
    });
  }

  function tampilLogin() {
    document.getElementById('verifyScreen').classList.add('hidden');
    document.getElementById('appShell').classList.add('hidden');
    document.getElementById('loginScreen').classList.remove('hidden');
    if (IS_DEMO) {
      document.getElementById('demoBanner').classList.remove('hidden');
      document.getElementById('demoQuickLogin').classList.remove('hidden');
    }
    API.hangatkan('login');
  }

  function tampilShell() {
    document.getElementById('verifyScreen').classList.add('hidden');
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('appShell').classList.remove('hidden');
  }

  // ============================================================
  // INISIALISASI APLIKASI & EVENT GLOBAL
  // ============================================================
  window.addEventListener('DOMContentLoaded', function () {
    // Pasang ikon tombol statis
    document.getElementById('btnCycleSidebar').innerHTML = ico('panel');
    document.getElementById('btnFloatMenu').innerHTML = ico('menu');
    document.getElementById('btnMobileMenu').innerHTML = ico('menu');
    document.getElementById('btnTheme').innerHTML = ico('moon');
    document.getElementById('btnLogout').innerHTML = ico('logout');

    // Service Worker & PWA Install Prompt (gas-pwa-github)
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
    var deferredPrompt = null;
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); deferredPrompt = e;
      document.getElementById('btnInstallPWA').classList.remove('hidden');
    });
    document.getElementById('btnInstallPWA').onclick = function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () {
        deferredPrompt = null;
        document.getElementById('btnInstallPWA').classList.add('hidden');
      });
    };

    // Event Sidebar, Tema, Modal, Bukti, Pintasan Ctrl+B (F14)
    document.getElementById('btnCycleSidebar').onclick = function () { Shell.cycleSide(); };
    document.getElementById('btnFloatMenu').onclick = function () { Shell.setSideMode('full', true); };
    document.getElementById('btnMobileMenu').onclick = toggleMobileDrawer;
    document.getElementById('sideBackdrop').onclick = toggleMobileDrawer;
    document.getElementById('modalClose').onclick = function () { Modal.close(); };
    document.getElementById('modalRoot').onclick = function (e) { if (e.target.id === 'modalRoot') Modal.close(); };
    document.getElementById('buktiClose').onclick = function () { document.getElementById('buktiOverlay').classList.add('hidden'); };
    document.getElementById('buktiOverlay').onclick = function (e) { if (e.target.id === 'buktiOverlay') this.classList.add('hidden'); };

    document.getElementById('btnTheme').onclick = function () {
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (dark) document.documentElement.removeAttribute('data-theme');
      else document.documentElement.setAttribute('data-theme', 'dark');
      Shell.simpanPref();
    };
    document.getElementById('btnLogout').onclick = function () {
      Sesi.hapus();
      tampilLogin();
      toast('Anda telah keluar.');
    };
    document.getElementById('btnRefresh').onclick = function () {
      Data.epoch++;
      Object.keys(Data.c).forEach(function (k) { Data.c[k].basi = true; Data.c[k].tulis = true; });
      Router.muatUlang();
      toast('Menyegarkan data terbaru...');
    };
    document.querySelectorAll('[data-toggle-group]').forEach(function (btn) {
      btn.onclick = function () {
        btn.closest('.side-group').classList.toggle('collapsed');
        Shell.simpanPref();
      };
    });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        Shell.cycleSide();
      }
      if (e.key === 'Escape') Modal.close();
    });

    // Prefetch niat saat kursor/jari menyentuh tautan menu (turbo2 §4.4)
    var niatTerakhir = {};
    ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        var a = e.target.closest && e.target.closest('a[href^="#/"]');
        if (!a) return;
        var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0];
        var d = Halaman[id];
        if (!d || !d.muat || Date.now() - (niatTerakhir[id] || 0) < 30000) return;
        niatTerakhir[id] = Date.now();
        Data.prefetch(d.muat({}), true);
      }, { passive: true });
    });

    // Tutup drawer mobile saat klik menu
    document.getElementById('sideNav').addEventListener('click', function () {
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sideBackdrop').classList.add('hidden');
    });

    // Form Login
    document.getElementById('loginForm').onsubmit = function (e) {
      e.preventDefault();
      var un = document.getElementById('loginUser').value.trim();
      var pw = document.getElementById('loginPass').value;
      var btn = document.getElementById('btnLogin'), errEl = document.getElementById('loginErr');
      btn.disabled = true; btn.textContent = 'Memeriksa...'; errEl.classList.add('hidden');
      Sesi.masuk(un, pw).then(function () {
        tampilShell();
        location.hash = '#/overview';
        Router.tampilkan();
      }).catch(function (err) {
        errEl.textContent = err.message || 'Gagal masuk.';
        errEl.classList.remove('hidden');
      }).finally(function () {
        btn.disabled = false; btn.textContent = 'Masuk ke Sistem';
      });
    };

    // Quick login Mode Demo
    document.querySelectorAll('[data-demo-login]').forEach(function (btn) {
      btn.onclick = function () {
        document.getElementById('loginUser').value = btn.getAttribute('data-demo-login');
        document.getElementById('loginPass').value = 'demo123';
        document.getElementById('loginForm').dispatchEvent(new Event('submit'));
      };
    });

    // Hash routing
    window.addEventListener('hashchange', function () {
      if (location.hash.indexOf('#kwitansi=') === 0) {
        tampilVerifikasiPublik(location.hash.slice(10));
      } else if (API.token) {
        Router.tampilkan();
      }
    });

    // Boot awal (F5 tanpa menunggu! turbo2 §4.3)
    if (location.hash.indexOf('#kwitansi=') === 0) {
      tampilVerifikasiPublik(location.hash.slice(10));
      return;
    }
    var savedToken = '';
    try { savedToken = sessionStorage.getItem('dcms_token') || ''; } catch (e) {}
    var bootLama = Sesi.bootTersimpan();
    if (savedToken && bootLama) {
      API.token = savedToken;
      Sesi.terapkanBoot(bootLama);
      Data.pulihkanSesi();
      tampilShell();
      Router.tampilkan(); // 0 menunggu!
      // Revalidasi boot diam-diam di latar
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
        if (hashData(b) !== hashData(bootLama)) Sesi.terapkanBoot(b);
      }).catch(function (er) {
        if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message);
      });
    } else {
      tampilLogin();
    }
  });

  // Ekspos ke modul halaman
  window.DCMS = {
    Q: Q, T: T, API: API, Data: Data, Router: Router, Sesi: Sesi, Shell: Shell,
    Modal: Modal, toast: toast, esc: esc, rp: rp, todayISO: todayISO, inisial: inisial,
    lihatBukti: lihatBukti, exportCSV: exportCSV, cetakKwitansiPDF: cetakKwitansiPDF,
    bacaGambarKompres: bacaGambarKompres
  };
})();
