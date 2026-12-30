/* 03 馆藏编年：一页一成就，图文一一对应；2D 清晰原图 + 随光移动的石膏掠光
 * 不依赖 WebGL（避免部分预览环境黑屏）；无章内导航栏，
 * 仅以滚轮 / ↑↓ / 轻点浮雕逐件浮现，绝不切章、不设跳转。
 */
(function () {
  'use strict';
  var D = window.SITE_DATA;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var N = D.chronicle ? D.chronicle.length : 0;
  var focus = 0, inChapter = false, revealT0 = 0;
  var pointerX = 0, wheelAcc = 0, wheelLock = 0, raf = 0, lastCss = 0;
  var E = {}, ctx = null, currentImg = null, currentCrop = null, lightAngle = -0.7;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dialogOpen() {
    return !document.getElementById('directory').hidden || !document.getElementById('cmdModal').hidden ||
      !document.getElementById('checkinModal').hidden || !document.getElementById('noteModal').hidden;
  }
  function targetAspect() { return parseFloat(E.canvas && E.canvas.dataset.ar) || 1.333; }

  function applyAspect(img, crop) {
    var ar = 1.333;
    if (img && img.naturalWidth) {
      var sw = img.naturalWidth * (crop ? crop[2] - crop[0] : 1);
      var sh = img.naturalHeight * (crop ? crop[3] - crop[1] : 1);
      ar = clamp(sw / sh, 0.78, 1.92);
    }
    E.canvas.dataset.ar = ar.toFixed(4);
    E.canvas.style.aspectRatio = ar.toFixed(4);
  }
  function draw2DPlate() {
    if (!ctx || !E.canvas) return;
    var W = E.canvas.width, H = E.canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#D0CEC9';
    ctx.fillRect(0, 0, W, H);
    var img = currentImg && currentImg.complete && currentImg.naturalWidth ? currentImg : null;
    if (!img) return;
    var c = currentCrop;
    var sx = c ? img.naturalWidth * c[0] : 0;
    var sy = c ? img.naturalHeight * c[1] : 0;
    var sw = c ? img.naturalWidth * (c[2] - c[0]) : img.naturalWidth;
    var sh = c ? img.naturalHeight * (c[3] - c[1]) : img.naturalHeight;
    var k = Math.min((W - 20) / sw, (H - 20) / sh);
    ctx.drawImage(img, sx, sy, sw, sh, (W - sw * k) / 2, (H - sh * k) / 2, sw * k, sh * k);
  }
  function sizeCanvas() {
    if (!E.canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.8);
    var w = E.plate.getBoundingClientRect().width - 20 || 520;
    var h = w / targetAspect();
    E.canvas.width = Math.max(1, Math.round(w * dpr));
    E.canvas.height = Math.max(1, Math.round(h * dpr));
    draw2DPlate();
  }
  function loadImage(item) {
    currentCrop = item.crop || null;
    applyAspect(null, null);
    sizeCanvas();
    if (!item.image) { currentImg = null; return; }
    var img = new Image();
    img.onload = function () {
      if (currentImg !== img) return;
      applyAspect(img, currentCrop);
      sizeCanvas();
      draw2DPlate();
    };
    img.onerror = function () { if (currentImg === img) { currentImg = null; draw2DPlate(); } };
    currentImg = img;
    img.src = item.image;
  }

  function updateLight(t, force) {
    if (reduced) lightAngle = -0.7;
    else lightAngle = -0.7 + t * 0.30 + pointerX * 1.05;
    var lx = Math.cos(lightAngle), ly = Math.sin(lightAngle);
    if (!force && t - lastCss < 0.045) return;
    lastCss = t;
    E.ch3.style.setProperty('--lx', lx.toFixed(3));
    E.ch3.style.setProperty('--ly', (-ly).toFixed(3));
    E.ch3.style.setProperty('--sweep', ((Math.sin(lightAngle) + 1) * 0.5).toFixed(3));
    E.plate.style.setProperty('--reveal', reduced ? '1' : clamp((t - revealT0) / 1.05, 0, 1).toFixed(3));
    if (E.lightL) E.lightL.style.opacity = clamp(-lx * 0.34, 0, 0.34).toFixed(3);
    if (E.lightR) E.lightR.style.opacity = clamp(lx * 0.34, 0, 0.34).toFixed(3);
  }
  function loop(now) {
    raf = 0;
    updateLight(now / 1000, false);
    if (inChapter && !reduced) raf = requestAnimationFrame(loop);
  }

  function setFocus(i) {
    if (!N) return;
    focus = clamp(Math.round(i), 0, N - 1);
    var item = D.chronicle[focus];
    E.date.textContent = item.date;
    E.name.textContent = item.title;
    E.detail.textContent = item.detail;
    E.caption.textContent = item.caption || '';
    E.counter.innerHTML = '<b>' + pad2(focus + 1) + '</b><i>/</i><span>' + pad2(N) + '</span>';
    loadImage(item);
    E.stage.classList.remove('is-reveal');
    void E.stage.offsetWidth;
    E.stage.classList.add('is-reveal');
    revealT0 = performance.now() / 1000;
    updateLight(revealT0, true);
  }
  function step(dir) {
    if (!inChapter) return;
    setFocus(focus + dir);
  }

  function initScopedInput() {
    if (!E.ch3) return;
    if (!reduced) E.ch3.addEventListener('wheel', function (e) {
      if (!inChapter || dialogOpen() || e.target.closest('.detail-panel')) return;
      e.preventDefault(); e.stopPropagation();
      var now = performance.now();
      if (now < wheelLock) return;
      wheelAcc += e.deltaY * (e.deltaMode ? 30 : 1);
      if (Math.abs(wheelAcc) >= 32) {
        step(wheelAcc > 0 ? 1 : -1);
        wheelAcc = 0;
        wheelLock = now + 720;
      }
    }, { passive: false });
    E.ch3.addEventListener('pointermove', function (e) {
      var r = E.ch3.getBoundingClientRect();
      pointerX = clamp((e.clientX / Math.max(1, r.width) - 0.5) * 2, -1, 1);
    }, { passive: true });
    E.ch3.addEventListener('pointerleave', function () { pointerX = 0; });
    if (E.plate) E.plate.addEventListener('click', function () {
      if (!inChapter || focus >= N - 1) return;
      step(1);
    });
    window.addEventListener('resize', function () { if (inChapter) sizeCanvas(); });
  }

  function enter() {
    inChapter = true;
    focus = 0; wheelAcc = 0; wheelLock = 0; lastCss = 0;
    setFocus(0);
    if (!reduced && !raf) raf = requestAnimationFrame(loop);
  }
  function reset() {
    inChapter = false;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    wheelAcc = 0; wheelLock = 0;
    if (E.ch3) {
      E.ch3.style.setProperty('--lx', '1');
      E.ch3.style.setProperty('--ly', '-1');
    }
    if (E.lightL) E.lightL.style.opacity = '0';
    if (E.lightR) E.lightR.style.opacity = '0';
  }

  function init() {
    E = {
      ch3: document.getElementById('ch-3'),
      canvas: document.getElementById('reliefCanvas'),
      plate: document.getElementById('chroniclePlate'),
      stage: document.getElementById('chronicleStage'),
      caption: document.getElementById('chronicleCaption'),
      date: document.getElementById('chronicleDate'),
      name: document.getElementById('chronicleName'),
      detail: document.getElementById('chronicleDetail'),
      counter: document.querySelector('.chronicle-counter'),
      lightL: document.getElementById('reliefLightL'),
      lightR: document.getElementById('reliefLightR')
    };
    if (!E.canvas || !N) return;
    ctx = E.canvas.getContext('2d');
    E.plate.classList.add('is-2d-relief');
    setFocus(0);
    initScopedInput();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.Chronicle = {
    init: init, setFocus: setFocus, step: step, enter: enter, reset: reset,
    layout: sizeCanvas, count: function () { return N; }, getFocus: function () { return focus; }
  };
})();
