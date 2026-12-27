// Testi dari admin: strip "terbaru" di landing page, galeri di /testimoni, dan penampil fotonya.
(function () {
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var LINK_TT = 'https://www.tiktok.com/@sinyalbalik.id';
  var angka = function (n) { return n.toLocaleString('id-ID'); };
  function el(tag, attr, isi) {
    var e = document.createElement(tag);
    for (var k in attr || {}) if (attr[k] != null) e.setAttribute(k, attr[k]);
    [].concat(isi == null ? [] : isi).forEach(function (x) { e.append(x); });
    return e;
  }
  function tanggal(t) { var p = t.split('-'); return +p[2] + ' ' + BLN[p[1] - 1] + ' ' + p[0]; }
  function namaBulan(b) { var p = b.split('-'); return BULAN[p[1] - 1] + ' ' + p[0]; }
  function meta(t) { return [t.tanggal && tanggal(t.tanggal), t.jumlah > 1 && angka(t.jumlah) + ' iPhone'].filter(Boolean).join(' · '); }
  function alt(t) { return 'Screenshot chat pelanggan' + (t.teks ? ': ' + t.teks : ''); }

  // ---- penampil foto ----
  var dlg, daftar = [], ke = 0;
  function tampil(i) {
    ke = (i + daftar.length) % daftar.length;
    var t = daftar[ke], img = dlg.querySelector('img');
    img.width = t.w; img.height = t.h; img.src = t.foto; img.alt = alt(t);
    dlg.querySelector('.lihat-no').textContent = (ke + 1) + ' dari ' + daftar.length;
    var p = dlg.querySelector('p'); p.textContent = t.teks || 'Chat pelanggan';
    if (meta(t)) p.append(el('small', null, meta(t)));
    [ke + 1, ke - 1].forEach(function (n) { new Image().src = daftar[(n + daftar.length) % daftar.length].foto; });
  }
  function buatPenampil() {
    dlg = el('dialog', { class: 'lihat', 'aria-label': 'Foto testi' });
    var ik = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    dlg.innerHTML = '<div class="lihat-atas"><span class="lihat-no"></span><button type="button" data-x aria-label="Tutup">' + ik('M5 5l14 14M19 5L5 19') + '</button></div>' +
      '<div class="lihat-foto"><img alt=""></div>' +
      '<div class="lihat-bawah"><button type="button" data-n="-1" aria-label="Testi sebelumnya">' + ik('M15 5l-7 7 7 7') + '</button><p aria-live="polite"></p><button type="button" data-n="1" aria-label="Testi berikutnya">' + ik('M9 5l7 7-7 7') + '</button></div>';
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
    var b = el('button', { type: 'button', class: 't-foto', 'aria-label': 'Perbesar testi: ' + (t.teks || 'chat pelanggan') },
      el('img', { src: t.foto, alt: alt(t), width: t.w, height: t.h, loading: 'lazy', decoding: 'async' }));
    b.addEventListener('click', function () { buka(items, i); });
    var cap = el('figcaption', null, t.teks || 'Chat pelanggan');
    if (meta(t)) cap.append(el('span', { class: 't-meta' }, meta(t)));
    return el('figure', { class: 't-kartu' }, [b, cap]);
  }

  function pesan(teks, ulang) {
    var p = el('div', { class: 't-pesan', role: 'status' }, el('p', null, teks));
    if (ulang) { var b = el('button', { type: 'button', class: 'btn btn-ghost' }, 'Coba lagi'); b.addEventListener('click', ulang); p.append(b, ' '); }
    p.append(el('a', { class: 'btn btn-ghost', href: LINK_TT, target: '_blank', rel: 'noopener' }, 'Lihat di TikTok'));
    return p;
  }

  function ambil() {
    return fetch('/api/testi').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }

  // Angka naik sekali pas kelihatan
  function hitungNaik(e, n) {
    var diam = matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window);
    e.textContent = angka(n);
    if (diam || n < 2) return;
    new IntersectionObserver(function (en, io) {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      var t0 = performance.now(), lama = Math.min(900, 250 + n * 40);
      requestAnimationFrame(function f(t) {
        var k = Math.min(1, Math.max(0, (t - t0) / lama));
        e.textContent = angka(Math.round(n * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(f);
      });
    }, { threshold: .4 }).observe(e);
  }

  function isiAngka(d) {
    document.querySelectorAll('[data-t="berhasil"]').forEach(function (e) { hitungNaik(e, d.berhasil); });
    document.querySelectorAll('[data-t="berhasil-teks"]').forEach(function (e) { if (d.berhasil) e.textContent = angka(d.berhasil) + ' iPhone udah nyala lagi'; });
    document.querySelectorAll('[data-t="total"]').forEach(function (e) { e.textContent = angka(d.total); });
    document.querySelectorAll('[data-t="semua"]').forEach(function (e) { e.textContent = d.total ? 'Lihat semua ' + angka(d.total) + ' testi' : 'Lihat semua testi'; });
    document.querySelectorAll('[data-t="jempolan"] img').forEach(function (e, i) { if (d.items[i]) e.src = d.items[i].foto; });
    document.querySelectorAll('[data-t-ada]').forEach(function (e) { e.hidden = !d.berhasil; });
  }

  // ---- landing page ----
  var strip = document.getElementById('strip');
  function muatStrip() {
    ambil().then(function (d) {
      isiAngka(d);
      var baru = d.items.slice(0, 8);
      strip.classList.toggle('kosong', !baru.length);
      strip.replaceChildren.apply(strip, baru.length ? baru.map(function (_, i) { return kartu(baru, i); }) : [pesan('Belum ada testi yang dipajang di sini. Sementara, lihat videonya di TikTok.')]);
    }).catch(function () {
      strip.classList.add('kosong');
      document.querySelectorAll('[data-t-ada]').forEach(function (e) { e.hidden = true; });
      strip.replaceChildren(pesan('Testinya gagal dimuat, kayaknya koneksi lagi putus-putus.', muatStrip));
    });
  }
  if (strip) muatStrip();

  // ---- halaman semua testi ----
  var galeri = document.getElementById('galeri'), PER = 24;
  function muatGaleri() {
    ambil().then(function (d) {
      isiAngka(d);
      galeri.replaceChildren();
      if (!d.items.length) return galeri.replaceChildren(pesan('Belum ada testi yang dipajang di sini. Sementara, lihat videonya di TikTok.'));
      var per = {}; d.items.forEach(function (t) { per[t.bulan] = (per[t.bulan] || 0) + 1; });
      var i = 0, bulan = '', kotak;
      var lagi = el('button', { type: 'button', class: 'btn btn-ghost g-lagi' });
      function tambah() {
        for (var s = Math.min(i + PER, d.items.length); i < s; i++) {
          if (d.items[i].bulan !== bulan) {
            bulan = d.items[i].bulan; kotak = el('div', { class: 'g-kotak' });
            galeri.append(el('section', { class: 'g-bulan' }, [el('h2', null, [namaBulan(bulan), el('span', null, angka(per[bulan]) + ' testi')]), kotak]));
          }
          kotak.append(kartu(d.items, i));
        }
        lagi.textContent = 'Tampilkan lagi (sisa ' + angka(d.items.length - i) + ')';
        lagi.hidden = i >= d.items.length;
        galeri.append(lagi);
      }
      lagi.addEventListener('click', tambah);
      tambah();
    }).catch(function () {
      document.querySelectorAll('[data-t-ada]').forEach(function (e) { e.hidden = true; });
      galeri.replaceChildren(pesan('Testinya gagal dimuat, kayaknya koneksi lagi putus-putus.', muatGaleri));
    });
  }
  if (galeri) muatGaleri();
})();
