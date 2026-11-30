/* =========================================================
   KOMIK ULANG TAHUN — script
   ========================================================= */
(function () {
  'use strict';

  var TOTAL = 4;
  var current = 0;
  var wantMusic = false;       // true = user ingin musik menyala
  var confettiShown = false;

  var $ = function (id) { return document.getElementById(id); };
  var pages = document.querySelectorAll('.halaman');
  var dots = document.querySelectorAll('#dotsNav button');
  var stage = $('stage');
  var splash = $('splash');
  var btnPrev = $('btnPrev');
  var btnNext = $('btnNext');
  var btnMusic = $('btnMusic');
  var chapterTop = $('chapterTop');
  var bgm = $('bgm');
  var lightbox = $('lightbox');
  var lightboxImg = $('lightboxImg');

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- NAVIGASI HALAMAN ---------- */
  function goPage(n) {
    current = Math.max(0, Math.min(TOTAL - 1, n));

    pages.forEach(function (p, i) { p.classList.toggle('active', i === current); });
    dots.forEach(function (d, i) {
      d.classList.toggle('on', i === current);
      if (i === current) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });

    btnPrev.disabled = current === 0;
    btnNext.disabled = current === TOTAL - 1;
    btnNext.textContent = current === TOTAL - 1 ? 'SELESAI ♥' : 'LANJUT →';
    chapterTop.textContent = 'Chapter 0' + (current + 1) + ' / 0' + TOTAL;
    stage.scrollTop = 0;


    // ANIMASI PEMBANGUNAN KUE
var birthdayCake = $('birthdayCake');

if (birthdayCake) {
  birthdayCake.classList.remove('build-start');

  if (current === TOTAL - 1) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        birthdayCake.classList.add('build-start');
      });
    });
  }
}

    if (current === TOTAL - 1 && !confettiShown) {
      confettiShown = true;
      setTimeout(launchConfetti, 350);
    }
  }
  function nextPage() { if (current < TOTAL - 1) goPage(current + 1); }
  function prevPage() { if (current > 0) goPage(current - 1); }

  btnNext.addEventListener('click', nextPage);
  btnPrev.addEventListener('click', prevPage);
  dots.forEach(function (d, i) { d.addEventListener('click', function () { goPage(i); }); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') nextPage();
    else if (e.key === 'ArrowLeft') prevPage();
    else if (e.key === 'Escape') closeLightbox();
  });

  /* Geser kiri/kanan di HP */
  var tx = 0, ty = 0, tracking = false;
  stage.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { tracking = false; return; }
    tx = e.touches[0].clientX; ty = e.touches[0].clientY; tracking = true;
  }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (!tracking || !lightbox.hidden || !splash.classList.contains('gone')) return;
    tracking = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - tx, dy = t.clientY - ty;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) nextPage(); else prevPage();
    }
  }, { passive: true });

  /* ---------- FOTO (placeholder otomatis hilang kalau foto ada) ---------- */
  function markLoaded(img) {
    img.classList.add('loaded');
    var holder = img.closest('.frame') || img.closest('.cake-circle');
    if (holder) holder.classList.add('has-photo');
  }
  document.querySelectorAll('img[data-photo]').forEach(function (img) {
    if (img.complete && img.naturalWidth > 0) markLoaded(img);
    else img.addEventListener('load', function () { markLoaded(img); });
    // kalau error: biarkan tersembunyi, placeholder tetap tampil
  });

  /* ---------- LIGHTBOX ---------- */
  function openLightbox(img) {
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt;
    lightbox.hidden = false;
  }
  function closeLightbox() { lightbox.hidden = true; lightboxImg.removeAttribute('src'); }
  document.querySelectorAll('img[data-zoom]').forEach(function (img) {
    img.addEventListener('click', function () { if (img.classList.contains('loaded')) openLightbox(img); });
  });
  $('lightboxClose').addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', function (e) { if (e.target === lightbox) closeLightbox(); });

  /* ---------- MUSIK ----------
     iPhone/Safari TIDAK mengizinkan audio autoplay tanpa sentuhan user.
     Solusinya: layar splash "BUKA KOMIK" — tap pertama itu yang menyalakan lagu. */
  function setMusicUI(playing) {
    btnMusic.textContent = playing ? '🔊' : '🔇';
    btnMusic.classList.toggle('playing', playing);
    btnMusic.setAttribute('aria-pressed', playing ? 'true' : 'false');
  }
  function playMusic() {
    wantMusic = true;
    var p = bgm.play();
    if (p && typeof p.catch === 'function') p.catch(function () { setMusicUI(false); });
  }
  function pauseMusic() { wantMusic = false; bgm.pause(); }

  bgm.volume = 0.8;
  bgm.addEventListener('play', function () { setMusicUI(true); });
  bgm.addEventListener('pause', function () { setMusicUI(false); });
  bgm.addEventListener('error', function () { btnMusic.hidden = true; });   // file lagu belum ada

  btnMusic.addEventListener('click', function () {
    if (bgm.paused) playMusic(); else pauseMusic();
  });

  // Pause saat tab/app di background, lanjut lagi saat kembali (kalau user memang ingin musik)
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) bgm.pause();
    else if (wantMusic) bgm.play().catch(function () {});
  });

  /* ---------- SPLASH ---------- */
  $('btnOpen').addEventListener('click', function () {
    playMusic();                       // harus dipanggil langsung di dalam event sentuhan (syarat iOS)
    splash.classList.add('gone');
    setTimeout(launchConfetti, 250);
    setTimeout(function () { splash.hidden = true; }, 600);
  });

  /* ---------- CONFETTI ---------- */
  var canvas = $('confetti');
  var ctx = canvas.getContext ? canvas.getContext('2d') : null;
  var COLORS = ['#FFD500', '#FF2D55', '#7C4DFF', '#1E9BE6', '#FF9A00', '#ffffff'];
  var running = false;

  function launchConfetti() {
    if (!ctx || reduceMotion || running) return;
    running = true;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var parts = [];
    for (var i = 0; i < 110; i++) {
      parts.push({
        x: w / 2 + (Math.random() - 0.5) * 60,
        y: h * 0.6,
        vx: (Math.random() - 0.5) * 12,
        vy: -(Math.random() * 12 + 6),
        s: Math.random() * 6 + 5,
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.4,
        c: COLORS[(Math.random() * COLORS.length) | 0]
      });
    }
    var start = performance.now();
    (function frame(now) {
      var t = now - start;
      ctx.clearRect(0, 0, w, h);
      parts.forEach(function (p) {
        p.vy += 0.28; p.vx *= 0.992;
        p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      });
      if (t < 3200) requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, w, h); running = false; }
    })(start);
  }
  $('btnConfetti').addEventListener('click', launchConfetti);

  /* ---------- MULAI ---------- */
  goPage(0);
})();

