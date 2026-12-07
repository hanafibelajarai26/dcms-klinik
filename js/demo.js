/**
 * demo.js — Simulator Backend Lokal (Mode Demo) untuk pratinjau instan tanpa server GAS
 * Mendukung seluruh aksi, RBAC, batch, dan _sesudah identik dengan backend GAS.
 */
(function () {
  'use strict';

  var KEY = 'dcms_demo_db_v1';
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function now() { return today() + ' ' + new Date().toTimeString().slice(0, 8); }
  function uid(p) { return p + '-' + String(Math.floor(10000 + Math.random() * 90000)); }

  function seed() {
    var t = today();
    return {
      branding: {
        NAMA_KLINIK: 'Klinik Gigi Sehat', TAGLINE: 'Perawatan Gigi Nyaman & Modern',
        LOGO_URL: '', WARNA_AKSEN: '#111111', ALAMAT: 'Jl. Kesehatan No. 45, Jakarta Selatan',
        TELEPON: '021-7890123', EMAIL: 'halo@klinikgigisehat.id', JAM_OPERASIONAL: 'Senin–Sabtu 09:00–20:00',
        MODE_WA: 'semi', NOTIF_WA_AKTIF: 'TRUE', NOTIF_EMAIL_AKTIF: 'FALSE', AMBANG_EXPIRED_HARI: '60'
      },
      users: [
        { id: 'USR-01', nama: 'drg. Hendra Pratama', peran: 'Owner', username: 'owner', email: 'owner@klinik.id', dokter_id: '', aktif: true },
        { id: 'USR-02', nama: 'drg. Rina Wijaya, Sp.Ort', peran: 'Dokter', username: 'dokter', email: 'rina@klinik.id', dokter_id: 'DOK-001', aktif: true },
        { id: 'USR-03', nama: 'Sari Dewi, Amd.KG', peran: 'Perawat', username: 'perawat', email: 'sari@klinik.id', dokter_id: '', aktif: true },
        { id: 'USR-04', nama: 'Nadia Putri', peran: 'Admin', username: 'admin', email: 'admin@klinik.id', dokter_id: '', aktif: true }
      ],
      dokter: [
        { id: 'DOK-001', nama: 'Rina Wijaya', gelar: 'drg., Sp.Ort', spesialisasi: 'Ortodonti', no_sip: 'SIP-440/012/2025', no_wa: '081234567801', foto_url: '', jadwal_praktik: 'Senin, Rabu, Jumat 09:00-17:00', warna: '#C9A7F2', aktif: true },
        { id: 'DOK-002', nama: 'Budi Santoso', gelar: 'drg.', spesialisasi: 'Konservasi Gigi', no_sip: 'SIP-440/045/2025', no_wa: '081234567802', foto_url: '', jadwal_praktik: 'Selasa, Kamis, Sabtu 10:00-19:00', warna: '#A9C4F2', aktif: true },
        { id: 'DOK-003', nama: 'Siti Rahma', gelar: 'drg., Sp.BM', spesialisasi: 'Bedah Mulut', no_sip: 'SIP-440/088/2025', no_wa: '081234567803', foto_url: '', jadwal_praktik: 'Senin, Kamis, Sabtu 13:00-20:00', warna: '#FFAE91', aktif: true }
      ],
      kategori: [
        { id: 'KAT-001', nama: 'Umum', warna: '#A9C4F2', urutan: 1, aktif: 'TRUE' },
        { id: 'KAT-002', nama: 'Ortho', warna: '#C9A7F2', urutan: 2, aktif: 'TRUE' },
        { id: 'KAT-003', nama: 'Bedah', warna: '#FFAE91', urutan: 3, aktif: 'TRUE' },
        { id: 'KAT-004', nama: 'Estetik', warna: '#7BC89C', urutan: 4, aktif: 'TRUE' }
      ],
      tindakan: [
        { id: 'TND-001', kode: 'SC-01', nama: 'Scaling & Polishing', kategori: 'Umum', tarif: 350000, durasi: 30, bahan_standar: '[{"barang_id":"INV-001","jumlah":1}]', aktif: 'TRUE' },
        { id: 'TND-002', kode: 'TB-01', nama: 'Tambal Gigi Komposit', kategori: 'Umum', tarif: 450000, durasi: 45, bahan_standar: '[{"barang_id":"INV-002","jumlah":1}]', aktif: 'TRUE' },
        { id: 'TND-003', kode: 'OR-01', nama: 'Kontrol Behel / Ganti Karet', kategori: 'Ortho', tarif: 200000, durasi: 20, bahan_standar: '[{"barang_id":"INV-003","jumlah":1}]', aktif: 'TRUE' },
        { id: 'TND-004', kode: 'BD-01', nama: 'Pencabutan Gigi Dewasa', kategori: 'Bedah', tarif: 500000, durasi: 30, bahan_standar: '[{"barang_id":"INV-004","jumlah":1}]', aktif: 'TRUE' },
        { id: 'TND-005', kode: 'ES-01', nama: 'Bleaching / Pemutihan Gigi', kategori: 'Estetik', tarif: 2500000, durasi: 60, bahan_standar: '[]', aktif: 'TRUE' }
      ],
      paket_ortho: [
        { id: 'PKT-001', nama: 'Behel Metal Standar', harga_total: 6000000, dp_standar: 1500000, tenor_standar: 12, interval_kontrol: 28, aktif: 'TRUE' },
        { id: 'PKT-002', nama: 'Behel Estetik Keramik', harga_total: 8500000, dp_standar: 2500000, tenor_standar: 12, interval_kontrol: 28, aktif: 'TRUE' },
        { id: 'PKT-003', nama: 'Clear Aligner Paket Lengkap', harga_total: 15000000, dp_standar: 5000000, tenor_standar: 10, interval_kontrol: 21, aktif: 'TRUE' }
      ],
      pasien: [
        { id: 'PAS-001', no_rm: 'RM-26-00001', nama: 'Aulia Rahmawati', nik: '3174015502980001', tgl_lahir: '1998-02-15', jenis_kelamin: 'P', no_wa: '081298765432', email: 'aulia@mail.com', alamat: 'Kemang, Jakarta Selatan', alergi: 'Alergi Penisilin', tgl_daftar: t, opt_out_wa: 'TIDAK' },
        { id: 'PAS-002', no_rm: 'RM-26-00002', nama: 'Dimas Pratama', nik: '3174011208950002', tgl_lahir: '1995-08-12', jenis_kelamin: 'L', no_wa: '081345678901', email: 'dimas@mail.com', alamat: 'Cilandak, Jakarta Selatan', alergi: '', tgl_daftar: t, opt_out_wa: 'TIDAK' },
        { id: 'PAS-003', no_rm: 'RM-26-00003', nama: 'Citra Lestari', nik: '3174016105010003', tgl_lahir: '2001-05-21', jenis_kelamin: 'P', no_wa: '085612345678', email: 'citra@mail.com', alamat: 'Tebet, Jakarta Selatan', alergi: 'Lateks', tgl_daftar: t, opt_out_wa: 'TIDAK' },
        { id: 'PAS-004', no_rm: 'RM-26-00004', nama: 'Fajar Nugroho', nik: '3174010311900004', tgl_lahir: '1990-11-03', jenis_kelamin: 'L', no_wa: '081122334455', email: 'fajar@mail.com', alamat: 'Pondok Indah, Jakarta', alergi: '', tgl_daftar: t, opt_out_wa: 'YA' }
      ],
      jadwal: [
        { id: 'JDW-001', pasien_id: 'PAS-001', dokter_id: 'DOK-001', tanggal: t, jam: '09:30', jenis: 'Kontrol Behel', poli: 'Ortho', status: 'Sedang Tindakan', no_antrean: 'A-001', keluhan_awal: 'Kontrol rutin bulan ke-4' },
        { id: 'JDW-002', pasien_id: 'PAS-002', dokter_id: 'DOK-002', tanggal: t, jam: '10:30', jenis: 'Scaling', poli: 'Umum', status: 'Hadir', no_antrean: 'A-002', keluhan_awal: 'Karang gigi bawah' },
        { id: 'JDW-003', pasien_id: 'PAS-003', dokter_id: 'DOK-003', tanggal: t, jam: '13:00', jenis: 'Cabut Gigi', poli: 'Bedah', status: 'Terjadwal', no_antrean: 'A-003', keluhan_awal: 'Gigi bungsu nyeri' },
        { id: 'JDW-004', pasien_id: 'PAS-004', dokter_id: 'DOK-002', tanggal: t, jam: '09:00', jenis: 'Tambal Gigi', poli: 'Umum', status: 'Menunggu Kasir', no_antrean: 'A-004', keluhan_awal: 'Gigi geraham berlubang' }
      ],
      rm: [
        { id: 'RMD-001', pasien_id: 'PAS-001', tanggal: t, dokter_id: 'DOK-001', keluhan: 'Kontrol behel rutin', diagnosa: 'Maloklusi kelas I — progres baik', tindakan_json: JSON.stringify([{ id: 'TND-003', nama: 'Kontrol Behel / Ganti Karet', qty: 1, tarif: 200000 }]), odontogram_json: JSON.stringify({ 11: 'behel', 12: 'behel', 21: 'behel', 22: 'behel' }), catatan: 'Ganti power O warna lavender, kontrol 4 minggu lagi', foto_urls: '[]', dibuat_oleh: 'drg. Rina Wijaya, Sp.Ort' }
      ],
      rencana: [
        { id: 'REN-001', pasien_id: 'PAS-001', dokter_id: 'DOK-001', jenis: 'Behel Metal Standar', total_biaya: 6000000, dp: 1500000, tenor: 12, nominal_cicilan: 375000, tgl_mulai: '2026-08-01', interval_kontrol: 28, kontrol_ke: 4, catatan_progres: JSON.stringify([{ ke: 4, tanggal: t, catatan: 'Ganti kawat 016 NiTi', oleh: 'drg. Rina' }]), status: 'Berjalan' }
      ],
      tagihan: [
        { id: 'TGH-001', pasien_id: 'PAS-004', ref_id: 'JDW-004', jenis: 'Kunjungan', periode: t.slice(0, 7), kode_tagihan: 'TGH-001', nama_tagihan: 'Tambal Gigi Komposit', rincian_json: '[{"nama":"Tambal Gigi Komposit","qty":1,"tarif":450000}]', jumlah_asal: 450000, potongan: 0, jumlah: 450000, alasan_potongan: '', status: 'Belum Bayar', tgl_terbit: t, jatuh_tempo: t, tgl_lunas: '' },
        { id: 'TGH-002', pasien_id: 'PAS-001', ref_id: 'REN-001', jenis: 'Cicilan', periode: t.slice(0, 7), kode_tagihan: 'REN-001-C4', nama_tagihan: 'Cicilan ke-4/12 Behel Metal Standar', rincian_json: '[]', jumlah_asal: 375000, potongan: 0, jumlah: 375000, alasan_potongan: '', status: 'Menunggu Verifikasi', tgl_terbit: t, jatuh_tempo: t, tgl_lunas: '' },
        { id: 'TGH-003', pasien_id: 'PAS-002', ref_id: 'JDW-002', jenis: 'Kunjungan', periode: t.slice(0, 7), kode_tagihan: 'TGH-003', nama_tagihan: 'Scaling & Polishing', rincian_json: '[]', jumlah_asal: 350000, potongan: 0, jumlah: 350000, alasan_potongan: '', status: 'Lunas', tgl_terbit: t, jatuh_tempo: t, tgl_lunas: t }
      ],
      cicilan: [
        { id: 'CIL-001', paket_id: 'REN-001', pasien_id: 'PAS-001', tagihan_id: 'TGH-000', cicilan_ke: 1, jatuh_tempo: '2026-09-01', nominal: 375000, tgl_bayar: '2026-09-01', metode: 'Transfer', status: 'Lunas', hari_telat: 0 },
        { id: 'CIL-002', paket_id: 'REN-001', pasien_id: 'PAS-001', tagihan_id: 'TGH-000B', cicilan_ke: 2, jatuh_tempo: '2026-10-01', nominal: 375000, tgl_bayar: '2026-10-02', metode: 'QRIS', status: 'Lunas', hari_telat: 0 },
        { id: 'CIL-003', paket_id: 'REN-001', pasien_id: 'PAS-001', tagihan_id: 'TGH-000C', cicilan_ke: 3, jatuh_tempo: '2026-11-01', nominal: 375000, tgl_bayar: '', metode: '', status: 'Menunggak', hari_telat: 36 },
        { id: 'CIL-004', paket_id: 'REN-001', pasien_id: 'PAS-001', tagihan_id: 'TGH-002', cicilan_ke: 4, jatuh_tempo: t, nominal: 375000, tgl_bayar: '', metode: '', status: 'Belum', hari_telat: 0 }
      ],
      pembayaran: [
        { id: 'PBY-001', tagihan_id: 'TGH-003', pasien_id: 'PAS-002', jumlah: 350000, metode: 'QRIS', no_referensi: 'QR-9921', bukti_url: '', status: 'Terverifikasi', tgl_bayar: now(), verified_by: 'Nadia Putri', grup_bayar: 'PBY-001', no_kwitansi: 'KW-2026-000001' },
        { id: 'PBY-002', tagihan_id: 'TGH-002', pasien_id: 'PAS-001', jumlah: 375000, metode: 'Transfer', no_referensi: 'BCA-88210', bukti_url: '', status: 'Menunggu', tgl_bayar: now(), verified_by: '', grup_bayar: 'PBY-002', no_kwitansi: '' }
      ],
      potongan: [],
      inventaris: [
        { id: 'INV-001', kode: 'BHP-01', nama: 'Sarung Tangan Nitril (Box)', kategori: 'Bahan Habis Pakai', stok: 14, stok_min: 5, satuan: 'Box', tgl_expired: '2027-08-01', harga_beli: 85000, supplier: 'PT Dental Medika', aktif: true },
        { id: 'INV-002', kode: 'BHP-02', nama: 'Resin Komposit A2 Syringe', kategori: 'Bahan Habis Pakai', stok: 4, stok_min: 5, satuan: 'Syringe', tgl_expired: '2027-01-15', harga_beli: 320000, supplier: 'PT 3M Dental', aktif: true },
        { id: 'INV-003', kode: 'ORT-01', nama: 'Karet Power O Assorted', kategori: 'Bahan Ortho', stok: 25, stok_min: 10, satuan: 'Pack', tgl_expired: '2028-01-01', harga_beli: 45000, supplier: 'Ortho Supply ID', aktif: true },
        { id: 'INV-004', kode: 'OBT-01', nama: 'Lidocaine Anestesi Ampul', kategori: 'Obat', stok: 8, stok_min: 10, satuan: 'Ampul', tgl_expired: '2027-01-20', harga_beli: 18000, supplier: 'Kimia Farma', aktif: true }
      ],
      mutasi: [
        { id: 'MTS-001', tanggal: t, barang_id: 'INV-003', jenis: 'Keluar', jumlah: 1, stok_akhir: 25, ref_id: 'RMD-001', keterangan: 'Otomatis tindakan: Kontrol Behel', oleh: 'drg. Rina Wijaya' }
      ],
      pengeluaran: [
        { id: 'OUT-001', tanggal: t, kategori: 'Bahan Medis', nominal: 850000, keterangan: 'Restok sarung tangan & masker', oleh: 'Nadia Putri' }
      ],
      templates: [
        { id: 'TPL-001', jenis: 'JADWAL_H1', label: 'Pengingat Jadwal H-1', isi: 'Halo {nama}, pengingat jadwal {jenis} besok {tanggal} jam {jam} bersama {dokter} di {nama_klinik}.', aktif: 'TRUE' },
        { id: 'TPL-002', jenis: 'CICILAN_H3', label: 'Pengingat Cicilan H-3', isi: 'Halo {nama}, cicilan {nama_tagihan} sebesar {jumlah} jatuh tempo {jatuh_tempo}. — {nama_klinik}', aktif: 'TRUE' },
        { id: 'TPL-003', jenis: 'PEMBAYARAN_VERIFIKASI', label: 'Kwitansi Pembayaran', isi: 'Halo {nama}, pembayaran {jumlah} telah LUNAS. No. Kwitansi: {no_kwitansi}. — {nama_klinik}', aktif: 'TRUE' }
      ],
      antrian: [
        { id: 'ANT-001', kanal: 'WA', tujuan: '6281298765432', nama_penerima: 'Aulia Rahmawati', pesan: 'Halo Aulia Rahmawati, pengingat jadwal kontrol behel besok pukul 09:30 bersama drg. Rina Wijaya di Klinik Gigi Sehat.', event: 'JADWAL_H1', status: 'Antri', dibuat_pada: now() }
      ],
      blasts: [],
      crm: [
        { id: 'KTK-001', nama: 'Aulia Rahmawati', email: 'aulia@mail.com', no_wa: '081298765432', segmen: 'Pasien', sumber: 'pasien', ref_id: 'PAS-001', tag: 'Ortho,VIP', status_wa: 'Terdaftar', opt_out: 'TIDAK', catatan: 'Pasien behel aktif', jumlah_pesan: 3, info: 'RM-26-00001' },
        { id: 'KTK-002', nama: 'Dimas Pratama', email: 'dimas@mail.com', no_wa: '081345678901', segmen: 'Pasien', sumber: 'pasien', ref_id: 'PAS-002', tag: 'Scaling', status_wa: 'Terdaftar', opt_out: 'TIDAK', catatan: '', jumlah_pesan: 1, info: 'RM-26-00002' },
        { id: 'KTK-003', nama: 'Fajar Nugroho', email: 'fajar@mail.com', no_wa: '081122334455', segmen: 'Pasien', sumber: 'pasien', ref_id: 'PAS-004', tag: '', status_wa: 'Belum Cek', opt_out: 'YA', catatan: 'Tidak ingin menerima promo', jumlah_pesan: 0, info: 'RM-26-00004' }
      ],
      interaksi: [],
      audit: [{ id: 'AUD-001', waktu: now(), pengguna: 'Sistem', peran: 'Sistem', aksi: 'INIT_DEMO', sheet: 'ALL', id_data: '-', detail: '{}' }],
      rahasia: {
        FONNTE_TOKEN: { label: 'Token API Fonnte (WhatsApp)', ada: false, nilai: '', kritis: true },
        GOOGLE_CLIENT_ID: { label: 'Google OAuth Client ID', ada: false, nilai: '', kritis: false },
        APP_URL: { label: 'URL Aplikasi Frontend', ada: true, nilai: location.origin + location.pathname, kritis: false },
        KEEP_WARM: { label: 'Hangatkan Cache Otomatis (on/off)', ada: true, nilai: 'on', kritis: false }
      }
    };
  }

  function load() {
    try { var s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch (e) {}
    var d = seed(); save(d); return d;
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }

  var MENU = [
    { id: 'overview', label: 'Ringkasan', ikon: 'home', roles: ['Owner', 'Dokter', 'Perawat', 'Admin'] },
    { id: 'jadwal', label: 'Jadwal & Antrean', ikon: 'calendar', roles: ['Owner', 'Dokter', 'Perawat', 'Admin'] },
    { id: 'pasien', label: 'Data Pasien', ikon: 'users', roles: ['Owner', 'Dokter', 'Perawat', 'Admin'] },
    { id: 'rekam-medis', label: 'Rekam Medis', ikon: 'clipboard', roles: ['Owner', 'Dokter', 'Perawat', 'Admin'] },
    { id: 'kasir', label: 'Kasir & Tagihan', ikon: 'receipt', roles: ['Owner', 'Admin'] },
    { id: 'cicilan', label: 'Cicilan Ortho', ikon: 'layers', roles: ['Owner', 'Admin', 'Dokter'] },
    { id: 'whatsapp', label: 'WA & CRM', ikon: 'message', roles: ['Owner', 'Admin'] },
    { id: 'inventaris', label: 'Inventaris', ikon: 'box', roles: ['Owner', 'Dokter', 'Perawat', 'Admin'] },
    { id: 'laporan', label: 'Keuangan', ikon: 'chart', roles: ['Owner', 'Admin'] },
    { id: 'pengaturan', label: 'Pengaturan', ikon: 'settings', roles: ['Owner'] }
  ];

  function execOne(action, payload, token) {
    var db = load(), p = payload || {}, me = null;
    if (token && token.indexOf('demo:') === 0) {
      var uidTok = token.slice(5);
      me = db.users.find(function (u) { return u.id === uidTok; }) || db.users[0];
    }
    var pasMap = {}, dokMap = {};
    db.pasien.forEach(function (x) { pasMap[x.id] = x; });
    db.dokter.forEach(function (x) { dokMap[x.id] = x; });

    switch (action) {
      case 'auth.login': {
        var u = db.users.find(function (x) { return x.username === String(p.username || '').toLowerCase(); }) || db.users[0];
        return { ok: true, data: { token: 'demo:' + u.id, me: u } };
      }
      case 'auth.boot': {
        var b = db.branding, t = today();
        return {
          ok: true, data: {
            me: me,
            branding: { nama_klinik: b.NAMA_KLINIK, tagline: b.TAGLINE, logo_url: b.LOGO_URL, warna_aksen: b.WARNA_AKSEN, alamat: b.ALAMAT, telepon: b.TELEPON, email: b.EMAIL, jam_operasional: b.JAM_OPERASIONAL, mode_wa: b.MODE_WA },
            menu: MENU.filter(function (m) { return m.roles.indexOf(me.peran) !== -1; }),
            preferensi: db.pref || { sidebar_mode: 'full', bagian_dilipat: '[]', tema: 'light' },
            badge: {
              jadwal: db.jadwal.filter(function (j) { return j.tanggal === t && j.status !== 'Batal'; }).length,
              kasir: db.pembayaran.filter(function (x) { return x.status === 'Menunggu'; }).length,
              inventaris: db.inventaris.filter(function (x) { return x.stok <= x.stok_min; }).length,
              whatsapp: db.antrian.filter(function (x) { return x.status === 'Antri'; }).length
            },
            tim: db.dokter.filter(function (d) { return d.aktif; }),
            poli: db.kategori
          }
        };
      }
      case 'pref.save': { db.pref = p; save(db); return { ok: true, data: p }; }
      case 'dash.data': {
        var t = today();
        var jHari = db.jadwal.filter(function (j) { return j.tanggal === t && j.status !== 'Batal'; });
        var masuk = db.pembayaran.filter(function (x) { return x.status === 'Terverifikasi'; }).reduce(function (s, x) { return s + Number(x.jumlah); }, 0);
        var piutang = db.tagihan.filter(function (x) { return x.status === 'Belum Bayar' || x.status === 'Terlambat'; }).reduce(function (s, x) { return s + Number(x.jumlah); }, 0);
        var lunasC = db.cicilan.filter(function (c) { return c.status === 'Lunas'; }).length;
        var tren = [
          { label: 'Sen', kunjungan: 8, omzet: 2450000 }, { label: 'Sel', kunjungan: 11, omzet: 3800000 },
          { label: 'Rab', kunjungan: 9, omzet: 3100000 }, { label: 'Kam', kunjungan: 14, omzet: 4950000 },
          { label: 'Jum', kunjungan: 12, omzet: 4200000 }, { label: 'Sab', kunjungan: 16, omzet: 6150000 },
          { label: 'Hari ini', kunjungan: jHari.length, omzet: masuk }
        ];
        return {
          ok: true, data: {
            kpi: {
              pasien_hari_ini: jHari.length, total_pasien: db.pasien.length,
              pemasukan_hari_ini: masuk, pemasukan_bulan: masuk + 24650000,
              piutang: piutang, cicilan_menunggak: db.cicilan.filter(function (c) { return c.status === 'Menunggak'; }).length,
              persen_tertagih: db.cicilan.length ? Math.round((lunasC / db.cicilan.length) * 100) : 100
            },
            tren: tren,
            antrean: jHari.map(function (j) {
              var ps = pasMap[j.pasien_id] || {}, dk = dokMap[j.dokter_id] || {};
              return Object.assign({}, j, { pasien_nama: ps.nama, pasien_rm: ps.no_rm, pasien_alergi: ps.alergi, dokter_nama: (dk.gelar || '') + ' ' + (dk.nama || ''), dokter_warna: dk.warna });
            }),
            stok_kritis: db.inventaris.filter(function (b) { return b.stok <= b.stok_min; }).map(function (b) { return Object.assign({}, b, { is_low: true, is_exp: false }); })
          }
        };
      }
      case 'pasien.list': {
        var q = String(p.q || '').toLowerCase();
        var list = db.pasien.filter(function (r) { return !q || r.nama.toLowerCase().indexOf(q) !== -1 || r.no_rm.toLowerCase().indexOf(q) !== -1 || r.no_wa.indexOf(q) !== -1; });
        return { ok: true, data: list.slice().reverse() };
      }
      case 'pasien.detail': {
        var ps = pasMap[p.id];
        return {
          ok: true, data: {
            pasien: ps,
            jadwal: db.jadwal.filter(function (j) { return j.pasien_id === p.id; }),
            rekam_medis: db.rm.filter(function (r) { return r.pasien_id === p.id; }),
            rencana: db.rencana.filter(function (r) { return r.pasien_id === p.id; }),
            tagihan: db.tagihan.filter(function (t) { return t.pasien_id === p.id; })
          }
        };
      }
      case 'pasien.save': {
        if (p.id) {
          var idx = db.pasien.findIndex(function (x) { return x.id === p.id; });
          if (idx > -1) db.pasien[idx] = Object.assign(db.pasien[idx], p);
        } else {
          var id = uid('PAS');
          db.pasien.push(Object.assign({ id: id, no_rm: 'RM-26-' + id.slice(-5), tgl_daftar: today(), opt_out_wa: p.opt_out_wa ? 'YA' : 'TIDAK' }, p));
        }
        save(db); return { ok: true, data: { ok: true } };
      }
      case 'jadwal.list': {
        var rows = db.jadwal.filter(function (j) { return !p.tanggal || j.tanggal === p.tanggal; }).map(function (j) {
          var ps = pasMap[j.pasien_id] || {}, dk = dokMap[j.dokter_id] || {};
          return Object.assign({}, j, { pasien_nama: ps.nama || '-', pasien_rm: ps.no_rm || '', pasien_alergi: ps.alergi || '', dokter_nama: (dk.gelar || '') + ' ' + (dk.nama || ''), dokter_warna: dk.warna || '#A9C4F2', dokter_foto: dk.foto_url || '' });
        });
        return { ok: true, data: rows };
      }
      case 'jadwal.save': {
        var bentrok = db.jadwal.some(function (j) { return j.id !== p.id && j.dokter_id === p.dokter_id && j.tanggal === p.tanggal && j.jam === p.jam && j.status !== 'Batal'; });
        if (bentrok) return { ok: false, error: { code: 'VALIDATION', message: 'Jadwal bentrok untuk dokter dan jam tersebut!' } };
        var idJ = uid('JDW');
        db.jadwal.push(Object.assign({ id: idJ, no_antrean: 'A-' + ('000' + (db.jadwal.length + 1)).slice(-3), status: 'Terjadwal' }, p));
        save(db); return { ok: true, data: { id: idJ } };
      }
      case 'jadwal.status': {
        var j = db.jadwal.find(function (x) { return x.id === p.id; });
        if (j) j.status = p.status;
        save(db); return { ok: true, data: { id: p.id, status: p.status } };
      }
      case 'rm.list': {
        return {
          ok: true, data: db.rm.map(function (r) {
            var ps = pasMap[r.pasien_id] || {}, dk = dokMap[r.dokter_id] || {};
            return Object.assign({}, r, { pasien_nama: ps.nama || '-', pasien_rm: ps.no_rm || '', pasien_alergi: ps.alergi || '', dokter_nama: (dk.gelar || '') + ' ' + (dk.nama || '') });
          }).reverse()
        };
      }
      case 'rm.save': {
        var idR = uid('RMD');
        db.rm.push({ id: idR, pasien_id: p.pasien_id, tanggal: p.tanggal || today(), dokter_id: p.dokter_id || 'DOK-001', keluhan: p.keluhan, objektif: p.objektif || '', diagnosa: p.diagnosa, tindakan_json: JSON.stringify(p.tindakan || []), odontogram_json: JSON.stringify(p.odontogram || {}), catatan: p.catatan || '', foto_urls: '[]', dibuat_oleh: me.nama });
        if (p.buat_tagihan && p.tindakan && p.tindakan.length) {
          var tot = p.tindakan.reduce(function (s, x) { return s + Number(x.tarif || 0); }, 0);
          db.tagihan.push({ id: uid('TGH'), pasien_id: p.pasien_id, ref_id: idR, jenis: 'Kunjungan', periode: today().slice(0, 7), nama_tagihan: 'Perawatan ' + today(), jumlah_asal: tot, potongan: 0, jumlah: tot, status: 'Belum Bayar', tgl_terbit: today(), jatuh_tempo: today() });
        }
        save(db); return { ok: true, data: { id: idR } };
      }
      case 'ortho.list': {
        return {
          ok: true, data: db.rencana.map(function (r) {
            var ps = pasMap[r.pasien_id] || {}, dk = dokMap[r.dokter_id] || {};
            var cils = db.cicilan.filter(function (c) { return c.paket_id === r.id; });
            return Object.assign({}, r, {
              pasien_nama: ps.nama || '-', pasien_rm: ps.no_rm || '', dokter_nama: (dk.gelar || '') + ' ' + (dk.nama || ''),
              cicilan_lunas: cils.filter(function (c) { return c.status === 'Lunas'; }).length,
              cicilan_total: cils.length,
              sisa_tagihan: cils.filter(function (c) { return c.status !== 'Lunas'; }).reduce(function (s, c) { return s + Number(c.nominal); }, 0)
            });
          }).reverse()
        };
      }
      case 'ortho.progres': {
        var rn = db.rencana.find(function (x) { return x.id === p.id; });
        if (rn) {
          var hist = JSON.parse(rn.catatan_progres || '[]');
          rn.kontrol_ke = Number(rn.kontrol_ke || 0) + 1;
          hist.push({ ke: rn.kontrol_ke, tanggal: today(), catatan: p.catatan, oleh: me.nama });
          rn.catatan_progres = JSON.stringify(hist);
        }
        save(db); return { ok: true, data: { ok: true } };
      }
      case 'billing.list': {
        return { ok: true, data: db.tagihan.map(function (t) { var ps = pasMap[t.pasien_id] || {}; return Object.assign({}, t, { pasien_nama: ps.nama || '-', pasien_rm: ps.no_rm || '' }); }).reverse() };
      }
      case 'billing.pending': {
        var pend = db.pembayaran.filter(function (b) { return b.status === 'Menunggu'; }).map(function (b) {
          var ps = pasMap[b.pasien_id] || {}, tg = db.tagihan.find(function (x) { return x.id === b.tagihan_id; }) || {};
          return { grup_bayar: b.grup_bayar || b.id, pasien_nama: ps.nama || '-', pasien_rm: ps.no_rm || '', metode: b.metode, no_referensi: b.no_referensi, bukti_url: b.bukti_url, tgl_bayar: b.tgl_bayar, total: b.jumlah, items: [{ nama_tagihan: tg.nama_tagihan || '-', jumlah: b.jumlah }] };
        });
        return { ok: true, data: pend };
      }
      case 'billing.create': {
        var idT = uid('TGH'), asal = (p.rincian || []).reduce(function (s, x) { return s + Number(x.tarif || 0); }, 0) || Number(p.jumlah_asal || 0);
        var tot = Math.max(0, asal - Number(p.potongan || 0));
        var tg = { id: idT, pasien_id: p.pasien_id, jenis: p.jenis || 'Kunjungan', periode: today().slice(0, 7), nama_tagihan: p.nama_tagihan || ('Tagihan ' + today()), jumlah_asal: asal, potongan: Number(p.potongan || 0), jumlah: tot, status: p.langsung_bayar ? 'Lunas' : 'Belum Bayar', tgl_terbit: today(), jatuh_tempo: p.jatuh_tempo || today() };
        db.tagihan.push(tg);
        var noKw = '';
        if (p.langsung_bayar) {
          noKw = 'KW-2026-' + ('000000' + (db.pembayaran.length + 1)).slice(-6);
          db.pembayaran.push({ id: uid('PBY'), tagihan_id: idT, pasien_id: p.pasien_id, jumlah: tot, metode: p.metode || 'Tunai', status: 'Terverifikasi', tgl_bayar: now(), verified_by: me.nama, grup_bayar: idT, no_kwitansi: noKw });
        }
        save(db); return { ok: true, data: { tagihan: tg, pembayaran: noKw ? { no_kwitansi: noKw } : null } };
      }
      case 'billing.submitProof': {
        var ids = p.tagihan_ids || [], grp = uid('PBY'), noKw = p.verifikasi_langsung ? ('KW-2026-' + ('000000' + (db.pembayaran.length + 1)).slice(-6)) : '';
        ids.forEach(function (tid) {
          var tg = db.tagihan.find(function (x) { return x.id === tid; });
          if (!tg) return;
          tg.status = p.verifikasi_langsung ? 'Lunas' : 'Menunggu Verifikasi';
          db.pembayaran.push({ id: uid('PBY'), tagihan_id: tid, pasien_id: tg.pasien_id, jumlah: tg.jumlah, metode: p.metode || 'Transfer', no_referensi: p.no_referensi || '', bukti_url: p.bukti_base64 || '', status: p.verifikasi_langsung ? 'Terverifikasi' : 'Menunggu', tgl_bayar: now(), verified_by: p.verifikasi_langsung ? me.nama : '', grup_bayar: grp, no_kwitansi: noKw });
        });
        save(db); return { ok: true, data: { grup_bayar: grp, no_kwitansi: noKw } };
      }
      case 'billing.verifyPayment': {
        var noKw = p.setuju ? ('KW-2026-' + ('000000' + (db.pembayaran.length + 1)).slice(-6)) : '';
        db.pembayaran.filter(function (b) { return (b.grup_bayar || b.id) === p.grup_bayar; }).forEach(function (b) {
          b.status = p.setuju ? 'Terverifikasi' : 'Ditolak';
          b.verified_by = me.nama; b.no_kwitansi = noKw;
          var tg = db.tagihan.find(function (x) { return x.id === b.tagihan_id; });
          if (tg) tg.status = p.setuju ? 'Lunas' : 'Belum Bayar';
        });
        save(db); return { ok: true, data: { no_kwitansi: noKw } };
      }
      case 'billing.cancel': {
        var tg = db.tagihan.find(function (x) { return x.id === p.id; });
        if (tg && tg.status !== 'Lunas') tg.status = 'Dibatalkan';
        save(db); return { ok: true, data: { ok: true } };
      }
      case 'billing.receipt': {
        var byr = db.pembayaran.find(function (b) { return b.status === 'Terverifikasi' && (b.no_kwitansi === p.no_kwitansi || b.tagihan_id === p.tagihan_id); });
        if (!byr) return { ok: false, error: { code: 'NOT_FOUND', message: 'Kwitansi belum tersedia.' } };
        var ps = pasMap[byr.pasien_id] || {}, tg = db.tagihan.find(function (x) { return x.id === byr.tagihan_id; }) || {};
        return { ok: true, data: { no_kwitansi: byr.no_kwitansi, qr_kode: byr.no_kwitansi + '.DEMO9HMAC88', verify_url: location.origin + location.pathname + '#kwitansi=' + byr.no_kwitansi + '.DEMO9HMAC88', tgl_bayar: byr.tgl_bayar, metode: byr.metode, verified_by: byr.verified_by, pasien: { nama: ps.nama, no_rm: ps.no_rm }, klinik: { nama: db.branding.NAMA_KLINIK, alamat: db.branding.ALAMAT, telepon: db.branding.TELEPON }, items: [{ nama: tg.nama_tagihan || 'Pembayaran', jumlah: byr.jumlah }], total: byr.jumlah } };
      }
      case 'kwitansi.verify': {
        return { ok: true, data: { valid: true, no_kwitansi: String(p.kode || '').split('.')[0], klinik: db.branding.NAMA_KLINIK, pasien_tersamar: 'A*** R***', tgl_bayar: now(), metode: 'QRIS', total: 350000 } };
      }
      case 'cicilan.list': {
        return { ok: true, data: db.cicilan.map(function (c) { var ps = pasMap[c.pasien_id] || {}; return Object.assign({}, c, { pasien_nama: ps.nama || '-', pasien_rm: ps.no_rm || '', paket_jenis: 'Behel Metal Standar' }); }) };
      }
      case 'cicilan.createPaket': {
        var idP = uid('REN'), tenor = Number(p.tenor || 12), sisa = Number(p.total_biaya) - Number(p.dp || 0), nom = Math.ceil(sisa / tenor);
        db.rencana.push({ id: idP, pasien_id: p.pasien_id, dokter_id: p.dokter_id || 'DOK-001', jenis: p.jenis, total_biaya: Number(p.total_biaya), dp: Number(p.dp || 0), tenor: tenor, nominal_cicilan: nom, tgl_mulai: p.tgl_mulai || today(), kontrol_ke: 0, catatan_progres: '[]', status: 'Berjalan' });
        for (var i = 1; i <= tenor; i++) {
          var d = new Date(); d.setMonth(d.getMonth() + i);
          var jt = d.toISOString().slice(0, 10), tid = uid('TGH');
          db.tagihan.push({ id: tid, pasien_id: p.pasien_id, ref_id: idP, jenis: 'Cicilan', periode: jt.slice(0, 7), nama_tagihan: 'Cicilan ke-' + i + '/' + tenor + ' ' + p.jenis, jumlah_asal: nom, potongan: 0, jumlah: nom, status: 'Belum Bayar', tgl_terbit: today(), jatuh_tempo: jt });
          db.cicilan.push({ id: uid('CIL'), paket_id: idP, pasien_id: p.pasien_id, tagihan_id: tid, cicilan_ke: i, jatuh_tempo: jt, nominal: nom, status: 'Belum', hari_telat: 0 });
        }
        save(db); return { ok: true, data: { id: idP } };
      }
      case 'cicilan.batalPaket': {
        var rn = db.rencana.find(function (x) { return x.id === p.id; });
        if (rn) rn.status = 'Dibatalkan';
        db.cicilan.forEach(function (c) { if (c.paket_id === p.id && c.status !== 'Lunas') c.status = 'Dibatalkan'; });
        save(db); return { ok: true, data: { ok: true } };
      }
      case 'discount.list': return { ok: true, data: db.potongan };
      case 'discount.save': { db.potongan.push(Object.assign({ id: uid('POT') }, p)); save(db); return { ok: true, data: { ok: true } }; }
      case 'inv.list': return { ok: true, data: db.inventaris.map(function (b) { return Object.assign({}, b, { is_low: b.stok <= b.stok_min, is_exp: false }); }) };
      case 'inv.mutasi': return { ok: true, data: db.mutasi.map(function (m) { var b = db.inventaris.find(function (x) { return x.id === m.barang_id; }) || {}; return Object.assign({}, m, { barang_nama: b.nama || m.barang_id }); }).reverse() };
      case 'inv.save': { db.inventaris.push(Object.assign({ id: uid('INV'), aktif: true }, p, { stok: Number(p.stok), stok_min: Number(p.stok_min) })); save(db); return { ok: true, data: { ok: true } }; }
      case 'inv.adjust': {
        var b = db.inventaris.find(function (x) { return x.id === p.barang_id; });
        if (b) {
          b.stok = p.jenis === 'Masuk' ? (b.stok + Number(p.jumlah)) : Math.max(0, b.stok - Number(p.jumlah));
          db.mutasi.push({ id: uid('MTS'), tanggal: today(), barang_id: b.id, jenis: p.jenis, jumlah: Number(p.jumlah), stok_akhir: b.stok, keterangan: p.keterangan || 'Manual', oleh: me.nama });
        }
        save(db); return { ok: true, data: { ok: true } };
      }
      case 'pengeluaran.list': return { ok: true, data: db.pengeluaran.slice().reverse() };
      case 'pengeluaran.save': { db.pengeluaran.push(Object.assign({ id: uid('OUT'), tanggal: p.tanggal || today(), oleh: me.nama }, p, { nominal: Number(p.nominal) })); save(db); return { ok: true, data: { ok: true } }; }
      case 'keuangan.laporan': {
        var msk = db.pembayaran.filter(function (x) { return x.status === 'Terverifikasi'; }).reduce(function (s, x) { return s + Number(x.jumlah); }, 0);
        var klr = db.pengeluaran.reduce(function (s, x) { return s + Number(x.nominal); }, 0);
        var piu = db.tagihan.filter(function (x) { return x.status === 'Belum Bayar'; }).reduce(function (s, x) { return s + Number(x.jumlah); }, 0);
        return { ok: true, data: { periode: { dari: p.dari || today(), sampai: p.sampai || today() }, ringkasan: { pemasukan: msk, pengeluaran: klr, laba: msk - klr, piutang: piu, jumlah_transaksi: db.pembayaran.length }, per_metode: { QRIS: 350000, Transfer: 375000 }, transaksi: db.pembayaran, pengeluaran: db.pengeluaran } };
      }
      case 'wa.overview': return { ok: true, data: { mode_wa: db.branding.MODE_WA, wa_aktif: true, email_aktif: false, fonnte_siap: db.rahasia.FONNTE_TOKEN.ada, templates: db.templates, antrian: db.antrian.slice().reverse(), blasts: db.blasts.slice().reverse() } };
      case 'wa.templateSave': { var tp = db.templates.find(function (x) { return x.id === p.id; }); if (tp) tp.isi = p.isi; save(db); return { ok: true, data: { ok: true } }; }
      case 'wa.markSent': { var an = db.antrian.find(function (x) { return x.id === p.id; }); if (an) an.status = 'Terkirim'; save(db); return { ok: true, data: { ok: true } }; }
      case 'wa.blast': {
        var targets = db.crm.filter(function (k) { return k.opt_out !== 'YA'; });
        db.blasts.push({ id: uid('BLW'), judul: p.judul, pesan: p.pesan, sasaran: p.segmen || 'semua', total: targets.length, terkirim: 0, status: 'Berjalan', dibuat_oleh: me.nama, tanggal: now() });
        targets.forEach(function (k) { db.antrian.push({ id: uid('ANT'), kanal: 'WA', tujuan: '62' + k.no_wa.slice(1), nama_penerima: k.nama, pesan: p.pesan.replace('{nama}', k.nama), event: 'BLAST', status: 'Antri', dibuat_pada: now() }); });
        save(db); return { ok: true, data: { total: targets.length } };
      }
      case 'crm.list': return { ok: true, data: { kontak: db.crm, interaksi: db.interaksi } };
      case 'crm.sync': return { ok: true, data: { inserted: 0, updated: db.crm.length } };
      case 'crm.update': { var ck = db.crm.find(function (x) { return x.id === p.id; }); if (ck) { ck.tag = p.tag; ck.opt_out = p.opt_out ? 'YA' : 'TIDAK'; ck.catatan = p.catatan; } save(db); return { ok: true, data: { ok: true } }; }
      case 'master.all': return { ok: true, data: { kategori: db.kategori, tindakan: db.tindakan, paket_ortho: db.paket_ortho, acuan: [] } };
      case 'master.tindakanSave': {
        if (p.id) { var it = db.tindakan.find(function (x) { return x.id === p.id; }); if (it) Object.assign(it, p, { tarif: Number(p.tarif) }); }
        else db.tindakan.push(Object.assign({ id: uid('TND'), aktif: 'TRUE' }, p, { tarif: Number(p.tarif) }));
        save(db); return { ok: true, data: { ok: true } };
      }
      case 'master.tindakanDelete': { db.tindakan = db.tindakan.filter(function (x) { return x.id !== p.id; }); save(db); return { ok: true, data: { dihapus: true } }; }
      case 'master.paketSave': { db.paket_ortho.push(Object.assign({ id: uid('PKT'), aktif: 'TRUE' }, p)); save(db); return { ok: true, data: { ok: true } }; }
      case 'dokter.list': return { ok: true, data: db.dokter };
      case 'dokter.save': {
        if (p.id) { var dk = db.dokter.find(function (x) { return x.id === p.id; }); if (dk) Object.assign(dk, p, { foto_url: p.foto_base64 || dk.foto_url }); }
        else db.dokter.push(Object.assign({ id: uid('DOK'), aktif: true, foto_url: p.foto_base64 || '' }, p));
        save(db); return { ok: true, data: { ok: true } };
      }
      case 'dokter.delete': {
        db.dokter = db.dokter.filter(function (x) { return x.id !== p.id; });
        save(db); return { ok: true, data: { id: p.id, dihapus: true } };
      }
      case 'klinik.profil': return { ok: true, data: db.branding };
      case 'klinik.save': { Object.assign(db.branding, p); if (p.logo_base64) db.branding.LOGO_URL = p.logo_base64; save(db); return { ok: true, data: db.branding }; }
      case 'user.list': return { ok: true, data: db.users };
      case 'user.save': { db.users.push(Object.assign({ id: uid('USR'), aktif: true }, p)); save(db); return { ok: true, data: { ok: true } }; }
      case 'user.delete': {
        db.users = db.users.filter(function (x) { return x.id !== p.id; });
        save(db); return { ok: true, data: { id: p.id, dihapus: true } };
      }
      case 'rahasia.list': return { ok: true, data: db.rahasia };
      case 'rahasia.save': {
        Object.keys(p).forEach(function (k) { if (db.rahasia[k] && p[k]) { db.rahasia[k].ada = p[k] !== '__HAPUS__'; db.rahasia[k].nilai = p[k] === '__HAPUS__' ? '' : (db.rahasia[k].kritis ? '••••••' + p[k].slice(-3) : p[k]); } });
        save(db); return { ok: true, data: { ok: true } };
      }
      case 'migrasi.run': return { ok: true, data: { dry_run: p.dry_run !== false, laporan: [{ sheet: 'Pasien', status: p.dry_run !== false ? 'Pindai (Dry-Run)' : 'Tersinkron', inserted: 12, updated: 2, skipped: 4 }, { sheet: 'Jadwal', status: p.dry_run !== false ? 'Pindai (Dry-Run)' : 'Tersinkron', inserted: 28, updated: 0, skipped: 0 }] } };
      case 'audit.list': return { ok: true, data: db.audit };
      default: return { ok: true, data: {} };
    }
  }

  window.DemoAPI = {
    handle: function (req) {
      var t0 = performance.now();
      return new Promise(function (resolve) {
        setTimeout(function () {
          var res;
          if (req.action === 'batch') {
            res = { ok: true, data: (req.payload.calls || []).map(function (c) { return execOne(c.action, c.payload, req.token); }) };
          } else {
            var ses = req.payload && req.payload._sesudah;
            res = execOne(req.action, req.payload, req.token);
            if (res.ok && ses) {
              var tok = (res.data && res.data.token) || req.token;
              res.sesudah = ses.map(function (c) { return execOne(c[0], c[1], tok); });
            }
          }
          res.ms = Math.max(8, Math.round(performance.now() - t0));
          res.v = '1.0.0-demo';
          resolve(res);
        }, 18);
      });
    }
  };
})();
