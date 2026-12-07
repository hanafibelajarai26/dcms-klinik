/**
 * pages-admin.js — Notifikasi WA & CRM (F7 + gas-notifikasi-wa-crm) & Pengaturan Owner
 * (Master Data F11, Branding F12, Dokter F13, Pengguna RBAC, Script Properties Rahasia, Migrasi Database, Audit Log)
 */
(function () {
  'use strict';
  var D = window.DCMS, Q = D.Q, T = D.T, esc = D.esc, rp = D.rp;

  // ============================================================
  // F7. WHATSAPP NOTIFIKASI & CRM KONTAK (gas-notifikasi-wa-crm)
  // ============================================================
  D.Router.daftar('whatsapp', {
    judul: 'Pengingat WhatsApp & CRM',
    sub: 'Mode semi-otomatis (wa.me) & otomatis (Fonnte), blast ber-batch & CRM kontak terpadu',
    muat: function () { return [['wa.overview', {}], ['crm.list', {}]]; },
    render: function (ctx) {
      var tab = ctx.state.tab || 'antrean';
      ctx.setAksi('<button id="btnSyncCRM" class="btn btn-soft btn-sm">Sinkron CRM</button><button id="btnBlastWA" class="btn btn-primary btn-sm">Buat Blast WA</button>');

      return Promise.all([Q('wa.overview', {}), Q('crm.list', {})]).then(function (res) {
        if (ctx.basi()) return;
        var wa = res[0] || {}, crm = res[1] || {};
        var tabs = '<div class="row-between"><div class="seg-toggle">' +
          '<button data-tab="antrean" class="' + (tab === 'antrean' ? 'active' : '') + '">Antrean WA (' + (wa.antrian || []).length + ')</button>' +
          '<button data-tab="crm" class="' + (tab === 'crm' ? 'active' : '') + '">CRM Kontak (' + (crm.kontak || []).length + ')</button>' +
          '<button data-tab="template" class="' + (tab === 'template' ? 'active' : '') + '">Template Pesan</button>' +
          '</div><span class="badge ' + (wa.mode_wa === 'otomatis' ? 'b-ok' : 'b-info') + '">Mode: ' + (wa.mode_wa === 'otomatis' ? 'Otomatis (Fonnte)' : 'Semi-Otomatis (wa.me)') + '</span></div>';

        var body = '';
        if (tab === 'antrean') {
          body = '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Penerima</th><th>Event</th><th>Pesan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
            (wa.antrian || []).map(function (a) {
              var waLink = 'https://wa.me/' + encodeURIComponent(a.tujuan) + '?text=' + encodeURIComponent(a.pesan);
              return '<tr><td><strong>' + esc(a.nama_penerima) + '</strong><div class="caption num">' + esc(a.tujuan) + '</div></td>' +
                '<td><span class="badge b-lav">' + esc(a.event) + '</span></td>' +
                '<td style="max-width:340px;font-size:12.5px">' + esc(a.pesan) + '</td>' +
                '<td><span class="badge ' + (a.status === 'Terkirim' ? 'b-ok' : (a.status === 'Gagal' ? 'b-bad' : 'b-warn')) + '">' + esc(a.status) + '</span></td>' +
                '<td class="row-gap">' + (a.status === 'Antri' ? '<a class="btn btn-success btn-sm" href="' + waLink + '" target="_blank" rel="noopener">Kirim wa.me ↗</a><button class="btn btn-soft btn-sm" data-sent="' + esc(a.id) + '">Tandai Terkirim</button>' : '—') + '</td></tr>';
            }).join('') + '</tbody></table></div></div>';
        } else if (tab === 'crm') {
          body = '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kontak</th><th>Segmen</th><th>Status WA</th><th>Tag</th><th>Opt-Out</th><th>Aksi</th></tr></thead><tbody>' +
            (crm.kontak || []).map(function (k) {
              return '<tr><td><strong>' + esc(k.nama) + '</strong><div class="caption num">' + esc(k.no_wa) + ' · ' + esc(k.info) + '</div></td>' +
                '<td><span class="badge b-info">' + esc(k.segmen) + '</span></td>' +
                '<td><span class="badge ' + (k.status_wa === 'Terdaftar' ? 'b-ok' : 'b-warn') + '">' + esc(k.status_wa || 'Belum Cek') + '</span></td>' +
                '<td>' + esc(k.tag || '-') + '</td>' +
                '<td><span class="badge ' + (k.opt_out === 'YA' ? 'b-bad' : 'b-ok') + '">' + (k.opt_out === 'YA' ? 'Opt-Out' : 'Aktif') + '</span></td>' +
                '<td><button class="btn btn-soft btn-sm" data-edit-crm="' + esc(k.id) + '">Edit Tag</button></td></tr>';
            }).join('') + '</tbody></table></div></div>';
        } else {
          body = '<div class="stack-md">' + (wa.templates || []).map(function (t) {
            return '<div class="card stack-sm"><div class="row-between"><strong>' + esc(t.label) + '</strong><code>' + esc(t.jenis) + '</code></div>' +
              '<textarea id="tpl_' + esc(t.id) + '" rows="2">' + esc(t.isi) + '</textarea>' +
              '<div class="row-between"><span class="caption">Variabel: {nama}, {tanggal}, {jam}, {dokter}, {jumlah}, {nama_klinik}</span><button class="btn btn-primary btn-sm" data-save-tpl="' + esc(t.id) + '">Simpan Template</button></div></div>';
          }).join('') + '</div>';
        }

        ctx.el.innerHTML = tabs + body;

        ctx.nanti(function () {
          document.querySelectorAll('[data-tab]').forEach(function (b) {
            b.onclick = function () { ctx.state.tab = b.getAttribute('data-tab'); D.Router.tampilkan({ diam: true }); };
          });
          document.querySelectorAll('[data-sent]').forEach(function (b) {
            b.onclick = function () {
              T('wa.markSent', { id: b.getAttribute('data-sent') }, { sesudah: [['wa.overview', {}]] }).then(function () {
                D.toast('Ditandai terkirim.', 'ok'); D.Router.muatUlang();
              });
            };
          });
          document.querySelectorAll('[data-save-tpl]').forEach(function (b) {
            b.onclick = function () {
              var id = b.getAttribute('data-save-tpl');
              T('wa.templateSave', { id: id, isi: document.getElementById('tpl_' + id).value }, { sesudah: [['wa.overview', {}]] }).then(function () {
                D.toast('Template tersimpan!', 'ok');
              });
            };
          });
          document.querySelectorAll('[data-edit-crm]').forEach(function (b) {
            b.onclick = function () {
              var k = (crm.kontak || []).find(function (x) { return x.id === b.getAttribute('data-edit-crm'); });
              if (!k) return;
              var tag = prompt('Tag kontak (pisahkan koma):', k.tag || '');
              if (tag === null) return;
              T('crm.update', { id: k.id, tag: tag, opt_out: k.opt_out === 'YA', catatan: k.catatan }, { sesudah: [['crm.list', {}]] }).then(function () {
                D.toast('Kontak CRM diperbarui.', 'ok'); D.Router.muatUlang();
              });
            };
          });
          document.getElementById('btnSyncCRM').onclick = function () {
            T('crm.sync', {}, { sesudah: [['crm.list', {}]] }).then(function (r) {
              D.toast('CRM tersinkron: +' + r.inserted + ' baru, ' + r.updated + ' diperbarui.', 'ok'); D.Router.muatUlang();
            }).catch(function (e) { D.toast(e.message, 'err'); });
          };
          document.getElementById('btnBlastWA').onclick = function () {
            D.Modal.open('Buat Broadcast / Blast WA Ber-Batch',
              '<form id="frmBlast" class="stack-md">' +
                '<div class="field"><label>Judul Kampanye</label><input name="judul" placeholder="Promo Scaling Akhir Bulan" required></div>' +
                '<div class="grid-2"><div class="field"><label>Segmen Sasaran</label><select name="segmen"><option value="semua">Semua Kontak Aktif</option><option value="Pasien">Pasien</option><option value="Dokter">Dokter</option></select></div><div class="field"><label>Ukuran Batch (anti-banned)</label><input type="number" name="ukuran_batch" value="20" min="5" max="50"></div></div>' +
                '<div class="field"><label>Isi Pesan (gunakan {nama} dan {nama_klinik})</label><textarea name="pesan" rows="4" required>Halo {nama}, yuk jaga kesehatan gigi bersama {nama_klinik}!</textarea></div>' +
                '<p class="caption">Kontak dengan status Opt-Out otomatis dilewati dan pesan dikirim lewat antrean non-blocking.</p>' +
                '<button type="submit" class="btn btn-primary btn-full">Masukkan ke Antrean Blast</button>' +
              '</form>',
              function (bodyEl) {
                bodyEl.querySelector('#frmBlast').onsubmit = function (e) {
                  e.preventDefault();
                  T('wa.blast', Object.fromEntries(new FormData(e.target).entries()), { sesudah: [['wa.overview', {}]] }).then(function (r) {
                    D.Modal.close(); D.toast('Blast dimasukkan ke antrean (' + r.total + ' penerima).', 'ok'); D.Router.muatUlang();
                  }).catch(function (err) { D.toast(err.message, 'err'); });
                };
              });
          };
        });
      });
    }
  });

  // ============================================================
  // F10–F13 + RAHASIA + MIGRASI DATABASE: HALAMAN PENGATURAN OWNER
  // ============================================================
  D.Router.daftar('pengaturan', {
    judul: 'Pengaturan & Administrasi',
    sub: 'Master tarif, profil & branding klinik, dokter, pengguna, keamanan & migrasi database',
    muat: function () { return [['master.all', {}], ['klinik.profil', {}], ['dokter.list', {}], ['user.list', {}], ['rahasia.list', {}]]; },
    render: function (ctx) {
      var tab = ctx.state.tab || 'master';
      return Promise.all([Q('master.all', {}), Q('klinik.profil', {}), Q('dokter.list', {}), Q('user.list', {}), Q('rahasia.list', {})]).then(function (res) {
        if (ctx.basi()) return;
        var master = res[0] || {}, profil = res[1] || {}, dokter = res[2] || [], users = res[3] || [], rahasia = res[4] || {};

        var nav = '<div class="seg-toggle" style="flex-wrap:wrap">' +
          [['master', 'Master Data'], ['branding', 'Profil Klinik'], ['dokter', 'Dokter'], ['user', 'Pengguna'], ['keamanan', 'Keamanan & WA'], ['migrasi', 'Migrasi DB']].map(function (t) {
            return '<button data-ptab="' + t[0] + '" class="' + (tab === t[0] ? 'active' : '') + '">' + t[1] + '</button>';
          }).join('') + '</div>';

        var html = '';
        if (tab === 'master') {
          html = '<div class="card"><div class="card-head"><h3>Master Jenis Perawatan & Tarif (F11)</h3><button id="btnAddTnd" class="btn btn-primary btn-sm">+ Tambah Tindakan</button></div>' +
            '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kode</th><th>Nama Tindakan</th><th>Kategori</th><th>Tarif</th><th>Durasi</th><th>Aksi</th></tr></thead><tbody>' +
            (master.tindakan || []).map(function (t) {
              return '<tr><td><code>' + esc(t.kode) + '</code></td><td><strong>' + esc(t.nama) + '</strong></td><td><span class="badge b-lav">' + esc(t.kategori) + '</span></td><td class="num"><strong>' + rp(t.tarif) + '</strong></td><td class="num">' + t.durasi + ' mnt</td>' +
                '<td><button class="btn btn-danger btn-sm" data-del-tnd="' + esc(t.id) + '">Hapus/Nonaktif</button></td></tr>';
            }).join('') + '</tbody></table></div></div>';
        } else if (tab === 'branding') {
          html = '<div class="card"><div class="card-head"><h3>Profil & Branding Klinik (F12)</h3></div>' +
            '<form id="frmBrand" class="stack-md">' +
              '<div class="grid-2"><div class="field"><label>Nama Klinik</label><input name="NAMA_KLINIK" value="' + esc(profil.NAMA_KLINIK || '') + '" required></div><div class="field"><label>Tagline</label><input name="TAGLINE" value="' + esc(profil.TAGLINE || '') + '"></div></div>' +
              '<div class="grid-2"><div class="field"><label>Telepon</label><input name="TELEPON" value="' + esc(profil.TELEPON || '') + '"></div><div class="field"><label>Email</label><input name="EMAIL" value="' + esc(profil.EMAIL || '') + '"></div></div>' +
              '<div class="grid-2"><div class="field"><label>Jam Operasional</label><input name="JAM_OPERASIONAL" value="' + esc(profil.JAM_OPERASIONAL || '') + '"></div><div class="field"><label>Mode Pengingat WA</label><select name="MODE_WA"><option value="semi"' + (profil.MODE_WA === 'semi' ? ' selected' : '') + '>Semi-Otomatis (wa.me)</option><option value="otomatis"' + (profil.MODE_WA === 'otomatis' ? ' selected' : '') + '>Otomatis Penuh (Fonnte)</option></select></div></div>' +
              '<div class="field"><label>Alamat Lengkap</label><textarea name="ALAMAT" rows="2">' + esc(profil.ALAMAT || '') + '</textarea></div>' +
              '<div class="field"><label>Unggah Logo Klinik (PNG/JPG, otomatis dikompres)</label><input type="file" id="inLogo" accept="image/*"></div>' +
              '<button type="submit" class="btn btn-primary">Simpan Profil & Branding</button>' +
            '</form></div>';
        } else if (tab === 'dokter') {
          html = '<div class="card"><div class="card-head"><h3>Manajemen Dokter Gigi (F13)</h3><button id="btnAddDok" class="btn btn-primary btn-sm">+ Tambah Dokter</button></div>' +
            '<div class="grid-3">' + dokter.map(function (d) {
              return '<div class="card stack-sm" style="background:var(--surface-2)"><div class="row-between"><div class="row-gap"><div class="avatar-sm" style="background:' + esc(d.warna || '#C9A7F2') + '">' + (d.foto_url ? '<img src="' + esc(d.foto_url) + '" style="width:100%;height:100%;object-fit:cover;border-radius:50%">' : esc(D.inisial(d.nama))) + '</div><div><strong>' + esc((d.gelar || '') + ' ' + d.nama) + '</strong><div class="caption">' + esc(d.spesialisasi) + '</div></div></div>' +
                '<button class="btn btn-danger btn-sm" data-del-dok="' + esc(d.id) + '">Hapus</button></div>' +
                '<div class="caption">SIP: ' + esc(d.no_sip || '-') + '<br>Jadwal: ' + esc(d.jadwal_praktik || '-') + '</div></div>';
            }).join('') + '</div></div>';
        } else if (tab === 'user') {
          var myId = D.Sesi.boot && D.Sesi.boot.me ? D.Sesi.boot.me.id : '';
          html = '<div class="card"><div class="card-head"><h3>Manajemen Pengguna & RBAC</h3><button id="btnAddUser" class="btn btn-primary btn-sm">+ Tambah Staf</button></div>' +
            '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Username</th><th>Peran</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
            users.map(function (u) {
              return '<tr><td><strong>' + esc(u.nama) + '</strong></td><td><code>' + esc(u.username) + '</code></td><td><span class="badge b-lav">' + esc(u.peran) + '</span></td><td><span class="badge ' + (u.aktif ? 'b-ok' : 'b-bad') + '">' + (u.aktif ? 'Aktif' : 'Nonaktif') + '</span></td>' +
                '<td>' + (u.id !== myId ? '<button class="btn btn-danger btn-sm" data-del-user="' + esc(u.id) + '" data-un="' + esc(u.nama) + '">Hapus</button>' : '<span class="caption">Akun Anda</span>') + '</td></tr>';
            }).join('') + '</tbody></table></div></div>';
        } else if (tab === 'keamanan') {
          html = '<div class="card stack-md"><div class="card-head"><h3>Keamanan & Script Properties (Zero Literal Secrets)</h3></div>' +
            '<p class="caption">Token API dan kunci rahasia disimpan terpisah di <strong>Google Script Properties</strong>, tidak pernah tertulis di kode maupun Google Sheets. Kosongkan kolom jika tidak ingin mengubah; isi <code>__HAPUS__</code> untuk menghapus.</p>' +
            '<form id="frmSecret" class="stack-md">' +
              Object.keys(rahasia).map(function (k) {
                var r = rahasia[k];
                return '<div class="field"><label>' + esc(r.label) + ' ' + (r.ada ? '<span class="badge b-ok">Terpasang: ' + esc(r.nilai) + '</span>' : '<span class="badge b-warn">Belum diatur</span>') + '</label><input name="' + esc(k) + '" placeholder="Isi nilai baru untuk memperbarui..."></div>';
              }).join('') +
              '<button type="submit" class="btn btn-primary">Simpan ke Script Properties</button>' +
            '</form></div>';
        } else {
          html = '<div class="card stack-md"><div class="card-head"><h3>Migrasi & Sinkronisasi Delta Database (gas-migrasi-database)</h3></div>' +
            '<p class="caption">Impor data dari Spreadsheet versi lama tanpa menyentuh atau mengubah spreadsheet sumber. Cocokkan otomatis berbasis nama header dengan upsert idempoten.</p>' +
            '<div class="field"><label>ID atau URL Spreadsheet Sumber (Lama)</label><input id="migSrc" placeholder="https://docs.google.com/spreadsheets/d/1ABC.../edit atau ID saja"></div>' +
            '<div class="row-gap"><button id="btnMigDry" class="btn btn-soft">1. Pindai (Dry-Run Aman)</button><button id="btnMigRun" class="btn btn-primary">2. Jalankan Delta-Sync</button></div>' +
            '<div id="migOut"></div></div>';
        }

        ctx.el.innerHTML = nav + html;

        ctx.nanti(function () {
          document.querySelectorAll('[data-ptab]').forEach(function (b) {
            b.onclick = function () { ctx.state.tab = b.getAttribute('data-ptab'); D.Router.tampilkan({ diam: true }); };
          });
          document.querySelectorAll('[data-del-tnd]').forEach(function (b) {
            b.onclick = function () {
              if (!confirm('Hapus atau nonaktifkan tindakan ini?')) return;
              T('master.tindakanDelete', { id: b.getAttribute('data-del-tnd') }, { sesudah: [['master.all', {}]] }).then(function (r) {
                D.toast(r.message || 'Tindakan dihapus.', 'ok'); D.Router.muatUlang();
              });
            };
          });
          var btnTnd = document.getElementById('btnAddTnd');
          if (btnTnd) btnTnd.onclick = function () {
            D.Modal.open('Tambah Tindakan & Tarif',
              '<form id="frmTnd" class="stack-md"><div class="grid-2"><div class="field"><label>Kode</label><input name="kode" required></div><div class="field"><label>Kategori</label><select name="kategori"><option>Umum</option><option>Ortho</option><option>Bedah</option><option>Estetik</option></select></div></div><div class="field"><label>Nama Tindakan</label><input name="nama" required></div><div class="grid-2"><div class="field"><label>Tarif (Rp)</label><input type="number" name="tarif" required></div><div class="field"><label>Durasi (menit)</label><input type="number" name="durasi" value="30"></div></div><button type="submit" class="btn btn-primary btn-full">Simpan</button></form>',
              function (b) {
                b.querySelector('#frmTnd').onsubmit = function (e) {
                  e.preventDefault();
                  T('master.tindakanSave', Object.fromEntries(new FormData(e.target).entries()), { sesudah: [['master.all', {}]] }).then(function () {
                    D.Modal.close(); D.toast('Tindakan ditambahkan!', 'ok'); D.Router.muatUlang();
                  }).catch(function (err) { D.toast(err.message, 'err'); });
                };
              });
          };
          var frmBrand = document.getElementById('frmBrand');
          if (frmBrand) {
            var logoB64 = '';
            document.getElementById('inLogo').onchange = function (ev) {
              if (ev.target.files[0]) D.bacaGambarKompres(ev.target.files[0], 400).then(function (b64) { logoB64 = b64; });
            };
            frmBrand.onsubmit = function (e) {
              e.preventDefault();
              var fd = Object.fromEntries(new FormData(e.target).entries());
              if (logoB64) fd.logo_base64 = logoB64;
              T('klinik.save', fd, { sesudah: [['auth.boot', {}], ['klinik.profil', {}]] }).then(function () {
                D.toast('Profil & branding klinik diperbarui!', 'ok');
                D.API.panggil('auth.boot', {}).then(function (b) { D.Sesi.terapkanBoot(b); });
              }).catch(function (err) { D.toast(err.message, 'err'); });
            };
          }
          document.querySelectorAll('[data-del-dok]').forEach(function (b) {
            b.onclick = function () {
              if (!confirm('Hapus dokter ini? (Jika sudah punya riwayat klinis, dokter akan dinonaktifkan agar riwayat tetap aman.)')) return;
              T('dokter.delete', { id: b.getAttribute('data-del-dok') }, { sesudah: [['dokter.list', {}], ['auth.boot', {}]] }).then(function (r) {
                D.toast(r.message || 'Dokter berhasil dihapus.', 'ok'); D.Router.muatUlang();
              }).catch(function (err) { D.toast(err.message, 'err'); });
            };
          });
          document.querySelectorAll('[data-del-user]').forEach(function (b) {
            b.onclick = function () {
              if (!confirm('Hapus akun pengguna "' + b.getAttribute('data-un') + '"?')) return;
              T('user.delete', { id: b.getAttribute('data-del-user') }, { sesudah: [['user.list', {}]] }).then(function () {
                D.toast('Pengguna berhasil dihapus.', 'ok'); D.Router.muatUlang();
              }).catch(function (err) { D.toast(err.message, 'err'); });
            };
          });
          var btnDok = document.getElementById('btnAddDok');
          if (btnDok) btnDok.onclick = function () {
            var fotoB64 = '';
            var hariList = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
            D.Modal.open('Tambah Dokter Gigi',
              '<form id="frmDok" class="stack-md"><div class="grid-2"><div class="field"><label>Nama Lengkap</label><input name="nama" required></div><div class="field"><label>Gelar</label><input name="gelar" value="drg."></div></div><div class="grid-2"><div class="field"><label>Spesialisasi</label><input name="spesialisasi" value="Dokter Gigi Umum"></div><div class="field"><label>No. SIP</label><input name="no_sip"></div></div>' +
              '<div class="field"><label>Hari Praktik</label><div class="row-wrap">' + hariList.map(function (h) { return '<label class="chip-btn"><input type="checkbox" class="dok-hari" value="' + h + '" style="width:auto;margin-right:5px">' + h + '</label>'; }).join('') + '</div></div>' +
              '<div class="grid-2"><div class="field"><label>Jam Mulai</label><input type="time" id="dokJamMulai" value="09:00" required></div><div class="field"><label>Jam Selesai</label><input type="time" id="dokJamSelesai" value="17:00" required></div></div>' +
              '<div class="field"><label>Foto Dokter (opsional)</label><input type="file" id="inFotoDok" accept="image/*"></div><button type="submit" class="btn btn-primary btn-full">Simpan Dokter</button></form>',
              function (b) {
                b.querySelector('#inFotoDok').onchange = function (ev) { if (ev.target.files[0]) D.bacaGambarKompres(ev.target.files[0], 400).then(function (x) { fotoB64 = x; }); };
                b.querySelector('#frmDok').onsubmit = function (e) {
                  e.preventDefault();
                  var fd = Object.fromEntries(new FormData(e.target).entries());
                  var hariDipilih = [];
                  b.querySelectorAll('.dok-hari:checked').forEach(function (c) { hariDipilih.push(c.value); });
                  if (!hariDipilih.length) { D.toast('Pilih minimal satu hari praktik.', 'err'); return; }
                  var jm = b.querySelector('#dokJamMulai').value || '09:00';
                  var js = b.querySelector('#dokJamSelesai').value || '17:00';
                  fd.jadwal_praktik = hariDipilih.join(', ') + ' (' + jm + '-' + js + ')';
                  if (fotoB64) fd.foto_base64 = fotoB64;
                  T('dokter.save', fd, { sesudah: [['dokter.list', {}], ['auth.boot', {}]] }).then(function () {
                    D.Modal.close(); D.toast('Dokter berhasil ditambahkan!', 'ok'); D.Router.muatUlang();
                  }).catch(function (err) { D.toast(err.message, 'err'); });
                };
              });
          };
          var btnUser = document.getElementById('btnAddUser');
          if (btnUser) btnUser.onclick = function () {
            D.Modal.open('Tambah Akun Staf',
              '<form id="frmUsr" class="stack-md"><div class="field"><label>Nama Lengkap</label><input name="nama" required></div><div class="grid-2"><div class="field"><label>Username</label><input name="username" required></div><div class="field"><label>Peran</label><select name="peran"><option>Admin</option><option>Dokter</option><option>Perawat</option><option>Owner</option></select></div></div><div class="field"><label>Kata Sandi (min. 6 karakter)</label><input type="password" name="password" minlength="6" required></div><button type="submit" class="btn btn-primary btn-full">Buat Akun</button></form>',
              function (b) {
                b.querySelector('#frmUsr').onsubmit = function (e) {
                  e.preventDefault();
                  T('user.save', Object.fromEntries(new FormData(e.target).entries()), { sesudah: [['user.list', {}]] }).then(function () {
                    D.Modal.close(); D.toast('Akun staf dibuat!', 'ok'); D.Router.muatUlang();
                  }).catch(function (err) { D.toast(err.message, 'err'); });
                };
              });
          };
          var frmSec = document.getElementById('frmSecret');
          if (frmSec) frmSec.onsubmit = function (e) {
            e.preventDefault();
            T('rahasia.save', Object.fromEntries(new FormData(e.target).entries()), { sesudah: [['rahasia.list', {}]] }).then(function () {
              D.toast('Script Properties tersimpan aman!', 'ok'); D.Router.muatUlang();
            }).catch(function (err) { D.toast(err.message, 'err'); });
          };
          var runMig = function (dry) {
            var src = document.getElementById('migSrc').value.trim();
            if (!src) { D.toast('Masukkan ID/URL Spreadsheet sumber terlebih dahulu.', 'err'); return; }
            if (!dry && !confirm('Jalankan sinkronisasi data nyata dari spreadsheet sumber?')) return;
            T('migrasi.run', { source_id: src, dry_run: dry }).then(function (r) {
              document.getElementById('migOut').innerHTML = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Sheet</th><th>Status</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th></tr></thead><tbody>' +
                (r.laporan || []).map(function (x) { return '<tr><td><code>' + esc(x.sheet) + '</code></td><td>' + esc(x.status) + '</td><td class="num">' + x.inserted + '</td><td class="num">' + x.updated + '</td><td class="num">' + x.skipped + '</td></tr>'; }).join('') +
                '</tbody></table></div>';
              D.toast(dry ? 'Pindai (Dry-Run) selesai.' : 'Delta-Sync berhasil!', 'ok');
            }).catch(function (e) { D.toast(e.message, 'err'); });
          };
          var bDry = document.getElementById('btnMigDry'), bRun = document.getElementById('btnMigRun');
          if (bDry) bDry.onclick = function () { runMig(true); };
          if (bRun) bRun.onclick = function () { runMig(false); };
        });
      });
    }
  });
})();
