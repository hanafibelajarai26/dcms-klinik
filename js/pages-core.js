/**
 * pages-core.js — Halaman Overview (F1), Jadwal & Antrean (F3), Data Pasien (F2), Rekam Medis & Odontogram (F4)
 */
(function () {
  'use strict';
  var D = window.DCMS, Q = D.Q, T = D.T, esc = D.esc, rp = D.rp;

  // ============================================================
  // F1. DASHBOARD OVERVIEW
  // ============================================================
  D.Router.daftar('overview', {
    judul: 'Ringkasan Klinik',
    sub: 'Pantau antrean hari ini, pemasukan, piutang cicilan & stok kritis',
    muat: function () { return [['dash.data', {}]]; },
    render: function (ctx) {
      ctx.setAksi('<a href="#/jadwal" class="btn btn-primary btn-sm">' + ico('plus') + ' Jadwal Baru</a>');
      return Q('dash.data', {}).then(function (d) {
        if (ctx.basi()) return;
        var k = d.kpi || {};
        var maxOmz = Math.max(1, (d.tren || []).reduce(function (m, x) { return Math.max(m, x.omzet); }, 0));
        var bars = (d.tren || []).map(function (x, i) {
          var h = Math.max(8, Math.round((x.omzet / maxOmz) * 110));
          var xPos = 24 + i * 56;
          return '<g><rect x="' + xPos + '" y="' + (130 - h) + '" width="32" height="' + h + '" rx="8" fill="' + (i === d.tren.length - 1 ? '#111111' : '#C9A7F2') + '"/>' +
            '<text x="' + (xPos + 16) + '" y="148" text-anchor="middle" font-size="11" fill="#6B6B76">' + esc(x.label) + '</text>' +
            '<text x="' + (xPos + 16) + '" y="' + (124 - h) + '" text-anchor="middle" font-size="10" font-weight="600" fill="#1B1B1F">' + x.kunjungan + '</text></g>';
        }).join('');

        ctx.el.innerHTML =
          '<div class="kpi-grid">' +
            '<div class="kpi-card kpi-lavender"><div class="kpi-top"><span>Pasien Hari Ini</span><span class="kpi-ico">' + ico('users') + '</span></div><div class="kpi-val">' + (k.pasien_hari_ini || 0) + '</div><div class="kpi-sub">Total terdaftar: ' + (k.total_pasien || 0) + ' pasien</div></div>' +
            '<div class="kpi-card kpi-salmon"><div class="kpi-top"><span>Pemasukan Hari Ini</span><span class="kpi-ico">' + ico('receipt') + '</span></div><div class="kpi-val">' + (k.pemasukan_hari_ini != null ? rp(k.pemasukan_hari_ini) : '—') + '</div><div class="kpi-sub">' + (k.pemasukan_bulan != null ? ('Bulan ini: ' + rp(k.pemasukan_bulan)) : 'Khusus Owner/Kasir') + '</div></div>' +
            '<div class="kpi-card kpi-blue"><div class="kpi-top"><span>Cicilan Tertagih</span><span class="kpi-ico">' + ico('layers') + '</span></div><div class="kpi-val">' + (k.persen_tertagih || 0) + '%</div><div class="kpi-sub">' + (k.cicilan_menunggak || 0) + ' cicilan menunggak' + (k.piutang != null ? (' · Piutang ' + rp(k.piutang)) : '') + '</div></div>' +
          '</div>' +
          '<div class="grid-2-1">' +
            '<div class="card"><div class="card-head"><h3>Tren Kunjungan & Omzet (7 Hari)</h3><span class="caption">Angka di atas batang = jumlah kunjungan</span></div>' +
              '<svg viewBox="0 0 430 160" style="width:100%;height:auto;display:block">' + bars + '</svg>' +
            '</div>' +
            '<div class="card"><div class="card-head"><h3>Stok Kritis & Kedaluwarsa</h3><a href="#/inventaris" class="caption">Lihat semua →</a></div>' +
              ((d.stok_kritis || []).length ? '<div class="stack-sm">' + d.stok_kritis.map(function (b) {
                return '<div class="row-between" style="padding:8px 0;border-bottom:1px solid var(--border)"><div><strong>' + esc(b.nama) + '</strong><div class="caption">Sisa ' + b.stok + ' ' + esc(b.satuan) + ' (min ' + b.stok_min + ')</div></div><span class="badge ' + (b.is_low ? 'b-bad' : 'b-warn') + '">' + (b.is_low ? 'Stok Rendah' : 'Hampir Exp') + '</span></div>';
              }).join('') + '</div>' : '<p class="muted">Semua stok bahan aman.</p>') +
            '</div>' +
          '</div>' +
          '<div class="card"><div class="card-head"><h3>Antrean Pasien Hari Ini</h3><a href="#/jadwal" class="btn btn-soft btn-sm">Buka Papan Kanban</a></div>' +
            ((d.antrean || []).length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>No</th><th>Jam</th><th>Pasien</th><th>Dokter</th><th>Tindakan</th><th>Status</th></tr></thead><tbody>' +
              d.antrean.map(function (j) {
                return '<tr><td><strong>' + esc(j.no_antrean) + '</strong></td><td class="num">' + esc(j.jam) + '</td><td><strong>' + esc(j.pasien_nama) + '</strong>' + (j.pasien_alergi ? ' <span class="badge b-bad">Alergi</span>' : '') + '</td><td>' + esc(j.dokter_nama) + '</td><td>' + esc(j.jenis) + '</td><td><span class="badge ' + statusCls(j.status) + '">' + esc(j.status) + '</span></td></tr>';
              }).join('') + '</tbody></table></div>' : '<p class="muted">Belum ada jadwal pasien hari ini.</p>') +
          '</div>';
      });
    }
  });

  function statusCls(st) {
    if (st === 'Selesai' || st === 'Lunas' || st === 'Terkirim') return 'b-ok';
    if (st === 'Sedang Tindakan' || st === 'Menunggu Kasir' || st === 'Menunggu Verifikasi') return 'b-warn';
    if (st === 'Batal' || st === 'Menunggak' || st === 'Terlambat' || st === 'Gagal') return 'b-bad';
    return 'b-info';
  }

  // ============================================================
  // F3. JADWAL & ANTREAN (BOARD KANBAN / LIST / KALENDER)
  // ============================================================
  var KOLOM_KANBAN = ['Terjadwal', 'Hadir', 'Sedang Tindakan', 'Menunggu Kasir', 'Selesai'];

  D.Router.daftar('jadwal', {
    judul: 'Jadwal & Antrean',
    sub: 'Papan kanban antrean, daftar jadwal & kalender per dokter (anti double-booking)',
    muat: function () { return [['jadwal.list', {}], ['pasien.list', {}], ['dokter.list', { aktif_saja: true }]]; },
    render: function (ctx) {
      var view = ctx.state.view || 'board';
      var tglFilter = ctx.state.tanggal || D.todayISO();
      ctx.setAksi('<button id="btnAddJadwal" class="btn btn-primary btn-sm">' + ico('plus') + ' Buat Jadwal</button>');

      return Promise.all([Q('jadwal.list', {}), Q('pasien.list', {}), Q('dokter.list', { aktif_saja: true })]).then(function (res) {
        if (ctx.basi()) return;
        var allJadwal = res[0] || [], pasien = res[1] || [], dokter = res[2] || [];
        var list = tglFilter === 'semua' ? allJadwal : allJadwal.filter(function (j) { return j.tanggal === tglFilter; });

        var controls = '<div class="row-between">' +
          '<div class="row-gap">' +
            '<input type="date" id="jdwTgl" value="' + esc(tglFilter === 'semua' ? '' : tglFilter) + '" style="width:auto">' +
            '<button class="btn btn-soft btn-sm" id="jdwSemua">' + (tglFilter === 'semua' ? 'Tampil Hari Ini' : 'Semua Tanggal') + '</button>' +
          '</div>' +
          '<div class="seg-toggle">' +
            '<button data-v="board" class="' + (view === 'board' ? 'active' : '') + '">Board</button>' +
            '<button data-v="list" class="' + (view === 'list' ? 'active' : '') + '">List</button>' +
            '<button data-v="kalender" class="' + (view === 'kalender' ? 'active' : '') + '">Kalender</button>' +
          '</div></div>';

        var bodyHtml = '';
        if (view === 'board') {
          bodyHtml = '<div class="kanban">' + KOLOM_KANBAN.map(function (st) {
            var cards = list.filter(function (j) { return j.status === st; });
            var nextIdx = KOLOM_KANBAN.indexOf(st) + 1;
            var nextSt = KOLOM_KANBAN[nextIdx] || '';
            return '<div class="k-col" data-drop-status="' + st + '"><div class="k-col-head"><strong>' + st + '</strong><span class="k-count">' + cards.length + '</span></div>' +
              cards.map(function (j) {
                return '<div class="k-card" draggable="true" data-jid="' + esc(j.id) + '">' +
                  '<div class="row-between"><span class="badge b-lav">' + esc(j.jenis) + '</span><strong class="num">' + esc(j.no_antrean) + '</strong></div>' +
                  '<div><strong>' + esc(j.pasien_nama) + '</strong><div class="caption">' + esc(j.jenis) + ' · ' + esc(j.jam) + '</div></div>' +
                  (j.pasien_alergi ? '<div class="badge b-bad">⚠ ' + esc(j.pasien_alergi) + '</div>' : '') +
                  '<div class="k-card-foot"><div class="row-gap"><span class="dot" style="background:' + esc(j.dokter_warna || '#A9C4F2') + '"></span><span class="caption">' + esc(j.dokter_nama) + '</span></div>' +
                  (nextSt ? '<button class="chip-btn" data-move="' + esc(j.id) + '" data-to="' + nextSt + '">→ ' + nextSt.split(' ')[0] + '</button>' : '') +
                  '</div></div>';
              }).join('') + '</div>';
          }).join('') + '</div>';
        } else if (view === 'list') {
          bodyHtml = '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Antrean</th><th>Tanggal & Jam</th><th>Pasien</th><th>Dokter</th><th>Jenis</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
            list.map(function (j) {
              return '<tr><td><strong>' + esc(j.no_antrean) + '</strong></td><td class="num">' + esc(j.tanggal) + ' ' + esc(j.jam) + '</td><td><strong>' + esc(j.pasien_nama) + '</strong><div class="caption">' + esc(j.pasien_rm) + '</div></td><td>' + esc(j.dokter_nama) + '</td><td>' + esc(j.jenis) + '</td><td><span class="badge ' + statusCls(j.status) + '">' + esc(j.status) + '</span></td>' +
                '<td><select class="jdw-st-sel" data-jid="' + esc(j.id) + '" style="width:auto;padding:5px 8px">' +
                KOLOM_KANBAN.concat(['Batal']).map(function (s) { return '<option value="' + s + '"' + (j.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
                '</select></td></tr>';
            }).join('') + '</tbody></table></div></div>';
        } else {
          // Kalender per Dokter
          bodyHtml = '<div class="grid-3">' + dokter.map(function (dk) {
            var dj = list.filter(function (j) { return j.dokter_id === dk.id && j.status !== 'Batal'; });
            return '<div class="card"><div class="card-head"><div class="row-gap"><span class="dot" style="background:' + esc(dk.warna) + ';width:12px;height:12px"></span><h3>' + esc((dk.gelar || '') + ' ' + dk.nama) + '</h3></div><span class="badge b-info">' + dj.length + ' pasien</span></div>' +
              '<p class="caption" style="margin-bottom:10px">' + esc(dk.jadwal_praktik || '-') + '</p>' +
              (dj.length ? '<div class="stack-sm">' + dj.map(function (j) {
                return '<div class="row-between" style="padding:8px;background:var(--surface-2);border-radius:12px"><div><strong class="num">' + esc(j.jam) + '</strong> · ' + esc(j.pasien_nama) + '<div class="caption">' + esc(j.jenis) + '</div></div><span class="badge ' + statusCls(j.status) + '">' + esc(j.status) + '</span></div>';
              }).join('') + '</div>' : '<p class="muted">Belum ada jadwal.</p>') + '</div>';
          }).join('') + '</div>';
        }

        ctx.el.innerHTML = controls + bodyHtml;

        ctx.nanti(function () {
          document.querySelectorAll('.seg-toggle button').forEach(function (b) {
            b.onclick = function () { ctx.state.view = b.getAttribute('data-v'); D.Router.tampilkan({ diam: true }); };
          });
          document.getElementById('jdwTgl').onchange = function (e) { ctx.state.tanggal = e.target.value || 'semua'; D.Router.tampilkan({ diam: true }); };
          document.getElementById('jdwSemua').onclick = function () { ctx.state.tanggal = tglFilter === 'semua' ? D.todayISO() : 'semua'; D.Router.tampilkan({ diam: true }); };

          // Pindah status via tombol atau select
          var ubahStatus = function (id, st) {
            T('jadwal.status', { id: id, status: st }, { sesudah: [['jadwal.list', {}], ['dash.data', {}]] }).then(function () {
              D.toast('Status diperbarui ke ' + st, 'ok');
              D.Router.muatUlang();
            }).catch(function (e) { D.toast(e.message, 'err'); });
          };
          document.querySelectorAll('[data-move]').forEach(function (btn) {
            btn.onclick = function () { ubahStatus(btn.getAttribute('data-move'), btn.getAttribute('data-to')); };
          });
          document.querySelectorAll('.jdw-st-sel').forEach(function (sel) {
            sel.onchange = function () { ubahStatus(sel.getAttribute('data-jid'), sel.value); };
          });

          // Drag & Drop Kanban
          var dragId = null;
          document.querySelectorAll('.k-card').forEach(function (c) {
            c.ondragstart = function () { dragId = c.getAttribute('data-jid'); };
          });
          document.querySelectorAll('.k-col').forEach(function (col) {
            col.ondragover = function (e) { e.preventDefault(); };
            col.ondrop = function (e) {
              e.preventDefault();
              if (dragId) ubahStatus(dragId, col.getAttribute('data-drop-status'));
              dragId = null;
            };
          });

          // Modal Tambah Jadwal
          var btnAdd = document.getElementById('btnAddJadwal');
          if (btnAdd) btnAdd.onclick = function () {
            D.Modal.open('Buat Jadwal & Antrean Baru',
              '<form id="frmJdw" class="stack-md">' +
                '<div class="field"><label>Pasien</label><select name="pasien_id" required>' + pasien.map(function (p) { return '<option value="' + p.id + '">' + esc(p.nama) + ' (' + esc(p.no_rm) + ')</option>'; }).join('') + '</select></div>' +
                '<div class="field"><label>Dokter Gigi</label><select name="dokter_id" required>' + dokter.map(function (d) { return '<option value="' + d.id + '">' + esc((d.gelar || '') + ' ' + d.nama) + '</option>'; }).join('') + '</select></div>' +
                '<div class="grid-2"><div class="field"><label>Tanggal</label><input type="date" name="tanggal" value="' + D.todayISO() + '" required></div><div class="field"><label>Jam</label><input type="time" name="jam" value="10:00" required></div></div>' +
                '<div class="field"><label>Jenis Kunjungan</label><input name="jenis" value="Kontrol / Perawatan" required></div>' +
                '<div class="field"><label>Keluhan Awal</label><textarea name="keluhan_awal" rows="2"></textarea></div>' +
                '<button type="submit" class="btn btn-primary btn-full">Simpan Jadwal</button>' +
              '</form>',
              function (body) {
                body.querySelector('#frmJdw').onsubmit = function (e) {
                  e.preventDefault();
                  var fd = Object.fromEntries(new FormData(e.target).entries());
                  T('jadwal.save', fd, { sesudah: [['jadwal.list', {}], ['dash.data', {}]] }).then(function () {
                    D.Modal.close(); D.toast('Jadwal berhasil ditambahkan!', 'ok'); D.Router.muatUlang();
                  }).catch(function (err) { D.toast(err.message, 'err'); });
                };
              });
          };
        });
      });
    }
  });

  // ============================================================
  // F2. PENDAFTARAN & DATA PASIEN
  // ============================================================
  D.Router.daftar('pasien', {
    judul: 'Data Pasien',
    sub: 'Direktori pasien, validasi anti-duplikat & banner peringatan alergi',
    muat: function () { return [['pasien.list', {}]]; },
    render: function (ctx) {
      ctx.setAksi('<button id="btnAddPasien" class="btn btn-primary btn-sm">' + ico('plus') + ' Pasien Baru</button>');
      var cari = ctx.state.q || '';
      return Q('pasien.list', {}).then(function (all) {
        if (ctx.basi()) return;
        var list = (all || []).filter(function (p) {
          if (!cari) return true;
          var q = cari.toLowerCase();
          return String(p.nama).toLowerCase().indexOf(q) !== -1 || String(p.no_rm).toLowerCase().indexOf(q) !== -1 || String(p.no_wa).indexOf(q) !== -1;
        });
        ctx.el.innerHTML =
          '<div class="card"><div class="card-head"><input id="pasCari" class="search-input" placeholder="Cari nama, No. RM, atau WA..." value="' + esc(cari) + '"><span class="caption">' + list.length + ' pasien</span></div>' +
          '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>No. RM</th><th>Nama Pasien</th><th>WhatsApp</th><th>Alergi / Medis</th><th>WA Promo</th><th>Aksi</th></tr></thead><tbody>' +
          list.map(function (p) {
            return '<tr><td><code>' + esc(p.no_rm) + '</code></td><td><strong>' + esc(p.nama) + '</strong><div class="caption">' + esc(p.alamat || '-') + '</div></td><td class="num">' + esc(p.no_wa) + '</td>' +
              '<td>' + (p.alergi ? '<span class="badge b-bad">⚠ ' + esc(p.alergi) + '</span>' : '<span class="caption">Tidak ada</span>') + '</td>' +
              '<td><span class="badge ' + (p.opt_out_wa === 'YA' ? 'b-warn' : 'b-ok') + '">' + (p.opt_out_wa === 'YA' ? 'Opt-Out' : 'Aktif') + '</span></td>' +
              '<td><button class="btn btn-soft btn-sm" data-detail="' + esc(p.id) + '">Profil</button></td></tr>';
          }).join('') + '</tbody></table></div></div>';

        ctx.nanti(function () {
          document.getElementById('pasCari').oninput = function (e) { ctx.state.q = e.target.value; D.Router.tampilkan({ diam: true }); };
          document.querySelectorAll('[data-detail]').forEach(function (btn) {
            btn.onclick = function () { bukaProfilPasien(btn.getAttribute('data-detail')); };
          });
          var btnAdd = document.getElementById('btnAddPasien');
          if (btnAdd) btnAdd.onclick = function () { bukaFormPasien(null); };
        });
      });
    }
  });

  function bukaFormPasien(p) {
    p = p || {};
    D.Modal.open(p.id ? 'Ubah Data Pasien' : 'Daftar Pasien Baru',
      '<form id="frmPas" class="stack-md">' +
        (p.id ? '<input type="hidden" name="id" value="' + esc(p.id) + '">' : '') +
        '<div class="grid-2"><div class="field"><label>Nama Lengkap *</label><input name="nama" value="' + esc(p.nama || '') + '" required></div><div class="field"><label>No. WhatsApp (08xxx / 628xxx) *</label><input name="no_wa" value="' + esc(p.no_wa || '') + '" required></div></div>' +
        '<div class="grid-2"><div class="field"><label>NIK</label><input name="nik" value="' + esc(p.nik || '') + '"></div><div class="field"><label>Tanggal Lahir</label><input type="date" name="tgl_lahir" value="' + esc(p.tgl_lahir || '') + '"></div></div>' +
        '<div class="grid-2"><div class="field"><label>Jenis Kelamin</label><select name="jenis_kelamin"><option value="P"' + (p.jenis_kelamin === 'P' ? ' selected' : '') + '>Perempuan</option><option value="L"' + (p.jenis_kelamin === 'L' ? ' selected' : '') + '>Laki-laki</option></select></div><div class="field"><label>Email</label><input type="email" name="email" value="' + esc(p.email || '') + '"></div></div>' +
        '<div class="field"><label>Alergi / Kondisi Medis Khusus</label><input name="alergi" placeholder="Contoh: Alergi Penisilin, Hipertensi" value="' + esc(p.alergi || '') + '"></div>' +
        '<div class="field"><label>Alamat</label><textarea name="alamat" rows="2">' + esc(p.alamat || '') + '</textarea></div>' +
        '<label class="row-gap"><input type="checkbox" name="opt_out_wa" style="width:auto"' + (p.opt_out_wa === 'YA' ? ' checked' : '') + '> Jangan kirim pesan broadcast/promosi WA (Opt-Out)</label>' +
        '<button type="submit" class="btn btn-primary btn-full">Simpan Pasien</button>' +
      '</form>',
      function (body) {
        body.querySelector('#frmPas').onsubmit = function (e) {
          e.preventDefault();
          var fd = Object.fromEntries(new FormData(e.target).entries());
          fd.opt_out_wa = !!e.target.querySelector('[name="opt_out_wa"]').checked;
          T('pasien.save', fd, { sesudah: [['pasien.list', {}]] }).then(function () {
            D.Modal.close(); D.toast('Data pasien tersimpan!', 'ok'); D.Router.muatUlang();
          }).catch(function (err) { D.toast(err.message, 'err'); });
        };
      });
  }

  function bukaProfilPasien(id) {
    D.Modal.open('Profil & Riwayat Pasien', '<p class="muted">Memuat profil...</p>');
    Q('pasien.detail', { id: id }).then(function (d) {
      var p = d.pasien || {};
      var html = '<div class="stack-md">' +
        (p.alergi ? '<div class="allergy-banner">' + ico('alert') + ' PERINGATAN ALERGI / MEDIS: ' + esc(p.alergi) + '</div>' : '') +
        '<div class="row-between"><div><h3>' + esc(p.nama) + '</h3><span class="caption">' + esc(p.no_rm) + ' · WA: ' + esc(p.no_wa) + '</span></div><button id="btnEditPas" class="btn btn-soft btn-sm">Ubah Data</button></div>' +
        '<div class="card" style="padding:14px"><strong>Riwayat Rekam Medis (' + (d.rekam_medis || []).length + ')</strong>' +
          ((d.rekam_medis || []).length ? d.rekam_medis.slice(0, 5).map(function (r) {
            return '<div style="padding:8px 0;border-bottom:1px solid var(--border)"><strong>' + esc(r.tanggal) + '</strong> — ' + esc(r.diagnosa) + '<div class="caption">' + esc(r.catatan) + '</div></div>';
          }).join('') : '<p class="caption">Belum ada catatan klinis atau dibatasi peran.</p>') +
        '</div>' +
        '<div class="card" style="padding:14px"><strong>Tagihan (' + (d.tagihan || []).length + ')</strong>' +
          ((d.tagihan || []).length ? d.tagihan.slice(0, 5).map(function (t) {
            return '<div class="row-between" style="padding:6px 0;border-bottom:1px solid var(--border)"><span>' + esc(t.nama_tagihan) + '</span><span class="badge ' + statusCls(t.status) + '">' + rp(t.jumlah) + ' · ' + esc(t.status) + '</span></div>';
          }).join('') : '<p class="caption">Belum ada tagihan.</p>') +
        '</div></div>';
      document.getElementById('modalBody').innerHTML = html;
      document.getElementById('btnEditPas').onclick = function () { bukaFormPasien(p); };
    }).catch(function (e) { D.toast(e.message, 'err'); });
  }

  // ============================================================
  // F4. REKAM MEDIS & ODONTOGRAM INTERAKTIF 32 GIGI
  // ============================================================
  var GIGI_ATAS = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
  var GIGI_BAWAH = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
  var ST_GIGI = ['', 'karies', 'tambal', 'cabut', 'behel'];

  D.Router.daftar('rekam-medis', {
    judul: 'Rekam Medis & Odontogram',
    sub: 'Pencatatan klinis, odontogram 32 gigi, foto rontgen & potong stok otomatis',
    muat: function () { return [['rm.list', {}], ['pasien.list', {}], ['master.all', {}]]; },
    render: function (ctx) {
      var peran = D.Sesi.boot && D.Sesi.boot.me.peran;
      if (peran !== 'Admin') ctx.setAksi('<button id="btnAddRM" class="btn btn-primary btn-sm">' + ico('plus') + ' Catat Rekam Medis</button>');

      return Promise.all([Q('rm.list', {}).catch(function () { return []; }), Q('pasien.list', {}), Q('master.all', {})]).then(function (res) {
        if (ctx.basi()) return;
        var listAll = res[0] || [], pasien = res[1] || [], master = res[2] || {};
        var tindakans = (master.tindakan || []).filter(function (t) { return String(t.aktif) !== 'FALSE'; });
        var filterPas = ctx.state.pasien_id || '';
        var list = filterPas ? listAll.filter(function (r) { return r.pasien_id === filterPas; }) : listAll;

        var renderPrevCards = function (pasId) {
          var prev = listAll.filter(function (r) { return r.pasien_id === pasId; });
          if (!prev.length) return '<div class="caption">Belum ada riwayat perawatan sebelumnya untuk pasien ini.</div>';
          return '<div class="stack-sm" style="max-height:170px;overflow-y:auto">' + prev.map(function (r) {
            var tnd = []; try { tnd = JSON.parse(r.tindakan_json || '[]'); } catch (e) {}
            return '<div style="padding:8px 10px;background:var(--surface);border:1px solid var(--border);border-radius:10px;font-size:12.5px">' +
              '<div class="row-between"><strong class="num">' + esc(r.tanggal) + '</strong><span class="caption">' + esc(r.dokter_nama) + '</span></div>' +
              '<div><strong>Keluhan:</strong> ' + esc(r.keluhan || '-') + '</div>' +
              (r.objektif ? '<div><strong>Objektif:</strong> ' + esc(r.objektif) + '</div>' : '') +
              '<div><strong>Diagnosa:</strong> ' + esc(r.diagnosa || '-') + '</div>' +
              (tnd.length ? '<div style="margin-top:4px">' + tnd.map(function (t) { return '<span class="badge b-lav">' + esc(t.nama) + '</span> '; }).join('') + '</div>' : '') +
              (r.catatan ? '<div class="caption" style="margin-top:3px">Catatan: ' + esc(r.catatan) + '</div>' : '') +
            '</div>';
          }).join('') + '</div>';
        };

        ctx.el.innerHTML = '<div class="card"><div class="card-head"><h3>Riwayat Kunjungan Klinis</h3>' +
          '<div class="row-gap"><select id="rmFilterPas" style="width:auto;padding:6px 10px"><option value="">Semua Pasien (' + listAll.length + ')</option>' +
            pasien.map(function (p) { return '<option value="' + esc(p.id) + '"' + (filterPas === p.id ? ' selected' : '') + '>' + esc(p.nama) + ' (' + esc(p.no_rm) + ')</option>'; }).join('') +
          '</select></div></div>' +
          (list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Pasien</th><th>Dokter</th><th>Keluhan, Objektif & Diagnosa</th><th>Tindakan</th><th>Aksi</th></tr></thead><tbody>' +
            list.map(function (r) {
              var tnd = []; try { tnd = JSON.parse(r.tindakan_json || '[]'); } catch (e) {}
              return '<tr><td class="num">' + esc(r.tanggal) + '</td><td><strong>' + esc(r.pasien_nama) + '</strong><div class="caption">' + esc(r.pasien_rm) + '</div></td><td>' + esc(r.dokter_nama) + '</td>' +
                '<td><strong>' + esc(r.diagnosa) + '</strong><div class="caption">Keluhan: ' + esc(r.keluhan || '-') + '</div>' + (r.objektif ? '<div class="caption">Objektif: ' + esc(r.objektif) + '</div>' : '') + '</td>' +
                '<td>' + tnd.map(function (t) { return '<span class="badge b-lav">' + esc(t.nama) + '</span> '; }).join('') + '</td>' +
                '<td><button class="btn btn-soft btn-sm" data-rm-hist="' + esc(r.pasien_id) + '" data-rm-nama="' + esc(r.pasien_nama) + '">Riwayat</button></td></tr>';
            }).join('') + '</tbody></table></div>' : '<p class="muted">Belum ada catatan rekam medis.</p>') + '</div>';

        ctx.nanti(function () {
          var selFilter = document.getElementById('rmFilterPas');
          if (selFilter) selFilter.onchange = function (e) { ctx.state.pasien_id = e.target.value; D.Router.tampilkan({ diam: true }); };
          document.querySelectorAll('[data-rm-hist]').forEach(function (b) {
            b.onclick = function () {
              var pid = b.getAttribute('data-rm-hist'), pnm = b.getAttribute('data-rm-nama');
              D.Modal.open('Riwayat Perawatan — ' + pnm, '<div class="stack-sm">' + renderPrevCards(pid) + '</div>');
            };
          });
          var btn = document.getElementById('btnAddRM');
          if (!btn) return;
          btn.onclick = function () {
            var odonto = {};
            var renderRow = function (arr) {
              return '<div class="odonto-row">' + arr.map(function (n) {
                return '<button type="button" class="tooth" data-tooth="' + n + '">' + n + '</button>';
              }).join('') + '</div>';
            };
            var firstPas = pasien[0] ? pasien[0].id : '';
            D.Modal.open('Input Rekam Medis & Odontogram',
              '<form id="frmRM" class="stack-md">' +
                '<div class="field"><label>Pasien</label><select name="pasien_id" id="rmSelPas" required>' + pasien.map(function (p) { return '<option value="' + p.id + '"' + (filterPas === p.id ? ' selected' : '') + '>' + esc(p.nama) + (p.alergi ? ' [⚠ ' + esc(p.alergi) + ']' : '') + '</option>'; }).join('') + '</select></div>' +
                '<div class="card" style="padding:12px;background:var(--surface-2)"><div class="caption" style="font-weight:700;margin-bottom:6px">RIWAYAT PERAWATAN SEBELUMNYA</div><div id="rmPrevHist">' + renderPrevCards(filterPas || firstPas) + '</div></div>' +
                '<div class="odonto-wrap">' +
                  '<div class="row-between"><strong class="caption">ODONTOGRAM INTERAKTIF (Pilih status lalu klik gigi)</strong>' +
                    '<select id="odontoStatusOpt" style="width:auto;padding:5px 10px;font-size:12.5px">' +
                      '<option value="karies">Karies (Merah)</option>' +
                      '<option value="tambal">Tambal (Biru)</option>' +
                      '<option value="cabut">Cabut (Gelap)</option>' +
                      '<option value="behel">Behel / Ortho (Ungu)</option>' +
                      '<option value="">Normal / Hapus Status</option>' +
                    '</select>' +
                  '</div>' +
                  renderRow(GIGI_ATAS) + renderRow(GIGI_BAWAH) +
                '</div>' +
                '<div class="field"><label>Keluhan</label><input name="keluhan" required></div>' +
                '<div class="field"><label>Objektif</label><textarea name="objektif" rows="2" placeholder="Hasil pemeriksaan fisik / klinis intraoral & ekstraoral"></textarea></div>' +
                '<div class="field"><label>Diagnosa</label><input name="diagnosa" required></div>' +
                '<div class="field"><label>Pilih Tindakan (Otomatis potong stok bahan standar)</label><div class="row-wrap">' +
                  tindakans.map(function (t) { return '<label class="chip-btn"><input type="checkbox" class="rm-tnd" value="' + esc(t.id) + '" data-nama="' + esc(t.nama) + '" data-tarif="' + t.tarif + '" style="width:auto;margin-right:5px">' + esc(t.nama) + ' (' + rp(t.tarif) + ')</label>'; }).join('') +
                '</div></div>' +
                '<div class="field"><label>Catatan Tambahan</label><textarea name="catatan" rows="2"></textarea></div>' +
                '<label class="row-gap"><input type="checkbox" name="buat_tagihan" checked style="width:auto"> Sekaligus terbitkan tagihan ke Kasir</label>' +
                '<button type="submit" class="btn btn-primary btn-full">Simpan Rekam Medis</button>' +
              '</form>',
              function (body) {
                var selPas = body.querySelector('#rmSelPas'), prevBox = body.querySelector('#rmPrevHist');
                if (selPas && prevBox) selPas.onchange = function () { prevBox.innerHTML = renderPrevCards(selPas.value); };
                var selStatus = body.querySelector('#odontoStatusOpt');
                body.querySelectorAll('.tooth').forEach(function (tBtn) {
                  tBtn.onclick = function () {
                    var n = tBtn.getAttribute('data-tooth');
                    var pilih = selStatus ? selStatus.value : '';
                    var next = (pilih && odonto[n] === pilih) ? '' : pilih;
                    if (next) odonto[n] = next; else delete odonto[n];
                    tBtn.className = 'tooth' + (next ? ' st-' + next : '');
                  };
                });
                body.querySelector('#frmRM').onsubmit = function (e) {
                  e.preventDefault();
                  var fd = Object.fromEntries(new FormData(e.target).entries());
                  var tnd = [];
                  body.querySelectorAll('.rm-tnd:checked').forEach(function (c) {
                    tnd.push({ id: c.value, nama: c.getAttribute('data-nama'), qty: 1, tarif: Number(c.getAttribute('data-tarif')) });
                  });
                  fd.tindakan = tnd;
                  fd.odontogram = odonto;
                  fd.buat_tagihan = !!e.target.querySelector('[name="buat_tagihan"]').checked;
                  T('rm.save', fd, { sesudah: [['rm.list', {}], ['billing.list', {}], ['inv.list', {}]] }).then(function () {
                    D.Modal.close(); D.toast('Rekam medis tersimpan & stok bahan diperbarui!', 'ok'); D.Router.muatUlang();
                  }).catch(function (err) { D.toast(err.message, 'err'); });
                };
              });
          };
        });
      });
    }
  });
})();
