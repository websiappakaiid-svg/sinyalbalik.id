// Daftar testi buat pengunjung: GET /api/testi
import { baca } from './_lib/gudang.js';

const tgl = (t) => t.tanggal || t.dibuat.slice(0, 10);
export const urut = (a, b) => (tgl(a) === tgl(b) ? (a.dibuat < b.dibuat ? 1 : -1) : tgl(a) < tgl(b) ? 1 : -1);

export default {
  async fetch(req) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
    try {
      const items = (await baca()).filter((t) => t.tampil).sort(urut)
        .map((t) => ({ foto: t.foto, w: t.w, h: t.h, teks: t.teks, tanggal: t.tanggal, bulan: tgl(t).slice(0, 7), jumlah: t.jumlah }));
      const berhasil = items.reduce((n, t) => n + t.jumlah, 0);
      return Response.json({ berhasil, total: items.length, items }, {
        headers: {
          'Cache-Control': 'public, max-age=0, must-revalidate',
          // Disimpan di CDN 6 jam, tapi langsung dibuang begitu admin nyimpen perubahan (lihat admin.js).
          'Vercel-CDN-Cache-Control': 'public, max-age=21600',
          'Vercel-Cache-Tag': 'testi',
        },
      });
    } catch (e) {
      console.error(e);
      return Response.json({ error: 'Testi lagi gak bisa dimuat' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
  },
};
