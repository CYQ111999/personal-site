/* 05 馆藏编年：仅在 #ch-5 内的石膏浮雕墙 + 图片与文字上下浮现时间轴
   浮现高度由 #ch-5 的连续进度 local 驱动，光向由本章进度 / 章内指针驱动 */
(function () {
  'use strict';
  var D = window.SITE_DATA;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ch5 = null, reliefWall = null, lightL = null, lightR = null;
  var items = [], lastLightAt = 0, pointerDelta = 0, hoverLift = 0;
  var lastLocal = 0;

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

  function render() {
    var list = document.getElementById('chronicleList');
    if (!list || !D.chronicle) return;
    items = [];
    ch5 = document.getElementById('ch-5');
    reliefWall = document.getElementById('reliefWall');
    lightL = document.getElementById('reliefLightL');
    lightR = document.getElementById('reliefLightR');
    D.chronicle.forEach(function (item, i) {
      var li = document.createElement('li');
      li.className = 'chronicle-item' + (i % 2 === 0 ? ' is-plate-first' : ' is-text-first');
      li.setAttribute('tabindex', '0');
      li.setAttribute('role', 'button');
      li.style.setProperty('--side', i % 2 === 0 ? '-1' : '1');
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
    });
    update(lastLocal);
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

  /* local = place - 4；只在 #ch-5 接近视口时计算浮现，离开时按序沉回且不残留 */
  function update(local) {
    lastLocal = local;
    if (!items.length) return;
    var mob = window.innerWidth <= 700;
    var span = mob ? 0.26 : 0.62;
    var step = mob ? 206 : (window.innerWidth <= 1024 ? 232 : 250);
    var baseTop = mob ? Math.round(window.innerHeight * .40) : Math.round(window.innerHeight * .38);
    var center = clamp((local + span) / (2 * span), 0, 1) * (items.length - 1);
    for (var i = 0; i < items.length; i++) {
      var d = i - center;
      var lift = reduced ? 1 : smooth(1 - Math.abs(d) / 1.85);
      var el = items[i];
      el.style.setProperty('--top', (baseTop + d * step).toFixed(1) + 'px');
      el.style.setProperty('--lift', lift.toFixed(3));
      el.style.pointerEvents = lift > .06 ? 'auto' : 'none';
    }
    // 光向由本章进度 + 章内指针共同决定；离开本章时归零，不残留浮起状态
    if (Math.abs(local) > 0.90) {
      setLight(0);
      if (reliefWall) reliefWall.style.setProperty('--relief-lift', '0');
      hoverLift = 0;
      return;
    }
    setLight(clamp(local * 3 + pointerDelta, -6, 6));
    if (reliefWall) reliefWall.style.setProperty('--relief-lift', hoverLift ? '0.55' : '0');
  }

  function initScopedLight() {
    if (!ch5 || reduced) return;
    ch5.addEventListener('pointermove', function (e) {
      var now = performance.now();
      if (now - lastLightAt < 110) return;
      lastLightAt = now;
      var r = ch5.getBoundingClientRect();
      pointerDelta = clamp((e.clientX / Math.max(1, r.width) - 0.5) * 12, -6, 6);
      setLight(clamp(lastLocal * 3 + pointerDelta, -6, 6));
    }, { passive: true });
    ch5.addEventListener('pointerleave', function () {
      pointerDelta = 0;
      setLight(clamp(lastLocal * 3, -6, 6));
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { render(); initScopedLight(); });
  else { render(); initScopedLight(); }
  window.Chronicle = { render: render, update: update, count: function () { return D.chronicle ? D.chronicle.length : 0; } };
})();
