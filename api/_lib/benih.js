// Testi awal (yang dulu ditulis manual di landing page). Dipakai selama belum ada data yang disimpan dari admin.
// jumlah = dihitung berapa iPhone. Upload baru selalu 1, bukti bayar (testi-08) 0.
const b = (n, jumlah) => ({
  id: 'awal-0' + n, foto: `/testi-0${n}.webp`, w: 720, h: 1558,
  jumlah, tampil: true, dibuat: `2026-11-21T00:00:0${9 - n}.000Z`, hash: '',
});
export const BENIH = [b(1, 1), b(2, 1), b(3, 1), b(4, 1), b(5, 1), b(6, 1), b(7, 1), b(8, 0)];
