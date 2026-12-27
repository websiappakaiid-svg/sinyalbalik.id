// Testi dari admin: foto terbaru di landing page, semua foto di /testimoni, dan penampil fotonya.
(function () {
  var LINK_TT = 'https://www.tiktok.com/@sinyalbalik.id', ALT = 'Screenshot chat pelanggan SinyalBalik.id';
  var angka = function (n) { return n.toLocaleString('id-ID'); };
  function el(tag, attr, isi) {
    var e = document.createElement(tag);
    for (var k in attr || {}) if (attr[k] != null) e.setAttribute(k, attr[k]);
    [].concat(isi == null ? [] : isi).forEach(function (x) { e.append(x); });
    return e;
  }

  // ---- penampil foto ----
  var dlg, daftar = [], ke = 0;
  function tampil(i) {
    ke = (i + daftar.length) % daftar.length;
    var t = daftar[ke], img = dlg.querySelector('img');
    img.width = t.w; img.height = t.h; img.src = t.foto;
    dlg.querySelector('.lihat-no').textContent = (ke + 1) + ' dari ' + daftar.length;
    [ke + 1, ke - 1].forEach(function (n) { new Image().src = daftar[(n + daftar.length) % daftar.length].foto; });
  }
  function buatPenampil() {
    dlg = el('dialog', { class: 'lihat', 'aria-label': 'Foto testi' });
    var ik = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    dlg.innerHTML = '<div class="lihat-atas"><button type="button" data-x aria-label="Tutup">' + ik('M5 5l14 14M19 5L5 19') + '</button></div>' +
      '<div class="lihat-foto"><img alt="' + ALT + '"></div>' +
      '<div class="lihat-bawah"><button type="button" data-n="-1" aria-label="Testi sebelumnya">' + ik('M15 5l-7 7 7 7') + '</button><span class="lihat-no" aria-live="polite"></span><button type="button" data-n="1" aria-label="Testi berikutnya">' + ik('M9 5l7 7-7 7') + '</button></div>';
    document.body.append(dlg);
    dlg.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b && b.dataset.n) tampil(ke + +b.dataset.n);
      else if (b || e.target.classList.contains('lihat-foto')) dlg.close();
    });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') tampil(ke + 1); if (e.key === 'ArrowLeft') tampil(ke - 1); });
    dlg.addEventListener('close', function () { document.body.style.overflow = ''; });
    var x0 = null, f = dlg.querySelector('.lihat-foto');
    f.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    f.addEventListener('touchend', function (e) { if (x0 == null) return; var d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 45) tampil(ke + (d < 0 ? 1 : -1)); });
  }
  function buka(items, i) {
    if (!dlg) buatPenampil();
    daftar = items; tampil(i); document.body.style.overflow = 'hidden'; dlg.showModal();
  }

  function kartu(items, i) {
    var t = items[i];
    var b = el('button', { type: 'button', class: 't-foto', 'aria-label': 'Perbesar foto testi ' + (i + 1) },
      el('img', { src: t.foto, alt: ALT, width: t.w, height: t.h, loading: 'lazy', decoding: 'async' }));
    b.addEventListener('click', function () { buka(items, i); });
    return el('figure', { class: 't-kartu' }, t.baru ? [b, el('span', { class: 't-baru' }, 'Baru')] : b);
  }

  function pesan(teks, ulang) {
    var p = el('div', { class: 't-pesan', role: 'status' }, el('p', null, teks));
    if (ulang) { var b = el('button', { type: 'button', class: 'btn btn-ghost' }, 'Coba lagi'); b.addEventListener('click', ulang); p.append(b); }
    p.append(el('a', { class: 'btn btn-ghost', href: LINK_TT, target: '_blank', rel: 'noopener' }, 'Lihat di TikTok'));
    return p;
  }

  function ambil() {
    return fetch('/api/testi').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function semua(sel, f) { document.querySelectorAll(sel).forEach(f); }
  function isiAngka(d) {
    semua('[data-t="berhasil"]', function (e) { e.textContent = angka(d.berhasil); });
    semua('[data-t="berhasil-teks"]', function (e) { if (d.berhasil) e.textContent = angka(d.berhasil) + ' iPhone udah nyala lagi'; });
    semua('[data-t="semua"]', function (e) { e.textContent = d.total ? 'Lihat semua ' + angka(d.total) + ' testi' : 'Lihat semua testi'; });
    semua('[data-t="jempolan"] img', function (e, i) { if (d.items[i]) e.src = d.items[i].foto; });
    semua('[data-t-ada]', function (e) { e.hidden = !d.berhasil; });
  }

  // wadah: tempat fotonya. isi(d) ngembaliin daftar elemen yang mau dipajang.
  function muat(wadah, isi) {
    ambil().then(function (d) {
      isiAngka(d);
      wadah.classList.toggle('kosong', !d.items.length);
      wadah.replaceChildren.apply(wadah, d.items.length ? isi(d) : [pesan('Belum ada testi yang dipajang di sini. Sementara, lihat videonya di TikTok.')]);
    }).catch(function () {
      wadah.classList.add('kosong');
      semua('[data-t-ada]', function (e) { e.hidden = true; });
      wadah.replaceChildren(pesan('Testinya gagal dimuat, kayaknya koneksi lagi putus-putus.', function () { muat(wadah, isi); }));
    });
  }

  // ---- landing page: 8 terbaru ----
  var strip = document.getElementById('strip');
  if (strip) muat(strip, function (d) { var b = d.items.slice(0, 8); return b.map(function (_, i) { return kartu(b, i); }); });

  // ---- /testimoni: semuanya, 24 sekali tampil ----
  var galeri = document.getElementById('galeri'), PER = 24;
  if (galeri) muat(galeri, function (d) {
    var i = 0, lagi = document.getElementById('lagi');
    function ambilBagian() {
      var k = [];
      for (var s = Math.min(i + PER, d.items.length); i < s; i++) k.push(kartu(d.items, i));
      lagi.hidden = i >= d.items.length;
      lagi.textContent = 'Tampilkan lagi (sisa ' + angka(d.items.length - i) + ')';
      return k;
    }
    lagi.onclick = function () { galeri.append.apply(galeri, ambilBagian()); };
    return ambilBagian();
  });
})();
