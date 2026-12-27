// Testi awal (yang dulu ditulis manual di landing page). Dipakai selama belum ada data yang disimpan dari admin.
// jumlah = berapa iPhone yang berhasil di chat itu. Bukti bayar = 0, jadi gak ikut dihitung.
const b = (n, tanggal, jumlah, teks) => ({
  id: 'awal-0' + n, foto: `/testi-0${n}.webp`, w: 720, h: 1558,
  teks, tanggal, jumlah, tampil: true, dibuat: `2026-11-21T00:00:0${9 - n}.000Z`, hash: '',
});
export const BENIH = [
  b(1, '', 1, 'Diproses 10.41, beres 10.43. Jam 10.46 pelanggan bales "udah ada jaringannya"'),
  b(2, '', 1, 'Diproses 14.24, kelar 15.39'),
  b(3, '2026-11-14', 1, '5G nyala, garansi 3 bulan'),
  b(4, '2026-10-21', 1, 'Sinyal muncul, langsung dicek pelanggan'),
  b(5, '2026-11-03', 1, 'IMEI dikirim 21.58, jam 22.02 udah bisa dipakai'),
  b(6, '2026-10-31', 1, 'Konter HP yang udah langganan'),
  b(7, '2026-10-01', 1, 'Konter HP, nemu kami dari Google'),
  b(8, '2026-08-21', 0, 'Bukti bayar QRIS a.n. sinyalbalik.id'),
];
