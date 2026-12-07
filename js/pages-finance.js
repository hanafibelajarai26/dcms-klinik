/**
 * pages-finance.js — Kasir & Tagihan (F5 + gas-tagihan-pembayaran), Cicilan Ortho (F6), Inventaris (F8), Keuangan & Laporan (F9)
 */
(function () {
  'use strict';
  var D = window.DCMS, Q = D.Q, T = D.T, esc = D.esc, rp = D.rp;

  function bCls(st) {
    if (st === 'Lunas' || st === 'Gratis' || st === 'Terverifikasi') return 'b-ok';
    if (st === 'Menunggu Verifikasi' || st === 'Menunggu') return 'b-warn';
    if (st === 'Terlambat' || st === 'Menunggak' || st === 'Dibatalkan' || st === 'Ditolak') return 'b-bad';
    return 'b-info';
  }

  // ============================================================
  // F5. KASIR & TAGIHAN (gas-tagihan-pembayaran)
  // ============================================================
  D.Router.daftar('kasir', {
    judul: 'Kasir & Tagihan',
    sub: 'Tagihan kunjungan, bayar multi-tagihan 1 bukti, verifikasi 1-klik & kwitansi QR HMAC',
    muat: function () { return [['billing.list', {}], ['billing.pending', {}], ['pasien.list', {}], ['master.all', {}]]; },
    render: function (ctx) {
      var tab = ctx.state.tab || 'tagihan';
      ctx.setAksi('<button id="btnNewBill" class="btn btn-primary btn-sm">' + ico('plus') + ' Buat Tagihan</button>');

      return Promise.all([Q('billing.list', {}), Q('billing.pending', {}), Q('pasien.list', {}), Q('master.all', {})]).then(function (res) {
        if (ctx.basi()) return;
        var list = res[0] || [], pending = res[1] || [], pasien = res[2] || [], master = res[3] || {};
        var tindakans = (master.tindakan || []).filter(function (t) { return String(t.aktif) !== 'FALSE'; });

        var tabs = '<div class="row-between"><div class="seg-toggle">' +
          '<button data-tab="tagihan" class="' + (tab === 'tagihan' ? 'active' : '') + '">Daftar Tagihan (' + list.length + ')</button>' +
          '<button data-tab="antrean" class="' + (tab === 'antrean' ? 'active' : '') + '">Antrean Verifikasi (' + pending.length + ')</button>' +
          '</div>' +
          (tab === 'tagihan' ? '<button id="btnBayarMulti" class="btn btn-success btn-sm">Bayar Terpilih (1 Bukti)</button>' : '') + '</div>';

        var html = '';
        if (tab === 'tagihan') {
          html = '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>Pasien</th><th>Nama Tagihan</th><th>Jatuh Tempo</th><th>Nominal</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
            list.map(function (t) {
              var bisaBayar = t.status === 'Belum Bayar' || t.status === 'Terlambat';
              return '<tr><td>' + (bisaBayar ? '<input type="checkbox" class="chk-bill" value="' + esc(t.id) + '" data-nom="' + t.jumlah + '" style="width:auto">' : '') + '</td>' +
                '<td><strong>' + esc(t.pasien_nama) + '</strong><div class="caption">' + esc(t.pasien_rm) + '</div></td>' +
                '<td>' + esc(t.nama_tagihan) + (t.potongan > 0 ? '<div class="caption">Diskon ' + rp(t.potongan) + '</div>' : '') + '</td>' +
                '<td class="num">' + esc(t.jatuh_tempo) + '</td><td class="num"><strong>' + rp(t.jumlah) + '</strong></td>' +
                '<td><span class="badge ' + bCls(t.status) + '">' + esc(t.status) + '</span></td>' +
                '<td class="row-gap">' +
                  (t.status === 'Lunas' ? '<button class="btn btn-soft btn-sm" data-kw="' + esc(t.id) + '">' + ico('printer') + ' Kwitansi</button>' : '') +
                  (bisaBayar ? '<button class="btn btn-primary btn-sm" data-pay1="' + esc(t.id) + '" data-nom="' + t.jumlah + '">Bayar</button><button class="btn btn-danger btn-sm" data-cancel="' + esc(t.id) + '">Batal</button>' : '') +
                '</td></tr>';
            }).join('') + '</tbody></table></div></div>';
        } else {
          html = pending.length ? '<div class="stack-md">' + pending.map(function (g) {
            return '<div class="card"><div class="row-between"><div><h3>' + esc(g.pasien_nama) + ' <span class="caption">(' + esc(g.pasien_rm) + ')</span></h3><div class="caption">' + esc(g.metode) + ' · Ref: ' + esc(g.no_referensi || '-') + ' · ' + esc(g.tgl_bayar) + '</div></div>' +
              '<div class="row-gap"><strong style="font-size:18px" class="num">' + rp(g.total) + '</strong>' +
              (g.bukti_url ? '<button class="btn btn-soft btn-sm" data-bukti="' + esc(g.bukti_url) + '">Lihat Bukti</button>' : '') +
              '<button class="btn btn-success btn-sm" data-verif="' + esc(g.grup_bayar) + '" data-ok="1">✓ Setujui 1-Klik</button>' +
              '<button class="btn btn-danger btn-sm" data-verif="' + esc(g.grup_bayar) + '" data-ok="0">Tolak</button></div></div>' +
              '<div class="caption" style="margin-top:8px">Tagihan dicakup: ' + g.items.map(function (i) { return esc(i.nama_tagihan) + ' (' + rp(i.jumlah) + ')'; }).join(' · ') + '</div></div>';
          }).join('') + '</div>' : '<div class="card"><p class="muted">Tidak ada bukti transfer yang menunggu verifikasi.</p></div>';
        }

        ctx.el.innerHTML = tabs + html;

        ctx.nanti(function () {
          document.querySelectorAll('[data-tab]').forEach(function (b) {
            b.onclick = function () { ctx.state.tab = b.getAttribute('data-tab'); D.Router.tampilkan({ diam: true }); };
          });
          document.querySelectorAll('[data-bukti]').forEach(function (b) {
            b.onclick = function () { D.lihatBukti(b.getAttribute('data-bukti')); };
          });
          document.querySelectorAll('[data-kw]').forEach(function (b) {
            b.onclick = function () {
              Q('billing.receipt', { tagihan_id: b.getAttribute('data-kw') }, { paksa: true }).then(D.cetakKwitansiPDF).catch(function (e) { D.toast(e.message, 'err'); });
            };
          });
          document.querySelectorAll('[data-cancel]').forEach(function (b) {
            b.onclick = function () {
              if (!confirm('Batalkan tagihan ini?')) return;
              T('billing.cancel', { id: b.getAttribute('data-cancel') }, { sesudah: [['billing.list', {}]] }).then(function () {
                D.toast('Tagihan dibatalkan.', 'ok'); D.Router.muatUlang();
              }).catch(function (e) { D.toast(e.message, 'err'); });
            };
          });
          document.querySelectorAll('[data-verif]').forEach(function (b) {
            b.onclick = function () {
              var ok = b.getAttribute('data-ok') === '1';
              T('billing.verifyPayment', { grup_bayar: b.getAttribute('data-verif'), setuju: ok }, {
                sesudah: [['billing.list', {}], ['billing.pending', {}], ['dash.data', {}]]
              }).then(function (r) {
                D.toast(ok ? ('Pembayaran disetujui! Kwitansi: ' + r.no_kwitansi) : 'Pembayaran ditolak.', ok ? 'ok' : 'err');
                D.Router.muatUlang();
              }).catch(function (e) { D.toast(e.message, 'err'); });
            };
          });

          var bukaModalBayar = function (ids, total) {
            var buktiB64 = '';
            D.Modal.open('Pembayaran (' + ids.length + ' Tagihan)',
              '<form id="frmPay" class="stack-md">' +
                '<div class="card" style="padding:12px;background:var(--surface-2)"><strong>Total Tagihan: ' + rp(total) + '</strong></div>' +
                '<div class="grid-2"><div class="field"><label>Nominal Dibayar</label><input type="number" name="jumlah" value="' + total + '" required></div><div class="field"><label>Metode</label><select name="metode"><option>Tunai</option><option>QRIS</option><option>Transfer</option></select></div></div>' +
                '<div class="field"><label>No. Referensi (opsional)</label><input name="no_referensi" placeholder="No. ref bank / QRIS"></div>' +
                '<div class="field"><label>Unggah Bukti Transfer (opsional, dikompres otomatis)</label><input type="file" id="inBukti" accept="image/*"></div>' +
                '<label class="row-gap"><input type="checkbox" name="verifikasi_langsung" checked style="width:auto"> Verifikasi langsung & terbitkan Kwitansi (jika tidak dicentang, masuk Antrean Verifikasi)</label>' +
                '<button type="submit" class="btn btn-primary btn-full">Proses Pembayaran</button>' +
              '</form>',
              function (body) {
                body.querySelector('#inBukti').onchange = function (ev) {
                  if (ev.target.files[0]) D.bacaGambarKompres(ev.target.files[0], 900).then(function (b64) { buktiB64 = b64; });
                };
                body.querySelector('#frmPay').onsubmit = function (e) {
                  e.preventDefault();
                  var fd = Object.fromEntries(new FormData(e.target).entries());
                  fd.tagihan_ids = ids;
                  fd.bukti_base64 = buktiB64;
                  fd.verifikasi_langsung = !!e.target.querySelector('[name="verifikasi_langsung"]').checked;
                  T('billing.submitProof', fd, { sesudah: [['billing.list', {}], ['billing.pending', {}], ['dash.data', {}]] }).then(function (r) {
                    D.Modal.close();
                    D.toast(r.no_kwitansi ? ('Lunas! Kwitansi ' + r.no_kwitansi) : 'Bukti masuk antrean verifikasi.', 'ok');
                    D.Router.muatUlang();
                  }).catch(function (err) { D.toast(err.message, 'err'); });
                };
              });
          };

          document.querySelectorAll('[data-pay1]').forEach(function (b) {
            b.onclick = function () { bukaModalBayar([b.getAttribute('data-pay1')], Number(b.getAttribute('data-nom'))); };
          });
          var btnMulti = document.getElementById('btnBayarMulti');
          if (btnMulti) btnMulti.onclick = function () {
            var ids = [], tot = 0;
            document.querySelectorAll('.chk-bill:checked').forEach(function (c) { ids.push(c.value); tot += Number(c.getAttribute('data-nom')); });
            if (!ids.length) { D.toast('Centang minimal satu tagihan belum bayar.', 'err'); return; }
            bukaModalBayar(ids, tot);
          };

          var btnNew = document.getElementById('btnNewBill');
          if (btnNew) btnNew.onclick = function () {
            D.Modal.open('Buat Tagihan Kasir Baru',
              '<form id="frmBill" class="stack-md">' +
                '<div class="field"><label>Pasien</label><select name="pasien_id" required>' + pasien.map(function (p) { return '<option value="' + p.id + '">' + esc(p.nama) + '</option>'; }).join('') + '</select></div>' +
                '<div class="field"><label>Pilih Tindakan (Master Tarif)</label><div class="row-wrap">' +
                  tindakans.map(function (t) { return '<label class="chip-btn"><input type="checkbox" class="bl-tnd" data-nama="' + esc(t.nama) + '" data-tarif="' + t.tarif + '" style="width:auto;margin-right:5px">' + esc(t.nama) + ' (' + rp(t.tarif) + ')</label>'; }).join('') +
                '</div></div>' +
                '<div class="grid-2"><div class="field"><label>Nama Tagihan</label><input name="nama_tagihan" value="Perawatan Klinik" required></div><div class="field"><label>Diskon (Rp)</label><input type="number" name="potongan" value="0"></div></div>' +
                '<div class="grid-2"><div class="field"><label>Metode (jika langsung bayar)</label><select name="metode"><option>Tunai</option><option>QRIS</option><option>Transfer</option></select></div><div class="field"><label>Jatuh Tempo</label><input type="date" name="jatuh_tempo" value="' + D.todayISO() + '"></div></div>' +
                '<label class="row-gap"><input type="checkbox" name="langsung_bayar" checked style="width:auto"> Langsung Bayar & Terbitkan Kwitansi</label>' +
                '<button type="submit" class="btn btn-primary btn-full">Simpan Tagihan</button>' +
              '</form>',
              function (body) {
                body.querySelector('#frmBill').onsubmit = function (e) {
                  e.preventDefault();
                  var fd = Object.fromEntries(new FormData(e.target).entries());
                  var rinc = [];
                  body.querySelectorAll('.bl-tnd:checked').forEach(function (c) { rinc.push({ nama: c.getAttribute('data-nama'), qty: 1, tarif: Number(c.getAttribute('data-tarif')) }); });
                  if (!rinc.length) { D.toast('Pilih minimal satu tindakan.', 'err'); return; }
                  fd.rincian = rinc;
                  fd.langsung_bayar = !!e.target.querySelector('[name="langsung_bayar"]').checked;
                  T('billing.create', fd, { sesudah: [['billing.list', {}], ['dash.data', {}]] }).then(function () {
                    D.Modal.close(); D.toast('Tagihan berhasil dibuat!', 'ok'); D.Router.muatUlang();
                  }).catch(function (err) { D.toast(err.message, 'err'); });
                };
              });
          };
        });
      });
    }
  });

  // ============================================================
  // F6. CICILAN PERAWATAN ORTHO / BEHEL
  // ============================================================
  D.Router.daftar('cicilan', {
    judul: 'Cicilan Perawatan Ortho',
    sub: 'Paket behel/aligner, jadwal cicilan multi-bulan otomatis & pantau tunggakan',
    muat: function () { return [['ortho.list', {}], ['cicilan.list', {}], ['pasien.list', {}], ['master.all', {}]]; },
    render: function (ctx) {
      ctx.setAksi('<button id="btnNewPaket" class="btn btn-primary btn-sm">' + ico('plus') + ' Buat Paket Cicilan</button>');
      return Promise.all([Q('ortho.list', {}), Q('cicilan.list', {}), Q('pasien.list', {}), Q('master.all', {})]).then(function (res) {
        if (ctx.basi()) return;
        var paketList = res[0] || [], cilList = res[1] || [], pasien = res[2] || [], master = res[3] || {};
        var tplPaket = master.paket_ortho || [];

        ctx.el.innerHTML =
          '<div class="grid-2">' +
            paketList.map(function (r) {
              return '<div class="card stack-sm"><div class="row-between"><div><h3>' + esc(r.pasien_nama) + '</h3><span class="caption">' + esc(r.jenis) + ' · ' + esc(r.dokter_nama) + '</span></div><span class="badge ' + bCls(r.status === 'Berjalan' ? 'info' : r.status) + '">' + esc(r.status) + '</span></div>' +
                '<div class="row-between"><span>Total: <strong>' + rp(r.total_biaya) + '</strong> (DP ' + rp(r.dp) + ')</span><span>Sisa: <strong style="color:var(--danger-ink)">' + rp(r.sisa_tagihan) + '</strong></span></div>' +
                '<div class="caption">Progres cicilan: ' + r.cicilan_lunas + '/' + r.cicilan_total + ' bulan · Kontrol ke-' + (r.kontrol_ke || 0) + '</div>' +
                '<div class="row-gap">' +
                  '<button class="btn btn-soft btn-sm" data-prog="' + esc(r.id) + '">+ Catat Kontrol</button>' +
                  (r.status === 'Berjalan' ? '<button class="btn btn-danger btn-sm" data-batal-pkt="' + esc(r.id) + '">Batalkan Paket</button>' : '') +
                '</div></div>';
            }).join('') +
          '</div>' +
          '<div class="card"><div class="card-head"><h3>Jadwal Cicilan & Penunggak</h3><span class="caption">' + cilList.length + ' termin</span></div>' +
            '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pasien</th><th>Paket</th><th>Ke-</th><th>Jatuh Tempo</th><th>Nominal</th><th>Status</th></tr></thead><tbody>' +
            cilList.map(function (c) {
              return '<tr><td><strong>' + esc(c.pasien_nama) + '</strong></td><td>' + esc(c.paket_jenis) + '</td><td class="num">#' + c.cicilan_ke + '</td><td class="num">' + esc(c.jatuh_tempo) + '</td><td class="num">' + rp(c.nominal) + '</td><td><span class="badge ' + bCls(c.status) + '">' + esc(c.status) + (c.hari_telat > 0 ? (' (' + c.hari_telat + ' hr)') : '') + '</span></td></tr>';
            }).join('') + '</tbody></table></div></div>';

        ctx.nanti(function () {
          document.querySelectorAll('[data-prog]').forEach(function (b) {
            b.onclick = function () {
              var cat = prompt('Catatan kontrol ortho (misal: ganti karet / kawat):');
              if (!cat) return;
              T('ortho.progres', { id: b.getAttribute('data-prog'), catatan: cat }, { sesudah: [['ortho.list', {}]] }).then(function () {
                D.toast('Progres kontrol dicatat!', 'ok'); D.Router.muatUlang();
              }).catch(function (e) { D.toast(e.message, 'err'); });
            };
          });
          document.querySelectorAll('[data-batal-pkt]').forEach(function (b) {
            b.onclick = function () {
              if (!confirm('Batalkan sisa cicilan yang belum lunas? Riwayat pembayaran lunas tetap aman.')) return;
              T('cicilan.batalPaket', { id: b.getAttribute('data-batal-pkt') }, { sesudah: [['ortho.list', {}], ['cicilan.list', {}]] }).then(function () {
                D.toast('Paket dibatalkan dengan aman.', 'ok'); D.Router.muatUlang();
              }).catch(function (e) { D.toast(e.message, 'err'); });
            };
          });
          var btn = document.getElementById('btnNewPaket');
          if (btn) btn.onclick = function () {
            D.Modal.open('Buat Paket Cicilan Ortho (Terbit Multi-Bulan)',
              '<form id="frmPkt" class="stack-md">' +
                '<div class="field"><label>Pasien</label><select name="pasien_id" required>' + pasien.map(function (p) { return '<option value="' + p.id + '">' + esc(p.nama) + '</option>'; }).join('') + '</select></div>' +
                '<div class="field"><label>Template Paket</label><select id="selTplPkt">' + tplPaket.map(function (p, i) { return '<option value="' + i + '">' + esc(p.nama) + ' — ' + rp(p.harga_total) + '</option>'; }).join('') + '</select></div>' +
                '<div class="field"><label>Nama Paket</label><input name="jenis" value="' + esc(tplPaket[0] ? tplPaket[0].nama : 'Behel Metal') + '" required></div>' +
                '<div class="grid-3"><div class="field"><label>Total Biaya</label><input type="number" name="total_biaya" value="' + (tplPaket[0] ? tplPaket[0].harga_total : 6000000) + '" required></div><div class="field"><label>DP</label><input type="number" name="dp" value="' + (tplPaket[0] ? tplPaket[0].dp_standar : 1500000) + '"></div><div class="field"><label>Tenor (bln)</label><input type="number" name="tenor" value="' + (tplPaket[0] ? tplPaket[0].tenor_standar : 12) + '" min="1" max="24"></div></div>' +
                '<button type="submit" class="btn btn-primary btn-full">Terbitkan Paket & Jadwal Cicilan</button>' +
              '</form>',
              function (body) {
                body.querySelector('#selTplPkt').onchange = function (ev) {
                  var p = tplPaket[ev.target.value]; if (!p) return;
                  body.querySelector('[name="jenis"]').value = p.nama;
                  body.querySelector('[name="total_biaya"]').value = p.harga_total;
                  body.querySelector('[name="dp"]').value = p.dp_standar;
                  body.querySelector('[name="tenor"]').value = p.tenor_standar;
                };
                body.querySelector('#frmPkt').onsubmit = function (e) {
                  e.preventDefault();
                  var fd = Object.fromEntries(new FormData(e.target).entries());
                  T('cicilan.createPaket', fd, { sesudah: [['ortho.list', {}], ['cicilan.list', {}], ['billing.list', {}]] }).then(function () {
                    D.Modal.close(); D.toast('Paket & jadwal cicilan berhasil diterbitkan!', 'ok'); D.Router.muatUlang();
                  }).catch(function (err) { D.toast(err.message, 'err'); });
                };
              });
          };
        });
      });
    }
  });

  // ============================================================
  // F8. INVENTARIS & MUTASI STOK
  // ============================================================
  D.Router.daftar('inventaris', {
    judul: 'Inventaris Alat & Bahan',
    sub: 'Pantau stok minimum, kedaluwarsa & mutasi pemakaian otomatis per tindakan',
    muat: function () { return [['inv.list', {}], ['inv.mutasi', {}]]; },
    render: function (ctx) {
      ctx.setAksi('<button id="btnAddInv" class="btn btn-primary btn-sm">' + ico('plus') + ' Tambah Barang</button>');
      return Promise.all([Q('inv.list', {}), Q('inv.mutasi', {})]).then(function (res) {
        if (ctx.basi()) return;
        var list = res[0] || [], mutasi = res[1] || [];
        ctx.el.innerHTML =
          '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kode</th><th>Nama Barang</th><th>Stok</th><th>Kedaluwarsa</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
          list.map(function (b) {
            return '<tr><td><code>' + esc(b.kode) + '</code></td><td><strong>' + esc(b.nama) + '</strong><div class="caption">' + esc(b.kategori) + ' · ' + esc(b.supplier) + '</div></td>' +
              '<td class="num"><strong>' + b.stok + '</strong> ' + esc(b.satuan) + '<div class="caption">Min: ' + b.stok_min + '</div></td>' +
              '<td class="num">' + esc(b.tgl_expired || '-') + '</td>' +
              '<td>' + (b.is_low ? '<span class="badge b-bad">Stok Kritis</span>' : (b.is_exp ? '<span class="badge b-warn">Hampir Exp</span>' : '<span class="badge b-ok">Aman</span>')) + '</td>' +
              '<td class="row-gap"><button class="btn btn-soft btn-sm" data-adj="' + esc(b.id) + '" data-j="Masuk">+ Masuk</button><button class="btn btn-soft btn-sm" data-adj="' + esc(b.id) + '" data-j="Keluar">- Keluar</button></td></tr>';
          }).join('') + '</tbody></table></div></div>' +
          '<div class="card"><div class="card-head"><h3>Riwayat Mutasi Stok Terbaru</h3></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Barang</th><th>Jenis</th><th>Jumlah</th><th>Stok Akhir</th><th>Keterangan</th></tr></thead><tbody>' +
          mutasi.slice(0, 15).map(function (m) {
            return '<tr><td class="num">' + esc(m.tanggal) + '</td><td>' + esc(m.barang_nama) + '</td><td><span class="badge ' + (m.jenis === 'Masuk' ? 'b-ok' : 'b-sal') + '">' + esc(m.jenis) + '</span></td><td class="num">' + m.jumlah + '</td><td class="num">' + m.stok_akhir + '</td><td>' + esc(m.keterangan) + '</td></tr>';
          }).join('') + '</tbody></table></div></div>';

        ctx.nanti(function () {
          document.querySelectorAll('[data-adj]').forEach(function (btn) {
            btn.onclick = function () {
              var jenis = btn.getAttribute('data-j'), id = btn.getAttribute('data-adj');
              var jml = prompt('Jumlah stok ' + jenis + ':', '1');
              if (!jml || Number(jml) <= 0) return;
              var ket = prompt('Alasan / Keterangan:', 'Penyesuaian ' + jenis) || '';
              T('inv.adjust', { barang_id: id, jenis: jenis, jumlah: Number(jml), keterangan: ket }, { sesudah: [['inv.list', {}], ['inv.mutasi', {}]] }).then(function () {
                D.toast('Stok berhasil diperbarui!', 'ok'); D.Router.muatUlang();
              }).catch(function (e) { D.toast(e.message, 'err'); });
            };
          });
          var btnAdd = document.getElementById('btnAddInv');
          if (btnAdd) btnAdd.onclick = function () {
            D.Modal.open('Tambah Barang Inventaris',
              '<form id="frmInv" class="stack-md">' +
                '<div class="grid-2"><div class="field"><label>Kode</label><input name="kode" placeholder="BHP-05" required></div><div class="field"><label>Nama Barang</label><input name="nama" required></div></div>' +
                '<div class="grid-3"><div class="field"><label>Stok Awal</label><input type="number" name="stok" value="10" required></div><div class="field"><label>Stok Min</label><input type="number" name="stok_min" value="5" required></div><div class="field"><label>Satuan</label><input name="satuan" value="Box" required></div></div>' +
                '<div class="grid-2"><div class="field"><label>Tgl Kedaluwarsa</label><input type="date" name="tgl_expired"></div><div class="field"><label>Supplier</label><input name="supplier"></div></div>' +
                '<button type="submit" class="btn btn-primary btn-full">Simpan Barang</button>' +
              '</form>',
              function (body) {
                body.querySelector('#frmInv').onsubmit = function (e) {
                  e.preventDefault();
                  T('inv.save', Object.fromEntries(new FormData(e.target).entries()), { sesudah: [['inv.list', {}]] }).then(function () {
                    D.Modal.close(); D.toast('Barang ditambahkan!', 'ok'); D.Router.muatUlang();
                  }).catch(function (err) { D.toast(err.message, 'err'); });
                };
              });
          };
        });
      });
    }
  });

  // ============================================================
  // F9. KEUANGAN & LAPORAN
  // ============================================================
  D.Router.daftar('laporan', {
    judul: 'Keuangan & Laporan',
    sub: 'Rekap pemasukan, pengeluaran, laba bersih, piutang & ekspor CSV/Excel',
    muat: function () { return [['keuangan.laporan', {}]]; },
    render: function (ctx) {
      ctx.setAksi('<button id="btnAddOut" class="btn btn-soft btn-sm">+ Pengeluaran</button><button id="btnExportCSV" class="btn btn-primary btn-sm">Unduh CSV/Excel</button>');
      return Q('keuangan.laporan', {}).then(function (d) {
        if (ctx.basi()) return;
        var r = d.ringkasan || {};
        ctx.el.innerHTML =
          '<div class="kpi-grid">' +
            '<div class="kpi-card kpi-lavender"><div class="kpi-top"><span>Total Pemasukan</span></div><div class="kpi-val">' + rp(r.pemasukan) + '</div><div class="kpi-sub">' + (r.jumlah_transaksi || 0) + ' transaksi terverifikasi</div></div>' +
            '<div class="kpi-card kpi-salmon"><div class="kpi-top"><span>Total Pengeluaran</span></div><div class="kpi-val">' + rp(r.pengeluaran) + '</div><div class="kpi-sub">Operasional & bahan medis</div></div>' +
            '<div class="kpi-card kpi-blue"><div class="kpi-top"><span>Laba Bersih</span></div><div class="kpi-val">' + rp(r.laba) + '</div><div class="kpi-sub">Piutang berjalan: ' + rp(r.piutang) + '</div></div>' +
          '</div>' +
          '<div class="grid-2">' +
            '<div class="card"><div class="card-head"><h3>Transaksi Pemasukan</h3></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kwitansi</th><th>Tanggal</th><th>Metode</th><th>Nominal</th></tr></thead><tbody>' +
              (d.transaksi || []).map(function (t) { return '<tr><td><code>' + esc(t.no_kwitansi || '-') + '</code></td><td class="num">' + esc(String(t.tgl_bayar || '').slice(0, 10)) + '</td><td>' + esc(t.metode) + '</td><td class="num"><strong>' + rp(t.jumlah) + '</strong></td></tr>'; }).join('') +
            '</tbody></table></div></div>' +
            '<div class="card"><div class="card-head"><h3>Catatan Pengeluaran</h3></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Kategori</th><th>Keterangan</th><th>Nominal</th></tr></thead><tbody>' +
              (d.pengeluaran || []).map(function (x) { return '<tr><td class="num">' + esc(x.tanggal) + '</td><td>' + esc(x.kategori) + '</td><td>' + esc(x.keterangan) + '</td><td class="num"><strong>' + rp(x.nominal) + '</strong></td></tr>'; }).join('') +
            '</tbody></table></div></div>' +
          '</div>';

        ctx.nanti(function () {
          document.getElementById('btnExportCSV').onclick = function () {
            D.exportCSV('laporan-keuangan-dcms', ['No Kwitansi', 'Tanggal', 'Metode', 'Nominal', 'Status'],
              (d.transaksi || []).map(function (t) { return [t.no_kwitansi, t.tgl_bayar, t.metode, t.jumlah, t.status]; }));
          };
          document.getElementById('btnAddOut').onclick = function () {
            D.Modal.open('Catat Pengeluaran Klinik',
              '<form id="frmOut" class="stack-md">' +
                '<div class="grid-2"><div class="field"><label>Tanggal</label><input type="date" name="tanggal" value="' + D.todayISO() + '" required></div><div class="field"><label>Kategori</label><select name="kategori"><option>Bahan Medis</option><option>Operasional</option><option>Gaji & Komisi</option><option>Lainnya</option></select></div></div>' +
                '<div class="field"><label>Nominal (Rp)</label><input type="number" name="nominal" required></div>' +
                '<div class="field"><label>Keterangan</label><textarea name="keterangan" rows="2" required></textarea></div>' +
                '<button type="submit" class="btn btn-primary btn-full">Simpan Pengeluaran</button>' +
              '</form>',
              function (body) {
                body.querySelector('#frmOut').onsubmit = function (e) {
                  e.preventDefault();
                  T('pengeluaran.save', Object.fromEntries(new FormData(e.target).entries()), { sesudah: [['keuangan.laporan', {}]] }).then(function () {
                    D.Modal.close(); D.toast('Pengeluaran dicatat!', 'ok'); D.Router.muatUlang();
                  }).catch(function (err) { D.toast(err.message, 'err'); });
                };
              });
          };
        });
      });
    }
  });
})();
