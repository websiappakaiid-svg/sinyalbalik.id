// Login admin: satu password dari env ADMIN_PASSWORD, sesinya cookie bertanda tangan (7 hari).
import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto';

const NAMA = 'sb_admin';
const UMUR = 7 * 24 * 3600;
const MAKS_SALAH = 5;
const KUNCI_DETIK = 60;

let kunci;
function ambilKunci() {
  // Ganti password = semua sesi lama otomatis keluar.
  return (kunci ??= scryptSync(process.env.ADMIN_PASSWORD, 'sinyalbalik-admin-v1', 32));
}
const ttd = (isi) => createHmac('sha256', ambilKunci()).update(isi).digest('base64url');
const sama = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export const adaPassword = () => !!process.env.ADMIN_PASSWORD;

const salah = new Map();
export function cobaMasuk(ip, password) {
  const kini = Date.now();
  const s = salah.get(ip);
  if (s && s.sampai > kini) return { ok: false, tunggu: Math.ceil((s.sampai - kini) / 1000) };
  if (typeof password === 'string' && password.length <= 200 && sama(password, process.env.ADMIN_PASSWORD)) {
    salah.delete(ip);
    return { ok: true };
  }
  const n = (s?.n ?? 0) + 1;
  salah.set(ip, { n: n >= MAKS_SALAH ? 0 : n, sampai: n >= MAKS_SALAH ? kini + KUNCI_DETIK * 1000 : 0 });
  if (salah.size > 5000) salah.clear();
  return { ok: false, tunggu: n >= MAKS_SALAH ? KUNCI_DETIK : 0 };
}

const aman = (req) => ((req.headers.get('x-forwarded-proto') || new URL(req.url).protocol).startsWith('https') ? '; Secure' : '');
export function cookieMasuk(req) {
  const isi = String(Math.floor(Date.now() / 1000) + UMUR);
  return `${NAMA}=${isi}.${ttd(isi)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${UMUR}${aman(req)}`;
}
export const cookieKeluar = (req) => `${NAMA}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${aman(req)}`;

export function sudahMasuk(req) {
  if (!adaPassword()) return false;
  const m = /(?:^|;\s*)sb_admin=(\d{1,12})\.([\w-]{43})(?:;|$)/.exec(req.headers.get('cookie') || '');
  return !!m && Number(m[1]) > Date.now() / 1000 && sama(m[2], ttd(m[1]));
}
