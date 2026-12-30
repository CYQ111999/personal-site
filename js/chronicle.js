/* 05 馆藏编年：仅在 #ch-5 内的石膏浮雕墙 + 图片与文字上下浮现时间轴
   浮现由离散章内焦点 focus ∈ [0,8] 驱动，光向由本章焦点 / 章内指针驱动；
   章内上下滚轮与刻度只移动浮雕焦点，绝不触发章节切换 */
(function () {
  'use strict';
  var D = window.SITE_DATA;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ch5 = null, reliefWall = null, lightL = null, lightR = null, listEl = null;
  var items = [], ticks = [];
  var prevBtn = null, nextBtn = null, focusEl = null;
  var lastLightAt = 0, pointerDelta = 0, hoverLift = 0;
  var focus = 0, inChapter = false, wheelAcc = 0, wheelLock = 0, arriveTimer = 0, lastLocal = 0;

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* 短片段不拆行，避免「bluebell 2」等孤字换行 */
  function formatDetail(s) {
    return escapeHtml(s).replace(/([^·；]+)/g, function (m) {
      return m.trim().length <= 26 ? '<span class="c-seg">' + m + '</span>' : m;
    });
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dialogOpen() {
    return !document.getElementById('directory').hidden || !document.getElementById('cmdModal').hidden || !document.getElementById('ticketModal').hidden;
  }

  function render() {
    var list = document.getElementById('chronicleList');
    if (!list || !D.chronicle) return;
    listEl = list;
    items = []; ticks = [];
    ch5 = document.getElementById('ch-5');
    reliefWall = document.getElementById('reliefWall');
    lightL = document.getElementById('reliefLightL');
    lightR = document.getElementById('reliefLightR');
    prevBtn = document.getElementById('chroniclePrev');
    nextBtn = document.getElementById('chronicleNext');
    focusEl = document.getElementById('chronicleFocus');
    var ticksHost = document.getElementById('chronicleTicks');
    if (ticksHost) ticksHost.innerHTML = '';
    D.chronicle.forEach(function (item, i) {
      var li = document.createElement('li');
      li.className = 'chronicle-item' + (i % 2 === 0 ? ' is-plate-first' : ' is-text-first');
      li.setAttribute('tabindex', '0');
      li.setAttribute('role', 'button');
      li.style.setProperty('--side', i % 2 === 0 ? '-1' : '1');
      li.style.setProperty('--i', String(i));
      li.setAttribute('aria-label', item.date + ' ' + item.title + '，' + item.detail + (item.chapter ? '；前往对应章节' : ''));
      var plate = '<div class="chronicle-plate"><img src="' + escapeHtml(item.image || '') +
        '" alt="' + escapeHtml(item.title) + ' 石膏浮雕图版" loading="eager" decoding="async"></div>';
      var text = '<div class="chronicle-text">' +
        '<span class="chronicle-date">' + escapeHtml(item.date) + '</span>' +
        '<span class="chronicle-name">' + escapeHtml(item.title) + '</span>' +
        '<span class="chronicle-detail">' + formatDetail(item.detail) + '</span>' +
        (item.url ? '<span class="chronicle-link" data-ext="1" role="button" tabindex="0">打开原始仓库 ↗</span>' : '') +
        (item.chapter ? '<span class="chronicle-link" data-jump="1" role="button" tabindex="0">前往章节 →</span>' : '') +
        '</div>';
      li.innerHTML = plate + text;
      function jump() {
        if (item.chapter && window.App && window.App.go) {
          window.App.go(parseInt(item.chapter.replace('ch-', ''), 10) - 1, true);
          if (window.Guide) window.Guide.notify('archNode');
        }
      }
      function ext() {
        if (!item.url) return;
        window.open(item.url, '_blank', 'noopener,noreferrer');
        if (window.Guide) window.Guide.notify('archNode');
      }
      var extEl = li.querySelector('[data-ext]'), jumpEl = li.querySelector('[data-jump]');
      if (extEl) {
        extEl.addEventListener('click', function (e) { e.stopPropagation(); ext(); });
        extEl.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); ext(); }
        });
      }
      if (jumpEl) {
        jumpEl.addEventListener('click', function (e) { e.stopPropagation(); jump(); });
        jumpEl.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); jump(); }
        });
      }
      li.addEventListener('click', jump);
      li.addEventListener('keydown', function (e) {
        if (e.target !== li) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jump(); }
      });
      li.addEventListener('pointerenter', function () { setHover(1); });
      li.addEventListener('pointerleave', function () { setHover(0); });
      li.addEventListener('focusin', function () { setHover(1); });
      li.addEventListener('focusout', function () { setHover(0); });
      list.appendChild(li);
      items.push(li);

      if (ticksHost) {
        var tick = document.createElement('button');
        tick.type = 'button';
        tick.setAttribute('aria-label', '第 ' + (i + 1) + ' 条：' + item.title);
        tick.addEventListener('click', function () { setFocus(i); });
        ticksHost.appendChild(tick);
        ticks.push(tick);
      }
    });
    if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });
    setFocus(0);
  }

  function setHover(v) {
    hoverLift = v;
    if (reliefWall) reliefWall.style.setProperty('--relief-lift', v ? '0.55' : '0');
  }
  function setLight(delta) {
    if (!lightL || !lightR || reduced) return;
    var d = clamp(delta, -6, 6);
    lightL.style.opacity = (d < 0 ? (-d / 6).toFixed(3) : '0');
    lightR.style.opacity = (d > 0 ? (d / 6).toFixed(3) : '0');
  }
  function syncLight() {
    setLight(clamp(lastLocal * 3 + pointerDelta, -6, 6));
    if (reliefWall) reliefWall.style.setProperty('--relief-lift', hoverLift ? '0.55' : '0');
  }

  /* 离散焦点布局：9 条全部可达，居中项完整凸起，无裁切、无孤字 */
  function layout() {
    if (!items.length) return;
    var mob = window.innerWidth <= 700;
    var stepPx = mob ? 206 : (window.innerWidth <= 1024 ? 232 : 250);
    var centerY = mob ? window.innerHeight * .43 : window.innerHeight * .46;
    var halfH = mob ? 82 : 96;
    var baseTop = centerY - halfH;
    for (var i = 0; i < items.length; i++) {
      var d = i - focus;
      var lift = reduced ? 1 : smooth(1 - Math.abs(d) / 1.85);
      var el = items[i];
      el.style.setProperty('--top', (baseTop + d * stepPx).toFixed(1) + 'px');
      el.style.setProperty('--lift', lift.toFixed(3));
      el.style.pointerEvents = lift > .06 ? 'auto' : 'none';
    }
  }
  function setFocus(i) {
    if (!items.length) return;
    focus = clamp(Math.round(i), 0, items.length - 1);
    lastLocal = (focus / Math.max(1, items.length - 1) - .5) * 1.2;
    layout();
    if (inChapter) syncLight();
    if (focusEl) focusEl.textContent = pad2(focus + 1) + ' / ' + pad2(items.length);
    if (prevBtn) prevBtn.disabled = focus === 0;
    if (nextBtn) nextBtn.disabled = focus === items.length - 1;
    ticks.forEach(function (t, k) { t.setAttribute('aria-current', k === focus ? 'true' : 'false'); });
  }
  function step(dir) {
    if (!inChapter) return;
    setFocus(focus + dir);
    if (window.Guide) window.Guide.notify('archNode');
  }
  function enter() {
    inChapter = true;
    focus = 0; wheelAcc = 0; pointerDelta = 0; hoverLift = 0;
    clearTimeout(arriveTimer);
    if (listEl) listEl.classList.add('is-arriving');
    items.forEach(function (el) { el.style.setProperty('--lift', '0'); });
    setLight(0);
    if (reliefWall) reliefWall.style.setProperty('--relief-lift', '0');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { if (inChapter) setFocus(0); });
    });
    arriveTimer = setTimeout(function () { if (listEl) listEl.classList.remove('is-arriving'); }, 1150);
  }
  function reset() {
    inChapter = false;
    focus = 0; wheelAcc = 0; pointerDelta = 0; hoverLift = 0;
    clearTimeout(arriveTimer);
    if (listEl) listEl.classList.remove('is-arriving');
    setLight(0);
    if (reliefWall) reliefWall.style.setProperty('--relief-lift', '0');
    items.forEach(function (el) { el.style.setProperty('--lift', '0'); });
  }
  /* 兼容旧调用签名：传入整数即离散焦点 */
  function update(f) { setFocus(clamp(Math.round(f || 0), 0, Math.max(0, items.length - 1))); }

  function initScopedLight() {
    if (!ch5) return;
    // 章内独立上下浏览：只移动浮雕焦点，不触发章节切换
    if (!reduced) ch5.addEventListener('wheel', function (e) {
      if (!inChapter || dialogOpen() || e.target.closest('.detail-panel, .guide-chat')) return;
      e.preventDefault(); e.stopPropagation();
      var now = performance.now();
      if (now < wheelLock) return;
      wheelAcc += e.deltaY * (e.deltaMode ? 30 : 1);
      if (Math.abs(wheelAcc) >= 28) {
        step(wheelAcc > 0 ? 1 : -1);
        wheelAcc = 0;
        wheelLock = now + 150;
      }
    }, { passive: false });
    if (reduced) return;
    ch5.addEventListener('pointermove', function (e) {
      var now = performance.now();
      if (now - lastLightAt < 110) return;
      lastLightAt = now;
      var r = ch5.getBoundingClientRect();
      pointerDelta = clamp((e.clientX / Math.max(1, r.width) - 0.5) * 12, -6, 6);
      syncLight();
    }, { passive: true });
    ch5.addEventListener('pointerleave', function () {
      pointerDelta = 0;
      syncLight();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { render(); initScopedLight(); });
  else { render(); initScopedLight(); }
  window.Chronicle = {
    render: render, update: update, setFocus: setFocus, step: step,
    enter: enter, reset: reset, layout: layout,
    count: function () { return D.chronicle ? D.chronicle.length : 0; },
    getFocus: function () { return focus; }
  };
})();
