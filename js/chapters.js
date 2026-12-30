/* 02 放映室：一页一帧的无缝 3D 胶卷切换（零外部库，自研 GSAP 式指数缓动）
 * 10 个原创项目按最短有符号距离排布成环形；每帧只露出当前与极淡的邻帧，
 * 逐帧滚过 9→1 不跳切；项目档案需点开才展开，不一次摊开全部。
 */
(function () {
  'use strict';
  var D = window.SITE_DATA;
  var N = D.projects.length;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pos = 0, target = 0, activeIdx = -1, inChapter = false;
  var cells = [], strip = null, detailEl = null, counterEl = null;
  var dust = null, dctx = null, motes = [], dpr = 1, dw = 0, dh = 0;
  var raf = 0, lastNow = 0, wheelAcc = 0, wheelLock = 0;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function norm(i) { return ((i % N) + N) % N; }
  function wrapSigned(d) { return ((d + N / 2 + N) % N) - N / 2; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function dialogOpen() {
    return !document.getElementById('directory').hidden || !document.getElementById('cmdModal').hidden ||
      !document.getElementById('checkinModal').hidden || !document.getElementById('noteModal').hidden;
  }

  /* 程序化画面：仅在截图加载失败时作为降级底图 */
  function drawArt(canvas, art, seed) {
    var ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    var s = seed >>> 0, rnd = function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    ctx.fillStyle = '#171210'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,184,107,.42)'; ctx.lineWidth = 2;
    for (var n = 0; n < 6; n++) {
      ctx.beginPath(); ctx.arc(w * .5, h * .44, 18 + n * 20, 0, 6.283); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,184,107,.55)';
    for (var p = 0; p < 24; p++) ctx.fillRect(rnd() * w, rnd() * h, 4 + rnd() * 14, 2);
    ctx.font = '11px monospace'; ctx.fillStyle = 'rgba(240,225,205,.7)';
    ctx.fillText(art || 'source', 16, h - 18);
  }

  function makeCell(project, i) {
    var cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'reel-cell';
    cell.setAttribute('aria-label', '胶片 ' + pad2(i + 1) + '：' + project.name + '，' + project.stars + ' stars');
    var perfTop = document.createElement('span'); perfTop.className = 'reel-perf reel-perf-t'; perfTop.setAttribute('aria-hidden', 'true');
    var photo = document.createElement('span'); photo.className = 'reel-photo';
    var art = document.createElement('canvas'); art.width = 240; art.height = 320;
    drawArt(art, project.art, 1000 + i * 77);
    photo.appendChild(art);
    if (project.image) {
      var img = document.createElement('img');
      img.src = project.image;
      img.alt = project.name + ' 项目画面';
      img.loading = 'eager';
      img.addEventListener('load', function () { img.classList.add('is-loaded'); });
      photo.appendChild(img);
    }
    var label = document.createElement('span');
    label.className = 'reel-code';
    label.textContent = pad2(i + 1) + ' · ' + project.name;
    var perfBot = document.createElement('span'); perfBot.className = 'reel-perf reel-perf-b'; perfBot.setAttribute('aria-hidden', 'true');
    cell.appendChild(perfTop); cell.appendChild(photo); cell.appendChild(label); cell.appendChild(perfBot);
    cell.addEventListener('click', function () {
      if (!inChapter) return;
      var d = wrapSigned(i - norm(pos));
      if (Math.abs(d) >= 0.45) target += Math.round(d);
    });
    return cell;
  }

  function updateDetail(idx) {
    var p = D.projects[idx];
    if (!detailEl || !p) return;
    detailEl.classList.remove('is-reveal');
    detailEl.innerHTML =
      '<div class="fd-line fd-1"><h3>' + esc(p.name) + ' <small>★ ' + p.stars + '</small></h3></div>' +
      '<div class="fd-line fd-2"><p class="film-tagline">' + esc(p.tagline) + '</p></div>' +
      '<div class="fd-line fd-3"><p class="film-meta">' + p.year + ' · ' + esc(p.lang || '') + ' · CYQ111999/' + esc(p.name) + '</p></div>' +
      '<div class="fd-line fd-4"><button class="film-expand" type="button" aria-expanded="false">展开项目档案 +</button></div>' +
      '<div class="film-more" hidden>' +
        '<p class="film-desc">' + esc(p.description) + '</p>' +
        '<div class="film-stack">' + esc(p.stack) + '</div>' +
        '<a class="film-link" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">打开 GitHub 仓库 ↗</a>' +
      '</div>';
    void detailEl.offsetWidth;
    detailEl.classList.add('is-reveal');
    var btn = detailEl.querySelector('.film-expand');
    var more = detailEl.querySelector('.film-more');
    btn.addEventListener('click', function () {
      more.hidden = !more.hidden;
      btn.setAttribute('aria-expanded', more.hidden ? 'false' : 'true');
      btn.textContent = more.hidden ? '展开项目档案 +' : '收起项目档案 −';
    });
    if (counterEl) counterEl.innerHTML = '<b>' + pad2(idx + 1) + '</b><i>/</i><span>' + pad2(N) + '</span>';
  }

  function layoutReel() {
    if (!cells.length) return;
    var mob = window.innerWidth <= 700;
    var pitch = mob ? Math.min(118, window.innerWidth * 0.31) : (window.innerWidth <= 1024 ? 156 : 214);
    var base = norm(pos);
    for (var i = 0; i < N; i++) {
      var d = wrapSigned(i - base);
      var a = Math.abs(d), cell = cells[i];
      var visible = a < 3.15;
      var scale = 1 - Math.min(a, 2.6) * (mob ? 0.14 : 0.17);
      var rotY = -Math.sign(d) * Math.min(a, 2.6) * (mob ? 10 : 13);
      var tz = -a * (mob ? 66 : 96);
      var ty = Math.min(a, 2.6) * (mob ? 6 : 9);
      var opacity = a <= 0.42 ? 1 : clamp(1 - (a - 0.42) / (mob ? 1.75 : 2.15), 0, 1);
      var brightness = clamp(1 - a * 0.24, 0.32, 1);
      cell.style.setProperty('--rx', d.toFixed(3));
      cell.style.transform = 'translate3d(' + (d * pitch).toFixed(1) + 'px,' + ty.toFixed(1) + 'px,' + tz.toFixed(1) + 'px) rotateY(' + rotY.toFixed(1) + 'deg) scale(' + scale.toFixed(3) + ')';
      cell.style.opacity = opacity.toFixed(3);
      cell.style.filter = 'brightness(' + brightness.toFixed(2) + ')';
      cell.style.zIndex = String(40 - Math.round(a * 5));
      cell.style.pointerEvents = visible && a < 2.15 ? 'auto' : 'none';
      cell.classList.toggle('is-active', a < 0.42);
      cell.setAttribute('aria-hidden', a > 2.15 ? 'true' : 'false');
      cell.tabIndex = a < 2.15 ? 0 : -1;
    }
    var idx = norm(Math.round(pos));
    if (idx !== activeIdx) { activeIdx = idx; updateDetail(idx); }
  }

  function sizeDust() {
    if (!dust) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    dw = window.innerWidth; dh = window.innerHeight;
    dust.width = Math.round(dw * dpr); dust.height = Math.round(dh * dpr);
    dctx = dust.getContext('2d');
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!motes.length) {
      for (var i = 0; i < 30; i++) {
        motes.push({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 1.8,
          vx: (Math.random() - .5) * .00018, vy: -.00012 - Math.random() * .00022, a: .12 + Math.random() * .34 });
      }
    }
  }
  function drawDust(dt) {
    if (!dctx) return;
    dctx.clearRect(0, 0, dw, dh);
    dctx.globalCompositeOperation = 'screen';
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      m.x += m.vx * dt * 16; m.y += m.vy * dt * 16;
      if (m.y < -.02) { m.y = 1.02; m.x = Math.random(); }
      if (m.x < -.02) m.x = 1.02; else if (m.x > 1.02) m.x = -.02;
      var g = dctx.createRadialGradient(m.x * dw, m.y * dh, 0, m.x * dw, m.y * dh, m.r * 5);
      g.addColorStop(0, 'rgba(255,204,148,' + m.a.toFixed(2) + ')');
      g.addColorStop(1, 'rgba(255,160,90,0)');
      dctx.fillStyle = g;
      dctx.beginPath(); dctx.arc(m.x * dw, m.y * dh, m.r * 5, 0, 6.283); dctx.fill();
    }
    dctx.globalCompositeOperation = 'source-over';
  }

  function tick(now) {
    raf = 0;
    var dt = lastNow ? Math.min(.05, Math.max(.004, (now - lastNow) / 1000)) : .016;
    lastNow = now;
    if (reduced) pos = target;
    else pos += (target - pos) * (1 - Math.exp(-dt / .15));
    if (Math.abs(target - pos) < .0006) pos = target;
    layoutReel();
    if (inChapter && !reduced) drawDust(dt);
    if (inChapter || Math.abs(target - pos) > .0006) raf = requestAnimationFrame(tick);
    else lastNow = 0;
  }
  function schedule() { if (!raf) { lastNow = 0; raf = requestAnimationFrame(tick); } }

  function setFilm(i) {
    var want = norm(Math.round(i));
    target += wrapSigned(want - norm(target));
    schedule();
  }
  function stepFilm(dir) { target += dir; schedule(); }
  function getFilm() { return norm(Math.round(target)); }

  function enter() {
    inChapter = true;
    wheelAcc = 0; wheelLock = 0;
    sizeDust();
    layoutReel();
    schedule();
  }
  function leave() { inChapter = false; }

  function initScopedInput() {
    var ch2 = document.getElementById('ch-2');
    var vp = document.getElementById('reelViewport');
    if (!reduced && ch2) ch2.addEventListener('wheel', function (e) {
      if (!inChapter || dialogOpen() || e.target.closest('.detail-panel')) return;
      e.preventDefault(); e.stopPropagation();
      var now = performance.now();
      if (now < wheelLock) return;
      wheelAcc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(wheelAcc) >= 36) {
        stepFilm(wheelAcc > 0 ? 1 : -1);
        wheelAcc = 0;
        wheelLock = now + 520;
      }
    }, { passive: false });
    // 轻触左右边缘 / 拖拽胶片卷也可逐帧推进
    if (vp) {
      var startX = 0, dragging = false;
      vp.addEventListener('pointerdown', function (e) {
        if (e.target.closest('.reel-cell')) return;
        startX = e.clientX; dragging = true;
      }, { passive: true });
      vp.addEventListener('pointerup', function (e) {
        if (!dragging) return;
        dragging = false;
        var dx = e.clientX - startX;
        if (Math.abs(dx) > 42) stepFilm(dx < 0 ? 1 : -1);
      }, { passive: true });
    }
    window.addEventListener('resize', function () { sizeDust(); layoutReel(); });
  }

  function init() {
    strip = document.getElementById('reelTrack');
    detailEl = document.getElementById('filmDetail');
    counterEl = document.querySelector('.film-counter');
    dust = document.getElementById('filmDust');
    if (!strip) return;
    D.projects.forEach(function (p, i) {
      var cell = makeCell(p, i);
      strip.appendChild(cell);
      cells.push(cell);
    });
    sizeDust();
    activeIdx = 0;
    layoutReel();
    updateDetail(0);
    initScopedInput();
  }

  window.Chapters = {
    init: init, enter: enter, leave: leave,
    setFilm: setFilm, stepFilm: stepFilm, getFilm: getFilm,
    layout: layoutReel
  };
})();
