// Server lokal buat ngetes sebelum live: node dev.mjs  ->  http://localhost:5173
import http from 'node:http';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const AKAR = import.meta.dirname;
process.chdir(AKAR);
delete process.env.VERCEL;
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const PORT = Number(process.env.PORT) || 5173;

const TIPE = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', ico: 'image/x-icon', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', xml: 'application/xml' };
const { bacaFotoLokal } = await import('./api/_lib/gudang.js');

async function api(nama, req, res) {
  const berkas = path.join(AKAR, 'api', nama + '.js');
  if (!/^[a-z-]+$/.test(nama) || !existsSync(berkas)) return kirim(res, 404, 'Gak ketemu');
  const isi = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(await req.toArray());
  const { default: h } = await import(pathToFileURL(berkas));
  const r = await h.fetch(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: req.headers, body: isi }));
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
}

function kirim(res, status, isi, tipe = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': tipe, 'Cache-Control': 'no-store' });
  res.end(isi);
}

http.createServer(async (req, res) => {
  try {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.startsWith('/api/')) return await api(p.slice(5), req, res);
    if (p.startsWith('/_lokal/')) return kirim(res, 200, await bacaFotoLokal(p), TIPE[p.split('.').pop()]);
    // Jangan pernah kasih lihat file rahasia / sumber server
    if (/(^|\/)\.|^\/(node_modules|api)(\/|$)/.test(p)) return kirim(res, 404, 'Gak ketemu');
    let f = path.join(AKAR, p);
    if (f !== AKAR && !f.startsWith(AKAR + path.sep)) return kirim(res, 404, 'Gak ketemu');
    if ((await stat(f).catch(() => null))?.isDirectory()) f = path.join(f, 'index.html');
    else if (!path.extname(f)) f += '.html';
    kirim(res, 200, await readFile(f), TIPE[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream');
  } catch (e) {
    if (e.code === 'ENOENT') return kirim(res, 404, 'Gak ketemu');
    console.error(e);
    kirim(res, 500, 'Server lokal error, cek terminal');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Jalan di http://localhost:${PORT}`));
