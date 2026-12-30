/* 全局编排：导航、滚动、交互、命令面板、彩蛋 */
(function () {
  'use strict';
  var D = window.SITE_DATA;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isMobile = window.innerWidth <= 700 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  var paused = false;
  var flock, heroWaves, aboutWaves, nightSky;
  var activeChapter = 1;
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

  /* ---------- 连续空间长卷：place ∈ [0,5]，惯性漫游（单一 rAF） ---------- */
  var LAST = 5;
  var CHAPTER_COLORS = ['#B40B0A', '#EFECE1', '#0A1629', '#1A1210', '#E6E4DF', '#173841'];
  var NAV_COLORS = ['#F7EFEA', '#2A2621', '#F7EFEA', '#F7EFEA', '#2A2621', '#F7EFEA'];
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp01(t); return t * t * (3 - 2 * t); }
  function easeOut(t) { return 1 - Math.pow(1 - clamp01(t), 3); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function hex2rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mixHex(a, b, t) {
    var ca = hex2rgb(a), cb = hex2rgb(b);
    return 'rgb(' + Math.round(ca[0] + (cb[0] - ca[0]) * t) + ',' + Math.round(ca[1] + (cb[1] - ca[1]) * t) + ',' + Math.round(ca[2] + (cb[2] - ca[2]) * t) + ')';
  }
  var place = 0, target = 0, vel = 0, glideTo = false, scrub = null;
  var sceneRaf = 0, sceneLast = 0, lastScrubX = 0, lastScrubT = 0, justDragged = false;
  var chapterEls = D.chapters.map(function (c) { return document.getElementById(c.id); });
  chapterEls.forEach(function (el, i) { if (el) el.style.setProperty('--idx', String(i)); });
  var inEls = chapterEls.map(function (el) { return Array.prototype.slice.call(el.querySelectorAll('[data-in]')); });
  var filmbar = document.getElementById('filmbar');
  var filmMarks = Array.prototype.slice.call(document.querySelectorAll('#filmbarMarks button'));
  var topNav = document.getElementById('topNav');

  function dialogOpen() {
    return !document.getElementById('directory').hidden || !document.getElementById('cmdModal').hidden || !document.getElementById('ticketModal').hidden;
  }
  function applyScene() {
    var nearest = Math.round(clamp(place, 0, LAST));
    var ci = Math.min(LAST - 1, Math.max(0, Math.floor(clamp(place, 0, LAST))));
    var bt = smooth(place - ci);
    var rootStyle = document.documentElement.style;
    rootStyle.setProperty('--world-color', mixHex(CHAPTER_COLORS[ci], CHAPTER_COLORS[ci + 1], bt));
    rootStyle.setProperty('--nav-ink', mixHex(NAV_COLORS[ci], NAV_COLORS[ci + 1], bt));
    rootStyle.setProperty('--hero-edge', reduced ? '0' : smooth(clamp01(place / 0.62)).toFixed(3));
    rootStyle.setProperty('--place', place.toFixed(4));

    // 鸟群 morph 随长卷第一段滑出进度连续变化（仅改映射曲线，不触碰 flock.js 主体）
    var heroP = reduced ? Math.min(1.1, place) : clamp01(place / 0.92) * 1.1;
    flock.setScroll(heroP);
    syncHeroLoop();

    var ch1On = place < 1.12;
    flock.setVisible(ch1On); heroWaves.setVisible(ch1On);
    var ch3On = place > 1.40 && place < 3.45;
    nightSky.setVisible(ch3On); window.Chapters.setNightVisibility(ch3On);
    aboutWaves.setVisible(place > 4.45);

    var p2 = reduced ? 1 : clamp01(0.74 - Math.abs(place - 1) * 1.2);
    window.Chapters.setSketchProgress(Math.max(0.12, Math.min(1, 0.12 + easeOut(clamp01((p2 - 0.08) / 0.58)) * 0.88)));

    // 六段并列于长卷：不做 opacity 交叉淡入淡出，仅极轻景深与元素级错峰
    var moving = Math.abs(vel) > 0.002 || !!glideTo;
    for (var i = 0; i < D.chapters.length; i++) {
      var ad = Math.abs(place - i);
      var el = chapterEls[i];
      el.style.setProperty('--local', (place - i).toFixed(4));
      el.style.setProperty('--walk-dim', (moving && !reduced ? Math.min(0.10, ad * 0.05) : 0).toFixed(3));
      el.style.setProperty('--cam-blur', (moving && !reduced ? Math.min(0.5, Math.abs(vel) * 16) : 0).toFixed(2) + 'px');

      var p = reduced ? 1 : clamp01(0.95 - ad * 0.85);
      var q = reduced ? 0 : clamp01(ad * 1.6);
      var els = inEls[i];
      for (var j = 0; j < els.length; j++) {
        var node = els[j];
        var ia = node.dataset.in.split(','), v = easeOut(clamp01((p - (+ia[0])) / Math.max(0.001, (+ia[1]) - (+ia[0]))));
        var dy = (1 - v) * 28, sc = 0.985 + v * 0.015;
        if (node.dataset.out) {
          var oa = node.dataset.out.split(',');
          var fo = 1 - easeOut(clamp01((q - (+oa[0])) / Math.max(0.001, (+oa[1]) - (+oa[0]))));
          v *= fo; dy -= (1 - fo) * 26;
        }
        node.style.setProperty('--in-op', v.toFixed(3));
        node.style.setProperty('--in-y', dy.toFixed(1) + 'px');
        node.style.setProperty('--in-sc', sc.toFixed(4));
      }
    }

    // 第 05 章：图片 + 文字上下浮现由本章连续进度 local 驱动（仅在 #ch-5 内生效）
    if (window.Chronicle && window.Chronicle.update) window.Chronicle.update(place - 4);
    if (nearest + 1 !== activeChapter) {
      activeChapter = nearest + 1;
      document.body.dataset.chapter = String(activeChapter);
      filmMarks.forEach(function (b, k) { if (k === nearest) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      document.querySelectorAll('.chapter-counter .rail').forEach(function (r) { r.style.setProperty('--ch-rail', (nearest / LAST * 100) + '%'); });
      if (window.Guide) {
        window.Guide.setChapter(activeChapter);
        window.Guide.notify('chapter', { chapter: activeChapter, progress: clamp01(0.5 + (place - nearest)) });
      }
    }
    filmbar.style.setProperty('--cursor', (clamp(place, 0, LAST) / LAST * 100).toFixed(2) + '%');
    topNav.style.opacity = '1';
    filmbar.style.opacity = '1';
  }

  function scheduleScene() { if (!sceneRaf) sceneRaf = requestAnimationFrame(drawScene); }
  function drawScene(ms) {
    sceneRaf = 0;
    if (!sceneLast) sceneLast = ms;
    var dt = Math.min(0.05, Math.max(0.008, (ms - sceneLast) / 1000));
    sceneLast = ms;
    var stepK = dt * 60, busy = false;
    if (!scrub && !reduced && !dialogOpen()) {
      if (glideTo) {
        var diff = target - place;
        vel += diff * 0.0028 * stepK;
        vel *= Math.pow(0.935, stepK);
        vel = clamp(vel, -0.048, 0.048);
        place = clamp(place + vel * stepK, 0, LAST);
        if (Math.abs(diff) < 0.002 && Math.abs(vel) < 0.0008) {
          place = target; vel = 0; glideTo = false;
        } else busy = true;
      } else if (Math.abs(vel) > 0.00012) {
        vel *= Math.pow(0.93, stepK);
        place += vel * stepK;
        if (place < 0) { place = 0; vel = -vel * 0.35; }
        if (place > LAST) { place = LAST; vel = -vel * 0.35; }
        // 靠近整幕时轻吸附，不强制跳转
        if (Math.abs(vel) < 0.0016) {
          var nr = Math.round(place);
          if (Math.abs(place - nr) < 0.16) vel += (nr - place) * 0.0014 * stepK;
        }
        busy = true;
      }
    }
    applyScene();
    if (busy || scrub) scheduleScene();
  }
  function cancelAnim() { glideTo = false; vel = 0; target = place; }
  function go(to, rapid) {
    to = Math.round(clamp(to, 0, LAST));
    if (dialogOpen()) return;
    target = to;
    if (reduced) { place = to; vel = 0; glideTo = false; applyScene(); return; }
    glideTo = true;
    vel = clamp((to - place) * 0.03, -0.042, 0.042);
    scheduleScene();
  }
  function gotoChapter(id) {
    var idx = parseInt(String(id).replace('ch-', ''), 10) - 1;
    if (idx >= 0 && idx <= LAST) go(idx, true);
  }
  function step(dir) {
    var n = target + dir;
    if (n > LAST) n = 0;       // 06 再前进 → 长卷平滑滑回 01
    else if (n < 0) n = LAST;
    go(n);
  }

  function updateRail() {
    var bar = filmbar.getBoundingClientRect();
    var a = filmMarks[0].getBoundingClientRect(), b = filmMarks[LAST].getBoundingClientRect();
    if (!bar.width) return;
    filmbar.style.setProperty('--rail-left', (a.left + a.width / 2 - bar.left).toFixed(1) + 'px');
    filmbar.style.setProperty('--rail-right', (bar.right - (b.left + b.width / 2)).toFixed(1) + 'px');
  }
  function filmVal(x) {
    var a = filmMarks[0].getBoundingClientRect(), b = filmMarks[LAST].getBoundingClientRect();
    return clamp((x - (a.left + a.width / 2)) / Math.max(1, (b.left + b.width / 2) - (a.left + a.width / 2)), 0, 1) * LAST;
  }
  function initStageInput() {
    updateRail();
    // 滚轮施加惯性与摩擦，可停在任意位置
    window.addEventListener('wheel', function (e) {
      if (dialogOpen() || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      e.preventDefault();
      if (scrub) return;
      var d = e.deltaY * (e.deltaMode ? 30 : 1);
      if (reduced) { step(d > 0 ? 1 : -1); return; }
      if (place >= LAST - 0.02 && d > 0) { go(0); return; }
      if (place <= 0.02 && d < 0) { go(LAST); return; }
      glideTo = false;
      vel = clamp(vel + d * 0.000045, -0.032, 0.032);
      target = Math.round(place);
      scheduleScene();
    }, { passive: false });

    var touchY = 0, touchX = 0;
    window.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1 || e.target.closest('button, a, .guide-chat, .detail-panel, .modal, .chronicle-item')) return;
      touchY = e.touches[0].clientY; touchX = e.touches[0].clientX;
    }, { passive: true });
    window.addEventListener('touchend', function (e) {
      if (dialogOpen() || !e.changedTouches.length || !touchY) return;
      var dy = touchY - e.changedTouches[0].clientY, dx = touchX - e.changedTouches[0].clientX;
      if (Math.abs(dy) > 45 && Math.abs(dy) > Math.abs(dx)) {
        if (reduced) step(dy > 0 ? 1 : -1);
        else {
          if (place >= LAST - 0.02 && dy > 0) { go(0); touchY = 0; return; }
          if (place <= 0.02 && dy < 0) { go(LAST); touchY = 0; return; }
          glideTo = false;
          vel = clamp(-dy * 0.00075, -0.030, 0.030);
          target = Math.round(place);
          scheduleScene();
        }
      }
      touchY = 0;
    }, { passive: true });

    filmbar.addEventListener('pointerdown', function (e) {
      if (dialogOpen() || e.button !== 0) return;
      cancelAnim();
      lastScrubX = e.clientX; lastScrubT = performance.now();
      scrub = { id: e.pointerId, x0: e.clientX, moved: false, vel: 0 };
    });
    filmbar.addEventListener('pointermove', function (e) {
      if (!scrub || scrub.id !== e.pointerId) return;
      if (!scrub.moved && Math.abs(e.clientX - scrub.x0) < 4) return;
      if (!scrub.moved) { scrub.moved = true; filmbar.classList.add('is-seeking'); filmbar.setPointerCapture(e.pointerId); }
      var now = performance.now(), dt = Math.max(8, now - lastScrubT);
      scrub.vel = clamp((filmVal(e.clientX) - filmVal(lastScrubX)) / dt * 10, -0.035, 0.035);
      lastScrubX = e.clientX; lastScrubT = now;
      place = filmVal(e.clientX); applyScene();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) {
      filmbar.addEventListener(ev, function (e) {
        if (!scrub || scrub.id !== e.pointerId) return;
        var moved = scrub.moved, v = scrub.vel; scrub = null; filmbar.classList.remove('is-seeking');
        if (moved) {
          justDragged = true;
          vel = reduced ? 0 : v;
          target = Math.round(place);
          glideTo = false;
          scheduleScene();
          setTimeout(function () { justDragged = false; }, 80);
        }
      });
    });
    filmbar.addEventListener('click', function (e) { if (justDragged) { e.preventDefault(); e.stopPropagation(); } }, true);
    filmMarks.forEach(function (b) {
      b.addEventListener('click', function () { if (!justDragged) go(parseInt(b.dataset.go, 10), true); });
    });

    window.addEventListener('keydown', function (e) {
      if (dialogOpen() || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (activeChapter === 4 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return; // 放映室左右键留给胶片切换
      if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].indexOf(e.key) >= 0) { e.preventDefault(); if (!e.repeat) step(1); }
      else if (['ArrowUp', 'ArrowLeft', 'PageUp'].indexOf(e.key) >= 0) { e.preventDefault(); if (!e.repeat) step(-1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(LAST); }
    });
    window.addEventListener('dblclick', function (e) {
      if (glideTo && !e.target.closest('button, a, .modal, .guide-chat')) { cancelAnim(); applyScene(); }
    });
    document.querySelectorAll('a[href^="#ch-"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var idx = parseInt(a.getAttribute('href').replace('#ch-', ''), 10) - 1;
        if (idx >= 0 && idx <= LAST) { e.preventDefault(); go(idx, true); }
      });
    });
    document.querySelectorAll('.chapter-scroll').forEach(function (el) {
      el.style.cursor = 'pointer';
      el.addEventListener('click', function () { step(1); });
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
      if (activeChapter === 4) {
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
        updateRail(); applyScene();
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
    // 支持 ?chapter=N 直接定位（固定舞台 place 定位），先于引导初始化
    var qsBoot = new URLSearchParams(location.search);
    var chQ = parseInt(qsBoot.get('chapter'), 10);
    if (chQ >= 1 && chQ <= D.chapters.length) {
      place = chQ - 1; target = place; activeChapter = chQ;
      document.body.dataset.chapter = String(chQ);
    }
    document.querySelectorAll('.hero-bg,.paper-texture,.night-sky,.about-sea').forEach(function (el) { el.classList.add('parallax-bg'); });
    document.querySelectorAll('.hero-rock,.night-mountains,.about-figure').forEach(function (el) { el.classList.add('parallax-fg'); });
    if (window.Guide) window.Guide.init({
      onCopyEmail: function () { copyText(D.identity.email, '邮箱已复制：' + D.identity.email); },
      onPointerMove: function (x, y) { flock.setMouse(x, y, 16, 0); }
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
    var diagPlace = parseFloat(qsBoot.get('place'));
    if (isFinite(diagPlace) && diagPlace >= 0 && diagPlace <= LAST) { place = diagPlace; target = Math.round(place); applyScene(); }
    window.App = {
      toast: toast, rumbling: triggerRumbling, openCmd: openCmd, go: go,
      flock: flock, waves: heroWaves, guide: window.Guide,
      getPlace: function () { return place; },
      getScene: function () { return { place: place, target: target, vel: vel, glideTo: glideTo, chapter: activeChapter }; },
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
        document.title = 'FPS=' + Math.round(flock.fps) + ' MODE=' + flock.mode + ' N=' + flock.tierCount() + ' TIER=' + flock.tier + ' T=' + flock.time.toFixed(1) + ' RUN=' + (heroLoop.running ? 1 : 0) + ' HIT=' + flock.hit.toFixed(2) + ' V=' + window.innerWidth + 'x' + window.innerHeight + ' C=' + (window.__lastClick || '-') + ' SF=' + sweepFrames + sweepInfo + sweepErr + ' PLACE=' + place.toFixed(2) + ' GLIDE=' + (glideTo ? 1 : 0) + ' G=' + (window.Guide ? JSON.stringify(window.Guide.state()) : 'none');
      }, 400);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
