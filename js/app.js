/* 全局编排：导航、滚动、交互、命令面板、彩蛋 */
(function () {
  'use strict';
  var D = window.SITE_DATA;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isMobile = window.innerWidth <= 700 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  var paused = false;
  var flock, heroWaves, aboutWaves, nightSky;
  var toastTimer = 0;

  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2400);
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, function () { fallbackCopy(text, okMsg); });
    } else fallbackCopy(text, okMsg);
  }
  function fallbackCopy(text, okMsg) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(okMsg); } catch (e) { toast('复制失败，请手动复制：' + text); }
    document.body.removeChild(ta);
  }

  function initScene() {
    flock = new window.Flock(document.getElementById('flockCanvas'), {
      isMobile: isMobile, reduced: reduced, master: true,
      adaptive: new URLSearchParams(location.search).get('perf') !== '0'
    });
    heroWaves = new window.WaveCanvas(document.getElementById('waveCanvas'), { mode: 'red', isMobile: isMobile, reduced: reduced, master: true });
    aboutWaves = new window.WaveCanvas(document.getElementById('aboutSea'), { mode: 'teal', isMobile: isMobile, reduced: reduced });
    nightSky = new window.NightSky(document.getElementById('nightCanvas'), { isMobile: isMobile, reduced: reduced });
    window.Chapters.setNightReduced(reduced);
    var lightT = parseFloat(new URLSearchParams(location.search).get('light'));
    if (isFinite(lightT)) {
      heroWaves.t = lightT;
      document.querySelectorAll('.hero-light').forEach(function (el) { el.style.animationDelay = (-lightT) + 's'; });
    }
  }

  /* ---------- 01 章主循环：flock 与 heroWaves 共用单一 rAF ---------- */
  var heroLoop = { raf: 0, timer: 0, last: 0, running: false };
  function syncHeroLoop() {
    var need = !paused && !reduced && flock.visible && flock.scroll < 1.04;
    document.querySelector('.hero-sky').classList.toggle('is-light-paused', !need);
    if (need && !heroLoop.running) startHeroLoop();
    else if (!need && heroLoop.running) stopHeroLoop();
  }
  function heroFrame(dt) {
    flock.tick(dt);
    heroWaves.tick(dt);
  }
  function startHeroLoop() {
    heroLoop.running = true;
    heroLoop.last = performance.now();
    heroFrame(0.016);
    heroLoop.raf = requestAnimationFrame(function loop(now) {
      heroLoop.raf = 0;
      if (!heroLoop.running) return;
      var dt = Math.min(0.05, Math.max(0.004, (now - heroLoop.last) / 1000));
      heroLoop.last = now;
      heroFrame(dt);
      heroLoop.raf = requestAnimationFrame(loop);
    });
    var seen = flock.time;
    heroLoop.watchdog = setTimeout(function () {
      if (!heroLoop.running || flock.time - seen >= 0.10) return;
      if (heroLoop.raf) { cancelAnimationFrame(heroLoop.raf); heroLoop.raf = 0; }
      heroLoop.timer = setInterval(function () {
        if (!heroLoop.running) return;
        heroFrame(0.016);
      }, 33);
    }, 150);
  }
  function stopHeroLoop() {
    heroLoop.running = false;
    if (heroLoop.raf) { cancelAnimationFrame(heroLoop.raf); heroLoop.raf = 0; }
    if (heroLoop.timer) { clearInterval(heroLoop.timer); heroLoop.timer = 0; }
    if (heroLoop.watchdog) { clearTimeout(heroLoop.watchdog); heroLoop.watchdog = 0; }
  }

  function initDirectory() {
    var ol = document.getElementById('directoryList');
    D.chapters.forEach(function (c) {
      var li = document.createElement('li');
      li.innerHTML = '<a href="#' + c.id + '"><span>' + c.num + '</span>' + c.zh + '<em>' + c.en + '</em></a>';
      li.querySelector('a').addEventListener('click', function (e) {
        e.preventDefault();
        closeDirectory();
        gotoChapter(c.id);
      });
      ol.appendChild(li);
    });
    var btn = document.getElementById('navDirectory');
    btn.addEventListener('click', function () {
      var dir = document.getElementById('directory');
      if (dir.hidden) { dir.hidden = false; btn.setAttribute('aria-expanded', 'true'); }
      else closeDirectory();
    });
    document.getElementById('directory').addEventListener('click', function (e) {
      if (e.target.id === 'directory') closeDirectory();
    });
  }
  function closeDirectory() {
    document.getElementById('directory').hidden = true;
    document.getElementById('navDirectory').setAttribute('aria-expanded', 'false');
  }

  function initDetails() {
    document.querySelectorAll('[data-detail]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var panel = document.getElementById('detail-' + btn.dataset.detail);
        if (!panel) return;
        panel.hidden = !panel.hidden;
        btn.textContent = panel.hidden ? '+' : '×';
      });
    });
    document.querySelectorAll('.detail-panel .detail-close').forEach(function (b) {
      b.addEventListener('click', function () {
        var panel = b.closest('.detail-panel');
        panel.hidden = true;
        var trigger = document.querySelector('[data-detail="' + panel.id.replace('detail-', '') + '"]');
        if (trigger) trigger.textContent = '+';
      });
    });
  }

  /* ---------- 声音（WebAudio 合成，无外部文件） ---------- */
  var audioCtx = null, audioGain = null, soundOn = false;
  function toggleSound() {
    soundOn = !soundOn;
    var btn = document.getElementById('navSound');
    btn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    if (soundOn) {
      try {
        if (!audioCtx) {
          var AC = window.AudioContext || window.webkitAudioContext;
          audioCtx = new AC();
          audioGain = audioCtx.createGain();
          audioGain.gain.value = 0.0;
          audioGain.connect(audioCtx.destination);
          var osc1 = audioCtx.createOscillator();
          osc1.type = 'sine'; osc1.frequency.value = 55;
          var osc2 = audioCtx.createOscillator();
          osc2.type = 'triangle'; osc2.frequency.value = 82.4;
          var filt = audioCtx.createBiquadFilter();
          filt.type = 'lowpass'; filt.frequency.value = 180;
          osc1.connect(filt); osc2.connect(filt); filt.connect(audioGain);
          osc1.start(); osc2.start();
        }
        audioCtx.resume();
        audioGain.gain.setTargetAtTime(0.035, audioCtx.currentTime, 0.4);
        toast('环境音已开启');
      } catch (e) { toast('当前浏览器不支持音频合成'); soundOn = false; btn.setAttribute('aria-pressed', 'false'); }
    } else if (audioGain && audioCtx) {
      audioGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.25);
      toast('环境音已关闭');
    }
  }

  function initNav() {
    document.getElementById('navSound').addEventListener('click', toggleSound);
    document.getElementById('navPause').addEventListener('click', function () {
      paused = !paused;
      this.setAttribute('aria-pressed', paused ? 'true' : 'false');
      this.title = paused ? '继续动画' : '暂停动画';
      flock.setPaused(paused); heroWaves.setPaused(paused); aboutWaves.setPaused(paused);
      nightSky.setPaused(paused); window.Chapters.setNightPaused(paused);
      if (window.Guide) window.Guide.notify('paused');
      syncHeroLoop();
      toast(paused ? '动画已暂停' : '动画已继续');
    });
    document.getElementById('navFull').addEventListener('click', function () {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () { toast('全屏被浏览器阻止'); });
        else toast('当前浏览器不支持全屏');
      } else if (document.exitFullscreen) document.exitFullscreen();
    });
  }

  /* ---------- 鼠标 / 触摸只做局部滑流；点中飞鸟才全场炸开 ---------- */
  function hitsBird(hero, x, y) {
    var proj = flock.proj;
    if (!proj) return false;
    var n = flock.num || Math.floor(proj.length / 2);
    var r2 = 36 * 36;
    for (var i = 0; i < n; i++) {
      var dx = proj[i * 2] - x, dy = proj[i * 2 + 1] - y;
      if (dx * dx + dy * dy <= r2) return true;
    }
    return false;
  }
  // 与 hitsBird() 共用 flock.proj 坐标系；仅统计鲸身鸟（kind<=1.5），稀疏步长采样降成本
  function nearBird(hero, x, y, r) {
    var proj = flock.proj, attrs = flock.attrs;
    if (!proj || !attrs) return false;
    var n = flock.num || Math.floor(proj.length / 2);
    var r2 = r * r;
    for (var i = 0; i < n; i += 2) {
      if (attrs[i * 8 + 4] > 1.5) continue;
      var dx = proj[i * 2] - x, dy = proj[i * 2 + 1] - y;
      if (dx * dx + dy * dy <= r2) return true;
    }
    return false;
  }
  function initPointer() {
    var hero = document.getElementById('ch-1');
    var lastX = 0, lastY = 0, lastT = performance.now(), lastPulse = -9999;
    var inRange = false, rangeChangedAt = -9999, lastCheck = -9999;
    hero.addEventListener('pointermove', function (e) {
      var now = performance.now();
      var dt = Math.max(16, now - lastT);
      var vx = (e.clientX - lastX) / dt * 16;
      var vy = (e.clientY - lastY) / dt * 16;
      lastX = e.clientX; lastY = e.clientY; lastT = now;
      // 命中判定节流到 ≤32ms 一次
      if (now - lastCheck < 32) { syncHeroLoop(); return; }
      lastCheck = now;
      var rect = hero.getBoundingClientRect();
      var x = e.clientX - rect.left, y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        if (inRange) { inRange = false; rangeChangedAt = now; }
        flock.clearMouse();
        return;
      }
      // 进入 56px / 离开 72px + 80ms 迟滞，避免边缘闪烁
      var hit = inRange ? nearBird(hero, x, y, 72) : nearBird(hero, x, y, 56);
      if (hit !== inRange && now - rangeChangedAt >= 80) {
        inRange = hit;
        rangeChangedAt = now;
      }
      if (inRange) flock.setMouse(x, y, vx, vy);
      else flock.clearMouse();
      syncHeroLoop();
    }, { passive: true });
    hero.addEventListener('click', function (e) {
      if (e.target.closest('button, a, .detail-panel, .chapter-bottom, .guide-gate, .guide-dock')) return;
      var rect = hero.getBoundingClientRect();
      var x = e.clientX - rect.left, y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
      var hit = hitsBird(hero, x, y);
      window.__lastClick = 'X=' + Math.round(x) + ',Y=' + Math.round(y) + ',HIT=' + (hit ? 1 : 0) + ',W=' + Math.round(rect.width) + ',H=' + Math.round(rect.height);
      if (!hit) return;
      var now = performance.now();
      if (now - lastPulse > 800) {
        lastPulse = now;
        flock.triggerPulse(e.clientX / window.innerWidth, e.clientY / window.innerHeight);
        if (window.Guide) window.Guide.notify('scatter');
      }
    });
    hero.addEventListener('pointerleave', function () { inRange = false; rangeChangedAt = performance.now(); flock.clearMouse(); });
    hero.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') { inRange = false; rangeChangedAt = performance.now(); flock.clearMouse(); } });
  }

  /* ---------- 离散整数翻页：activeIndex ∈ [0,5] + 胶片帧替换过场 ---------- */
  var LAST = 5;
  var CHAPTER_COLORS = ['#B40B0A', '#EFECE1', '#0A1629', '#1A1210', '#E6E4DF', '#173841'];
  var NAV_COLORS = ['#F7EFEA', '#2A2621', '#F7EFEA', '#F7EFEA', '#2A2621', '#F7EFEA'];
  var NAV_BG_RGB = [[8,6,10],[239,236,225],[8,6,10],[8,6,10],[239,236,225],[8,6,10]];
  var FRAME_MS = reduced ? 0 : 620;      // 胶片帧替换时长
  var COLOR_MS = reduced ? 0 : 800;      // 背景与导航色插值时长
  var FRAME_SLIDE = 8.5;                 // 侧滑幅度（%）
  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var smooth = function (t) { t = clamp01(t); return t * t * (3 - 2 * t); };
  var easeOut = function (t) { return 1 - Math.pow(1 - clamp01(t), 3); };
  var hex2rgb = function (h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
  function rgbStr(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + a + ')'; }
  function lerpRgb(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  var activeIndex = 0;
  var trans = null, colorAnim = null, animRaf = 0;
  var curColor = hex2rgb(CHAPTER_COLORS[0]);
  var curInk = hex2rgb(NAV_COLORS[0]);
  var curBg = NAV_BG_RGB[0].slice();
  var chapterEls = D.chapters.map(function (c) { return document.getElementById(c.id); });
  chapterEls.forEach(function (el) {
    if (!el) return;
    Array.prototype.forEach.call(el.querySelectorAll('[data-in]'), function (node) {
      var k = parseFloat(String(node.dataset.in).split(',')[0]);
      node.style.setProperty('--in-delay', (isFinite(k) ? clamp(k / 0.5, 0, 1) * 0.42 : 0).toFixed(3));
    });
  });
  var filmbar = document.getElementById('filmbar');
  var filmFrames = Array.prototype.slice.call(document.querySelectorAll('#filmbarFrames .film-frame-btn'));
  var frameWipe = document.getElementById('frameWipe');
  var topNav = document.getElementById('topNav');

  function dialogOpen() {
    return !document.getElementById('directory').hidden || !document.getElementById('cmdModal').hidden || !document.getElementById('ticketModal').hidden;
  }
  function setChapterClasses() {
    for (var i = 0; i < chapterEls.length; i++) {
      var el = chapterEls[i];
      el.classList.toggle('is-active', i === activeIndex);
      el.style.removeProperty('--slide-x');
      el.style.removeProperty('--expo');
      el.style.opacity = '';
      if (i !== activeIndex) el.classList.remove('is-leaving', 'is-entering', 'is-frames', 'is-entered');
    }
  }
  function playEntrance(idx) {
    var el = chapterEls[idx];
    if (!el) return;
    el.classList.remove('is-entered');
    void el.offsetWidth;
    requestAnimationFrame(function () { el.classList.add('is-entered'); });
  }
  function applyScene() {
    var rs = document.documentElement.style;
    curColor = hex2rgb(CHAPTER_COLORS[activeIndex]);
    curInk = hex2rgb(NAV_COLORS[activeIndex]);
    curBg = NAV_BG_RGB[activeIndex].slice();
    rs.setProperty('--world-color', rgbStr(curColor, 1));
    rs.setProperty('--nav-ink', rgbStr(curInk, 1));
    rs.setProperty('--nav-bg', rgbStr(curBg, .46));
    rs.setProperty('--hero-edge', '0');
    rs.setProperty('--place', String(activeIndex));

    // 01 章：仅 activeIndex===0 渲染并运行 flock / heroWaves；返回时 setScroll(0) 完整复原
    var ch1On = activeIndex === 0;
    if (ch1On) flock.setScroll(0);
    else flock.clearMouse();
    flock.setVisible(ch1On); heroWaves.setVisible(ch1On);
    syncHeroLoop();

    var ch3On = activeIndex === 2;
    nightSky.setVisible(ch3On); window.Chapters.setNightVisibility(ch3On);
    aboutWaves.setVisible(activeIndex === 5);
    window.Chapters.setSketchProgress(activeIndex === 1 ? 1 : 0.12);

    document.body.dataset.chapter = String(activeIndex + 1);
    filmFrames.forEach(function (b, k) {
      if (k === activeIndex) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    filmbar.style.setProperty('--cursor', String(activeIndex));
    topNav.style.opacity = '1';
    filmbar.style.opacity = '1';
    if (window.Guide) {
      window.Guide.setChapter(activeIndex + 1);
      window.Guide.notify('chapter', { chapter: activeIndex + 1, progress: 0.5 });
    }
    if (!trans) setChapterClasses();
  }

  function scheduleAnim() { if (!animRaf) animRaf = requestAnimationFrame(tickAnim); }
  function finishFrame() {
    if (!trans) return;
    var to = trans.to, from = trans.from;
    var outEl = chapterEls[from], inEl = chapterEls[to];
    if (outEl) {
      outEl.classList.remove('is-leaving', 'is-frames', 'is-entered');
      outEl.style.opacity = '';
      outEl.style.removeProperty('--slide-x');
      outEl.style.removeProperty('--expo');
    }
    if (inEl) {
      inEl.classList.remove('is-entering', 'is-frames');
      inEl.classList.add('is-active');
      inEl.style.opacity = '';
      inEl.style.removeProperty('--slide-x');
      inEl.style.removeProperty('--expo');
    }
    frameWipe.classList.remove('is-active');
    filmbar.classList.remove('is-turning');
    frameWipe.style.removeProperty('--frame-tone');
    playEntrance(to);
    if (window.Chronicle) { if (to === 4) window.Chronicle.enter(); else window.Chronicle.reset(); }
    trans = null;
  }
  function finishColors() {
    if (!colorAnim) return;
    curColor = colorAnim.toC.slice(); curInk = colorAnim.toI.slice(); curBg = colorAnim.toB.slice();
    var rs = document.documentElement.style;
    rs.setProperty('--world-color', rgbStr(curColor, 1));
    rs.setProperty('--nav-ink', rgbStr(curInk, 1));
    rs.setProperty('--nav-bg', rgbStr(curBg, .46));
    colorAnim = null;
  }
  function tickAnim(now) {
    animRaf = 0;
    if (trans) {
      var el = now - trans.t0, p = clamp01(el / FRAME_MS);
      var sm = smooth(p), eo = easeOut(p), dir = trans.dir;
      var outEl = chapterEls[trans.from], inEl = chapterEls[trans.to];
      if (outEl) {
        outEl.style.setProperty('--slide-x', (-dir * FRAME_SLIDE * sm).toFixed(2) + '%');
        outEl.style.opacity = (1 - sm).toFixed(3);
        outEl.style.setProperty('--expo', (Math.sin(Math.PI * p) * .32).toFixed(3));
      }
      if (inEl) {
        inEl.style.setProperty('--slide-x', (dir * FRAME_SLIDE * (1 - eo)).toFixed(2) + '%');
        inEl.style.opacity = sm.toFixed(3);
        inEl.style.setProperty('--expo', (Math.sin(Math.PI * p) * .22).toFixed(3));
      }
      frameWipe.style.setProperty('--frame-tone', (Math.sin(Math.PI * clamp01(el / 520)) * .55).toFixed(3));
      if (p >= 1) finishFrame();
    }
    if (colorAnim) {
      var cp = smooth(clamp01((now - colorAnim.t0) / COLOR_MS));
      curColor = lerpRgb(colorAnim.fromC, colorAnim.toC, cp);
      curInk = lerpRgb(colorAnim.fromI, colorAnim.toI, cp);
      curBg = lerpRgb(colorAnim.fromB, colorAnim.toB, cp);
      var rs = document.documentElement.style;
      rs.setProperty('--world-color', rgbStr(curColor, 1));
      rs.setProperty('--nav-ink', rgbStr(curInk, 1));
      rs.setProperty('--nav-bg', rgbStr(curBg, .46));
      if (cp >= 1) finishColors();
    }
    if (trans || colorAnim) scheduleAnim();
  }
  function cancelAnim() { finishFrame(); finishColors(); }
  function go(idx, rapid) {
    idx = Math.round(clamp(idx, 0, LAST));
    if (dialogOpen() || trans) return;      // 过场期间锁输入防连点错乱
    if (idx === activeIndex) return;
    var from = activeIndex, dir = idx > from ? 1 : -1;
    activeIndex = idx;
    if (reduced) {
      applyScene(); setChapterClasses(); playEntrance(idx);
      if (window.Chronicle) { if (idx === 4) window.Chronicle.enter(); else window.Chronicle.reset(); }
      return;
    }
    trans = { from: from, to: idx, dir: dir, t0: performance.now() };
    colorAnim = { t0: performance.now(), fromC: curColor.slice(), toC: hex2rgb(CHAPTER_COLORS[idx]),
      fromI: curInk.slice(), toI: hex2rgb(NAV_COLORS[idx]), fromB: curBg.slice(), toB: NAV_BG_RGB[idx].slice() };
    applyScene();
    var outEl = chapterEls[from], inEl = chapterEls[idx];
    if (outEl) { outEl.classList.remove('is-active', 'is-entered'); outEl.classList.add('is-leaving', 'is-frames'); outEl.style.opacity = '1'; }
    if (inEl) { inEl.classList.remove('is-active', 'is-entered'); inEl.classList.add('is-entering', 'is-frames'); inEl.style.opacity = '0'; }
    frameWipe.classList.add('is-active');
    frameWipe.style.setProperty('--frame-tone', dir > 0 ? '.42' : '.58');
    filmbar.classList.add('is-turning');
    scheduleAnim();
  }
  function gotoChapter(id) {
    var idx = parseInt(String(id).replace('ch-', ''), 10) - 1;
    if (idx >= 0 && idx <= LAST) go(idx, true);
  }
  function step(dir) {
    var n = activeIndex + dir;
    if (n > LAST) n = 0;       // 06 再前进 → 01
    else if (n < 0) n = LAST;
    go(n);
  }

  function initStageInput() {
    // 胶片帧点击 + 原生 Tab/Enter 键盘操作（aria-current / aria-label 见 index.html）
    filmFrames.forEach(function (b) {
      b.addEventListener('click', function () { go(parseInt(b.dataset.go, 10), true); });
    });

    window.addEventListener('keydown', function (e) {
      if (dialogOpen() || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (activeIndex === 3 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return; // 放映室左右键留给胶片切换
      if (activeIndex === 4 && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        if (!e.repeat && window.Chronicle) window.Chronicle.step(e.key === 'ArrowDown' ? 1 : -1);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === 'ArrowDown') { e.preventDefault(); if (!e.repeat) step(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key === 'ArrowUp') { e.preventDefault(); if (!e.repeat) step(-1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(LAST); }
    });
    document.querySelectorAll('a[href^="#ch-"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var idx = parseInt(a.getAttribute('href').replace('#ch-', ''), 10) - 1;
        if (idx >= 0 && idx <= LAST) { e.preventDefault(); go(idx, true); }
      });
    });
  }

  /* ---------- 纪念票与邮箱 ---------- */
  function initAboutActions() {
    document.getElementById('copyEmail').addEventListener('click', function () {
      copyText(D.identity.email, '邮箱已复制：' + D.identity.email);
      document.getElementById('copyStatus').textContent = '已复制 ' + D.identity.email;
      if (window.Guide) window.Guide.notify('copyEmail');
    });
    document.getElementById('openTicket').addEventListener('click', function () {
      document.getElementById('ticketModal').hidden = false;
    });
    document.querySelectorAll('[data-close="ticket"]').forEach(function (b) {
      b.addEventListener('click', function () { document.getElementById('ticketModal').hidden = true; });
    });
  }

  /* ---------- 命令面板 + rumbling 彩蛋 ---------- */
  var cmdSelected = 0, cmdItems = [];
  function openCmd() {
    document.getElementById('cmdModal').hidden = false;
    var inp = document.getElementById('cmdInput');
    inp.value = ''; inp.focus();
    renderCmd('');
    if (window.Guide) window.Guide.notify('cmd');
  }
  function closeCmd() { document.getElementById('cmdModal').hidden = true; }
  function renderCmd(q) {
    cmdItems = D.commands.filter(function (c) { return c.label.toLowerCase().indexOf(q.toLowerCase()) >= 0; });
    if (q.toLowerCase().indexOf('rumbling') >= 0 && !cmdItems.some(function (c) { return c.action === 'rumbling'; })) {
      cmdItems.push({ label: 'rumbling · 惊散鸟群', action: 'rumbling' });
    }
    cmdSelected = 0;
    var ul = document.getElementById('cmdList');
    ul.innerHTML = '';
    cmdItems.forEach(function (c, i) {
      var li = document.createElement('li');
      li.textContent = c.label;
      li.className = i === 0 ? 'is-selected' : '';
      li.addEventListener('click', function () { runCmd(c); });
      ul.appendChild(li);
    });
  }
  function runCmd(c) {
    if (!c) return;
    closeCmd();
    switch (c.action) {
      case 'goto': gotoChapter(c.target); break;
      case 'copy-email': copyText(D.identity.email, '邮箱已复制：' + D.identity.email); if (window.Guide) window.Guide.notify('copyEmail'); break;
      case 'open-github': window.open(D.identity.githubUrl, '_blank', 'noopener'); break;
      case 'rumbling': triggerRumbling(); break;
      case 'guide-home': if (window.Guide) window.Guide.home(); toast('小人已回到右下角'); break;
    }
  }
  function triggerRumbling() {
    var ov = document.getElementById('rumbleOverlay');
    ov.classList.remove('is-active');
    void ov.offsetWidth;
    ov.classList.add('is-active');
    flock.rumble();
    toast('The Rumbling — 鸟群惊散又重聚');
    if (window.Guide) window.Guide.notify('rumbling');
  }
  function initCmd() {
    document.querySelectorAll('[data-close="cmd"]').forEach(function (b) { b.addEventListener('click', closeCmd); });
    var inp = document.getElementById('cmdInput');
    inp.addEventListener('input', function () { renderCmd(inp.value); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { cmdSelected = Math.min(cmdSelected + 1, cmdItems.length - 1); highlightCmd(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { cmdSelected = Math.max(cmdSelected - 1, 0); highlightCmd(); e.preventDefault(); }
      else if (e.key === 'Enter') {
        if (inp.value.trim().toLowerCase() === 'rumbling') { closeCmd(); triggerRumbling(); }
        else runCmd(cmdItems[cmdSelected]);
        e.preventDefault();
      }
    });
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd(); return; }
      if (e.key === 'Escape') { closeCmd(); closeDirectory(); document.getElementById('ticketModal').hidden = true; cancelAnim(); applyScene(); return; }
      if (activeIndex === 3) {
        if (e.key === 'ArrowLeft') { window.Chapters.setFilm((window.Chapters.getFilm() - 1 + D.projects.length) % D.projects.length); if (window.Guide) window.Guide.notify('film'); }
        if (e.key === 'ArrowRight') { window.Chapters.setFilm((window.Chapters.getFilm() + 1) % D.projects.length); if (window.Guide) window.Guide.notify('film'); }
      }
    });
    // 章节内关键动作：架构节点点选、胶片翻页（不改 chapters.js 内容）
    document.addEventListener('click', function (e) {
      if (!window.Guide) return;
      if (e.target.closest('.arch-node')) window.Guide.notify('archNode');
      else if (e.target.closest('.film-frame, #filmPrev, #filmNext')) window.Guide.notify('film');
    });
  }

  function initResize() {
    var timer = 0, lastW = window.innerWidth, lastH = window.innerHeight;
    function handleResize() {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var w = window.innerWidth, h = window.innerHeight;
        if (w === lastW && h === lastH) return;
        lastW = w; lastH = h;
        var wasMobile = isMobile;
        isMobile = w <= 700 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        flock.isMobile = isMobile;
        flock.rebuild();
        heroWaves.resize(); heroWaves.render();
        syncHeroLoop();
        aboutWaves.resize(); aboutWaves.render();
        nightSky.resize(); nightSky.render();
        if (wasMobile !== isMobile) { window.Chapters.setNightReduced(reduced); }
        if (window.Chronicle) window.Chronicle.layout();
        applyScene();
      }, 160);
    }
    window.addEventListener('resize', handleResize);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(handleResize);
      ro.observe(document.getElementById('ch-1'));
    }
    setTimeout(handleResize, 350);
  }

  function boot() {
    initScene();
    var forceTier = parseInt(new URLSearchParams(location.search).get('tier'), 10);
    if (forceTier >= 0 && forceTier <= 2) flock.tier = forceTier;
    window.Chapters.init();
    window.Ticket.init();
    initDirectory();
    initDetails();
    initNav();
    initPointer();
    initAboutActions();
    initCmd();
    // 支持 ?chapter=N 直接定位；?place= 兼容映射到整数章
    var qsBoot = new URLSearchParams(location.search);
    var chQ = parseInt(qsBoot.get('chapter'), 10);
    var diagPlace = parseFloat(qsBoot.get('place'));
    if (chQ >= 1 && chQ <= D.chapters.length) activeIndex = chQ - 1;
    else if (isFinite(diagPlace) && diagPlace >= 0 && diagPlace <= LAST) activeIndex = Math.round(diagPlace);
    document.body.dataset.chapter = String(activeIndex + 1);
    document.querySelectorAll('.hero-bg,.paper-texture,.night-sky,.about-sea').forEach(function (el) { el.classList.add('parallax-bg'); });
    document.querySelectorAll('.hero-rock,.night-mountains,.about-figure').forEach(function (el) { el.classList.add('parallax-fg'); });
    if (window.Guide) window.Guide.init({
      onCopyEmail: function () { copyText(D.identity.email, '邮箱已复制：' + D.identity.email); },
      // 同款 nearBird 命中准入门控，防止桌宠悬停绕过局部滑流限制
      onPointerMove: function (x, y) {
        if (activeIndex !== 0) return;
        var hero = document.getElementById('ch-1');
        var rect = hero.getBoundingClientRect();
        var lx = x - rect.left, ly = y - rect.top;
        if (lx < 0 || ly < 0 || lx > rect.width || ly > rect.height || !nearBird(hero, lx, ly, 56)) {
          flock.clearMouse(); return;
        }
        flock.setMouse(x, y, 16, 0);
      }
    });
    initStageInput();
    initResize();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        flock.setPaused(true); heroWaves.setPaused(true); aboutWaves.setPaused(true);
        nightSky.setPaused(true); window.Chapters.setNightPaused(true); syncHeroLoop();
      } else if (!paused) {
        flock.setPaused(false); heroWaves.setPaused(false); aboutWaves.setPaused(false);
        nightSky.setPaused(false); window.Chapters.setNightPaused(false); syncHeroLoop();
      }
    });
    applyScene();
    setChapterClasses();
    playEntrance(activeIndex);
    if (window.Chronicle) { if (activeIndex === 4) window.Chronicle.enter(); else window.Chronicle.reset(); }
    window.App = {
      toast: toast, rumbling: triggerRumbling, openCmd: openCmd, go: go,
      flock: flock, waves: heroWaves, guide: window.Guide,
      getPlace: function () { return activeIndex; },
      getScene: function () { return { place: activeIndex, target: activeIndex, vel: 0, glideTo: false, chapter: activeIndex + 1, transitioning: !!trans }; },
      getFps: function () { return flock.getFps(); },
      getEngine: function () { return { mode: flock.mode, total: flock.num, active: flock.getActive(), tier: flock.tier, fps: Math.round(flock.fps) }; }
    };
    var qs = new URLSearchParams(location.search);
    if (qs.get('test') === 'motion') {
      var fired = false;
      setInterval(function () {
        if (!fired && flock.time >= 1.8) { fired = true; flock.triggerPulse(0.45, 0.38); }
      }, 40);
    }
    var sweepInfo = '', sweepFrames = 0, sweepErr = '';
    if (qs.get('test') === 'sweep') {
      var t0 = performance.now(), sf = 0, smin = 999;
      function sweep() {
        try {
        var p = (performance.now() - t0) / 1000;
        if (p <= 3) {
          var x = window.innerWidth * (0.22 + 0.56 * (p / 3));
          var y = window.innerHeight * 0.40 + Math.sin(p * 6.2) * window.innerHeight * 0.13;
          flock.setMouse(x, y, 20, Math.cos(p * 6.2) * 12);
          sf++; sweepFrames = sf;
          if (flock.fps > 0) smin = Math.min(smin, flock.fps);
          requestAnimationFrame(sweep);
        } else {
          flock.clearMouse();
          sweepInfo = ' SWEEP_FRAMES=' + sf + ' SWEEP_MIN=' + Math.round(smin);
        }
        } catch (err) { sweepErr = ' ERR=' + err.message; }
      }
      setInterval(sweep, 16);
    }
    if (qs.get('fps') === '1') {
      setInterval(function () {
        document.title = 'FPS=' + Math.round(flock.fps) + ' MODE=' + flock.mode + ' N=' + flock.tierCount() + ' TIER=' + flock.tier + ' T=' + flock.time.toFixed(1) + ' RUN=' + (heroLoop.running ? 1 : 0) + ' HIT=' + flock.hit.toFixed(2) + ' V=' + window.innerWidth + 'x' + window.innerHeight + ' C=' + (window.__lastClick || '-') + ' SF=' + sweepFrames + sweepInfo + sweepErr + ' CH=' + (activeIndex + 1) + ' TRANS=' + (trans ? 1 : 0) + ' FOCUS=' + (window.Chronicle ? window.Chronicle.getFocus() + 1 : 0) + ' G=' + (window.Guide ? JSON.stringify(window.Guide.state()) : 'none');
      }, 400);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
