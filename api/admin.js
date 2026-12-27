// Semua urusan admin testi: /api/admin?aksi=...
import { randomUUID } from 'node:crypto';
import { dangerouslyDeleteByTag } from '@vercel/functions';
import { baca, tulis, simpanFoto, hapusFoto, fotoSah, siap, urut } from './_lib/gudang.js';
import { adaPassword, cobaMasuk, cookieKeluar, cookieMasuk, sudahMasuk } from './_lib/masuk.js';

const MAKS_FOTO = 4 * 1024 * 1024;
const MAKS_SEKALI = 200;

class Tolak extends Error { constructor(status, pesan) { super(pesan); this.status = status; } }
const json = (isi, status = 200, headers = {}) => Response.json(isi, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

function tipeFoto(b) {
  const s = (a, z) => String.fromCharCode(...b.subarray(a, z));
  if (s(0, 4) === 'RIFF' && s(8, 12) === 'WEBP') return 'image/webp';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (s(1, 4) === 'PNG' && b[0] === 0x89) return 'image/png';
  return null;
}

async function badan(req) {
  try { return await req.json(); } catch { throw new Tolak(400, 'Data yang dikirim gak kebaca'); }
}

async function simpan(daftar) {
  await tulis(daftar);
  if (!process.env.VERCEL) return;
  try { await dangerouslyDeleteByTag('testi'); } catch (e) { console.error('Cache testi gagal dibersihkan', e); }
}

const aksi = {
  async daftar() {
    return json({ items: (await baca()).sort(urut) });
  },

  async foto(req) {
    if (Number(req.headers.get('content-length')) > MAKS_FOTO) throw new Tolak(413, 'Fotonya kegedean (maks. 4 MB)');
    const b = new Uint8Array(await req.arrayBuffer());
    if (b.length > MAKS_FOTO) throw new Tolak(413, 'Fotonya kegedean (maks. 4 MB)');
    const tipe = tipeFoto(b);
    if (!tipe) throw new Tolak(415, 'File ini bukan foto JPG, PNG, atau WebP');
    return json({ foto: await simpanFoto(b, tipe) }, 201);
  },

  async tambah(req) {
    const { items } = await badan(req);
    if (!Array.isArray(items) || !items.length || items.length > MAKS_SEKALI) throw new Tolak(400, `Sekali simpan 1 sampai ${MAKS_SEKALI} testi`);
    const kini = Date.now();
    const baru = items.map((x, i) => {
      if (!fotoSah(x.foto)) throw new Tolak(400, 'Alamat fotonya gak dikenal');
      const uk = (n) => (Number.isInteger(n) && n > 0 && n < 10000 ? n : null);
      if (!uk(x.w) || !uk(x.h)) throw new Tolak(400, 'Ukuran foto gak valid');
      return {
        id: randomUUID(), foto: x.foto, w: x.w, h: x.h, jumlah: 1, tampil: true,
        dibuat: new Date(kini - i).toISOString(), hash: /^[0-9a-f]{16}$/.test(x.hash) ? x.hash : '',
      };
    });
    await simpan([...baru, ...(await baca())]);
    return json({ items: baru }, 201);
  },

  async ubah(req) {
    const { id, tampil } = await badan(req);
    if (typeof tampil !== 'boolean') throw new Tolak(400, 'Data yang dikirim gak lengkap');
    const daftar = await baca();
    const t = daftar.find((d) => d.id === id);
    if (!t) throw new Tolak(404, 'Testi ini udah gak ada, muat ulang halamannya');
    t.tampil = tampil;
    await simpan(daftar);
    return json({ item: t });
  },

  async hapus(req) {
    const { ids } = await badan(req);
    if (!Array.isArray(ids) || !ids.length) throw new Tolak(400, 'Belum ada testi yang dipilih');
    const buang = new Set(ids);
    const daftar = await baca();
    const kena = daftar.filter((t) => buang.has(t.id));
    await simpan(daftar.filter((t) => !buang.has(t.id)));
    await hapusFoto(kena.map((t) => t.foto)).catch((e) => console.error('Foto gagal dihapus', e));
    return json({ dihapus: kena.length });
  },
};

export default {
  async fetch(req) {
    try {
      const nama = new URL(req.url).searchParams.get('aksi');
      if (!adaPassword()) throw new Tolak(503, 'ADMIN_PASSWORD belum diisi di pengaturan server');
      if (req.method !== 'GET') {
        // Tolak kiriman dari website lain
        const asal = req.headers.get('origin');
        const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
        if (!asal || new URL(asal).host !== host) throw new Tolak(403, 'Permintaan ditolak');
        if (req.method !== 'POST') throw new Tolak(405, 'Metode gak didukung');
      }

      if (nama === 'masuk' && req.method === 'POST') {
        const ip = req.headers.get('x-real-ip') || 'lokal';
        const { password } = await badan(req);
        const h = cobaMasuk(ip, password);
        if (h.ok) return json({ ok: true }, 200, { 'Set-Cookie': cookieMasuk(req) });
        await new Promise((r) => setTimeout(r, 500));
        throw h.tunggu ? new Tolak(429, `Kebanyakan salah. Coba lagi ${h.tunggu} detik lagi`) : new Tolak(401, 'Password salah');
      }
      if (nama === 'keluar' && req.method === 'POST') return json({ ok: true }, 200, { 'Set-Cookie': cookieKeluar(req) });

      if (!sudahMasuk(req)) throw new Tolak(401, 'Masuk dulu');
      if (!siap()) throw new Tolak(503, 'Penyimpanan (Vercel Blob) belum disambungkan ke project ini');
      if (!Object.hasOwn(aksi, nama) || (nama === 'daftar') !== (req.method === 'GET')) throw new Tolak(404, 'Aksi gak dikenal');
      return await aksi[nama](req);
    } catch (e) {
      if (e instanceof Tolak) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Server lagi bermasalah, coba lagi sebentar' }, 500);
    }
  },
};
