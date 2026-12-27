// Tempat simpan testi. Di Vercel: Vercel Blob. Di laptop: folder .data (gak ikut ke GitHub).
//
// Daftar testi disimpan sebagai file JSON baru tiap ada perubahan (data/testi-<waktu>-<acak>.json),
// jadi gak pernah kebaca versi lama dari cache, dan 5 versi terakhir tetap ada buat cadangan.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { put, list, del } from '@vercel/blob';
import { BENIH } from './benih.js';

const ONLINE = !!process.env.VERCEL;
const LOKAL = path.resolve(process.env.DATA_LOKAL || '.data');
const AWALAN = 'data/testi-';
const SIMPAN_VERSI = 5;

// Yang terakhir diupload paling depan
export const urut = (a, b) => (a.dibuat < b.dibuat ? 1 : a.dibuat > b.dibuat ? -1 : 0);

export const siap = () => !ONLINE || !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

async function versiOnline() {
  const { blobs } = await list({ prefix: AWALAN });
  return blobs.sort((a, b) => (a.pathname < b.pathname ? 1 : -1));
}

export async function baca() {
  if (!ONLINE) {
    try { return JSON.parse(await readFile(path.join(LOKAL, 'testi.json'), 'utf8')); }
    catch (e) { if (e.code === 'ENOENT') return structuredClone(BENIH); throw e; }
  }
  if (!siap()) return structuredClone(BENIH);
  const [terbaru] = await versiOnline();
  if (!terbaru) return structuredClone(BENIH);
  const r = await fetch(terbaru.url);
  if (!r.ok) throw new Error('Data testi gagal dibaca: ' + r.status);
  return r.json();
}

export async function tulis(daftar) {
  const isi = JSON.stringify(daftar);
  if (!ONLINE) {
    await mkdir(LOKAL, { recursive: true });
    await writeFile(path.join(LOKAL, 'testi.json'), isi);
    return;
  }
  const lama = await versiOnline();
  // Waktu dibikin selalu lebih baru dari versi terakhir, biar urutannya gak kebalik kalau jam server beda tipis.
  const terakhir = Number(lama[0]?.pathname.slice(AWALAN.length).split('-')[0]) || 0;
  const waktu = String(Math.max(Date.now(), terakhir + 1)).padStart(15, '0');
  await put(`${AWALAN}${waktu}.json`, isi, { access: 'public', addRandomSuffix: true, contentType: 'application/json' });
  const buang = lama.slice(SIMPAN_VERSI - 1).map((b) => b.url);
  if (buang.length) await del(buang).catch(() => {});
}

const AKHIRAN = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

export async function simpanFoto(bytes, tipe) {
  const nama = `${randomUUID()}.${AKHIRAN[tipe]}`;
  if (!ONLINE) {
    await mkdir(path.join(LOKAL, 'foto'), { recursive: true });
    await writeFile(path.join(LOKAL, 'foto', nama), bytes);
    return '/_lokal/' + nama;
  }
  const { url } = await put('foto/' + nama, Buffer.from(bytes), { access: 'public', contentType: tipe, cacheControlMaxAge: 31536000 });
  return url;
}

// Cuma foto hasil upload admin yang boleh dipakai atau dihapus, bukan alamat sembarangan.
const polaLokal = /^\/_lokal\/[0-9a-f-]{36}\.(webp|jpg|png)$/;
export function fotoSah(url) {
  if (!ONLINE) return polaLokal.test(url);
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname.endsWith('.public.blob.vercel-storage.com') && /^\/foto\/[0-9a-f-]{36}\.(webp|jpg|png)$/.test(u.pathname);
  } catch { return false; }
}

export async function hapusFoto(urls) {
  const sah = urls.filter(fotoSah);
  if (!sah.length) return;
  if (ONLINE) return del(sah);
  await Promise.all(sah.map((u) => unlink(path.join(LOKAL, 'foto', path.basename(u))).catch(() => {})));
}

export const bacaFotoLokal = (nama) => readFile(path.join(LOKAL, 'foto', path.basename(nama)));
