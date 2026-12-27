// Daftar testi buat pengunjung: GET /api/testi
import { baca, urut } from './_lib/gudang.js';

const SEMINGGU = 7 * 86400000;

export default {
  async fetch(req) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
    try {
      const items = (await baca()).filter((t) => t.tampil).sort(urut);
      return Response.json({
        berhasil: items.reduce((n, t) => n + t.jumlah, 0),
        total: items.length,
        items: items.map((t) => ({ foto: t.foto, w: t.w, h: t.h, baru: Date.now() - Date.parse(t.dibuat) < SEMINGGU })),
      }, {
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
