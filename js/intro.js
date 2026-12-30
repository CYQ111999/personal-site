/* 11 秒全屏电影入场：原创 Canvas 2D 镜头状态机（rim→line→dot→peak→boom→push→look→pull→dock）
 * 与 guide.js 共用同一 drawCharacter() 角色绘制函数，仅通过镜头投影与表情参数驱动。
 * 零外部依赖；跳过 / Esc / ?intro= 冻结 / reduced-motion 静态降级。
 */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var qs = new URLSearchParams(location.search);
  var KEY = { rim: 0, line: 0.5, dot: 1.1, peak: 3.6, hush: 4.1, boom: 4.6, push: 5.6, tilt: 6.35, pull: 9.3, dock: 10.7, end: 11.0 };
  var SESSION_KEY = 'whale_guide_choice';
  var stage, canvas, ctx, off, offCtx, redOff, redCtx, cyanOff, cyanCtx, skipBtn;
  var active = false, t0 = 0, raf = 0, frozen = null, W = 0, H = 0, dpr = 1;
  var A, B, B2, C, C2, D, F;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function linear(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function io2(t) { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function io3(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function out3(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function out4(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 4); }
  function elastic(t) { t = clamp(t, 0, 1); return t >= 1 ? 1 : 1 - Math.exp(-6.2 * t) * Math.cos(11 * t); }
  function mixCam(a, b, k) {
    return {
      scale: Math.exp(mix(Math.log(a.scale), Math.log(b.scale), k)), // 指数插值
      cx: mix(a.cx, b.cx, k), cy: mix(a.cy, b.cy, k),
      roll: mix(a.roll, b.roll, k), pan: [mix(a.pan[0], b.pan[0], k), mix(a.pan[1], b.pan[1], k)],
      dark: mix(a.dark, b.dark, k), rim: mix(a.rim, b.rim, k), shade: mix(a.shade, b.shade, k)
    };
  }
  // 右下 dock 显式坐标，与 styles.css .guide-dock / .guide-avatar 像素级一致（画布扩大但角色视觉尺寸不变）
  function dockTarget() {
    var mobile = W <= 700;
    var right = 0;
    var bottom = mobile ? 71 : clamp(H * 0.16 - 49, 78, 110);
    var avW = mobile ? 130 : 180, avH = mobile ? 152 : 210;
    var scale = mobile ? 0.29167 : 0.4;
    return { x: W - right - avW / 2, y: H - bottom - avH / 2, scale: scale };
  }
  function shots() {
    var base = Math.min(W / 240, H / 250);
    var s = W <= 700 ? 0.88 : 1;
    // 机位中心对齐双眼中心（120,96），而非头顶
    var common = { cx: 120, cy: 96, roll: 0, pan: [0, 0] };
    // C 机位：头直径 = 124 * base * 2.05 ≈ 0.63W（1440×900 下约 915px），脸占屏 60–70%，四周留黑场
    A = Object.assign({}, common, { scale: base * 1.65 * s, dark: 0.98, rim: 0.30, shade: 0.92 });
    B = Object.assign({}, common, { scale: base * 1.78 * s, dark: 0.84, rim: 0.72, shade: 0.78 });
    B2 = Object.assign({}, common, { scale: base * 1.92 * s, dark: 0.00, rim: 0.30, shade: 0.35 });
    C = Object.assign({}, common, { scale: base * 2.05 * s, dark: 0.00, rim: 0.00, shade: 0.24 });
    C2 = Object.assign({}, common, { scale: base * 1.98 * s, dark: 0.00, rim: 0.00, shade: 0.24 });
    D = { scale: base * 0.56 * s, cx: 120, cy: 125, roll: 0, pan: [0, 0], dark: 0, rim: 0, shade: 0.16 };
    var t = dockTarget();
    F = { scale: t.scale, cx: 120, cy: 125, roll: 0,
      pan: [0, 0], dark: 0, rim: 0, shade: 0.10, targetX: t.x, targetY: t.y };
  }
  function willPlay() {
    if (reduced) return false;
    var g = qs.get('guide');
    if (g === 'gate' || g === 'tour' || g === 'silent' || g === 'chat' || qs.get('instant') === '1') return false;
    if (qs.has('intro')) return true;
    var saved = '';
    try { saved = sessionStorage.getItem(SESSION_KEY) || ''; } catch (e) {}
    return saved !== 'tour' && saved !== 'silent';
  }
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    off.width = canvas.width; off.height = canvas.height;
    redOff.width = Math.round(canvas.width * 0.5); redOff.height = Math.round(canvas.height * 0.5);
    cyanOff.width = redOff.width; cyanOff.height = redOff.height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    shots();
  }
  function cameraAt(t) {
    var cam;
    if (t < KEY.peak) cam = mixCam(A, B, io2(linear(t, KEY.rim, KEY.peak)));
    else if (t < KEY.hush) cam = mixCam(B, B, out3(linear(t, KEY.peak, KEY.hush)));
    else if (t < KEY.boom) cam = mixCam(B, B2, smooth(linear(t, KEY.hush, KEY.boom)));
    else if (t < KEY.push) cam = mixCam(B2, C, out4(linear(t, KEY.boom, KEY.push)));
    else if (t < KEY.pull) cam = mixCam(C, C2, io3(linear(t, KEY.push, KEY.tilt + 0.3)));
    else if (t < KEY.dock) cam = mixCam(C2, D, io3(linear(t, KEY.pull, KEY.dock)));
    else cam = mixCam(D, F, io3(linear(t, KEY.dock, KEY.end)));
    // 呼吸 sway + boom 后 0.7s 抖动衰减
    var sway = t < KEY.boom ? (1 - io2(linear(t, 0, 2.6))) : 0;
    cam.roll += sway * 0.008 * Math.sin(t * 0.23) + (t > KEY.tilt && t < KEY.pull ? Math.sin((t - KEY.tilt) * 1.5) * 0.11 : 0);
    cam.scale *= 1 + sway * 0.01 * Math.sin(t * 0.19 + 1);
    cam.pan[0] += sway * 0.006 * Math.sin(t * 0.31 + 2);
    cam.pan[1] += sway * 0.005 * Math.sin(t * 0.27);
    if (t >= KEY.boom && t < KEY.boom + 0.7) {
      var sh = (1 - (t - KEY.boom) / 0.7);
      cam.pan[0] += Math.sin(t * 97) * 0.014 * sh;
      cam.pan[1] += Math.cos(t * 113) * 0.011 * sh;
    }
    // 落位弧线：从画面中心沿贝塞尔飞向右下角
    if (t >= KEY.dock) {
      var k = io3(linear(t, KEY.dock, KEY.end));
      var x0 = W / 2, y0 = H / 2;
      var x = (1 - k) * (1 - k) * x0 + 2 * (1 - k) * k * (W * 0.72) + k * k * F.targetX;
      var y = (1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * (H * 0.30) + k * k * F.targetY;
      cam.screenX = x; cam.screenY = y + (k > 0.85 ? Math.sin((k - 0.85) / 0.15 * Math.PI) * -10 : 0);
    } else {
      cam.screenX = W / 2 + cam.pan[0] * H;
      cam.screenY = H / 2 - cam.pan[1] * H;
    }
    return cam;
  }
  function faceAt(t) {
    var f = { mode: '', darkness: 0, rim: 0, lineLen: 0, dotOpen: 0, dotPulse: 0,
      glow: 0, eyeGlow: 0, pupilScale: 1, windowRefl: false, gaze: { x: 0, y: 0 },
      pose: 'idle', blink: 1, head: 0, mouth: 0, armR: -0.10 };
    if (t < 0.20) {
      f.mode = 'rim'; f.darkness = 0.98; f.rim = 0.25 + 0.35 * smooth(linear(t, 0, 0.20));
    } else if (t < KEY.dot) {
      f.mode = 'line'; f.lineLen = smooth(linear(t, 0.20, 0.58));
      f.darkness = 0.96; f.rim = 0.65 + 0.2 * f.lineLen; f.glow = 0.9;
    } else if (t < KEY.peak) {
      f.mode = 'dot'; f.dotOpen = 0.45 + 0.55 * smooth(linear(t, KEY.dot, KEY.dot + 0.8));
      f.dotPulse = Math.pow(Math.sin((t - KEY.dot) * (1.6 + (t - KEY.dot) * 0.35)), 2);
      f.darkness = mix(0.94, 0.80, linear(t, KEY.dot, KEY.peak));
      f.rim = 0.78; f.glow = 0.9;
    } else if (t < KEY.hush) {
      var k = elastic(linear(t, KEY.peak, KEY.peak + 0.5));
      f.mode = 'peak'; f.darkness = mix(0.22, 0.04, out3(linear(t, KEY.peak, KEY.hush)));
      f.rim = 0.9; f.glow = 0.95; f.eyeGlow = 0.35; f.pupilScale = 0.72 + 0.48 * k;
      f.pose = 'surprise';
    } else if (t < KEY.boom) {
      var fl = ((t > 4.20 && t < 4.27) || (t > 4.42 && t < 4.47)) ? 0.28 : 0;
      f.mode = 'peak'; f.darkness = mix(0.04, 0.72, linear(t, KEY.hush, KEY.boom)) + fl;
      f.rim = 0.35; f.eyeGlow = 0.18; f.pose = 'surprise'; f.blink = 0.32;
    } else if (t < KEY.push) {
      var bk = linear(t, KEY.boom, KEY.push);
      f.mode = 'wake'; f.darkness = 0; f.rim = 0.20; f.glow = 1;
      f.eyeGlow = 0.9 * (1 - bk * 0.6);
      f.pupilScale = bk < 0.16 ? mix(0.45, 1.32, smooth(bk / 0.16)) : mix(1.32, 1.0, out3((bk - 0.16) / 0.84));
      f.pose = bk > 0.55 ? 'smile' : 'surprise';
      f.blink = (t > 5.22 && t < 5.34) ? 0.08 : 1;
      f.windowRefl = bk > 0.65;
    } else if (t < KEY.pull) {
      var lk = t - KEY.push;
      f.mode = 'curious'; f.windowRefl = true; f.eyeGlow = 0.14;
      f.pose = 'idle'; f.head = Math.sin(lk * 1.1) * 0.10;
      // 6 次弹性视线扫视
      var sweep = [0.85, -0.9, 0.65, -0.75, 0.9, -0.4];
      var idx = Math.min(5, Math.floor(lk / 0.56));
      var local = clamp((lk - idx * 0.56) / 0.48, 0, 1);
      var prev = idx > 0 ? sweep[idx - 1] : 0;
      f.gaze = { x: mix(prev, sweep[idx], elastic(local)), y: Math.sin(lk * 1.7) * 0.22 };
      f.blink = (t > 6.45 && t < 6.56) || (t > 8.25 && t < 8.36) ? 0.08 : 1;
      f.mouth = 0;
    } else {
      var pk = linear(t, KEY.pull, KEY.end);
      f.mode = 'happy'; f.windowRefl = pk < 0.25; f.pose = 'wave';
      f.mouth = 1; f.armR = -1.15; f.head = -0.05; f.gaze = { x: 0, y: 0 };
    }
    f.hideBody = t < KEY.boom + 0.20;
    return f;
  }
  function glitchStrength(t) {
    var g = 0;
    if (t >= KEY.boom && t < KEY.boom + 0.34) g = Math.pow(1 - (t - KEY.boom) / 0.34, 1.3);
    if (t >= 4.9 && t < 5.12) g = Math.max(g, 0.45 * (1 - (t - 4.9) / 0.22));
    return g;
  }
  function drawFrame(t) {
    var cam = cameraAt(t), f = faceAt(t), g = glitchStrength(t);
    var p = Object.assign({}, window.Guide.POSES[f.pose] || window.Guide.POSES.idle);
    p.head = f.head; p.eye = f.blink; p.mouth = f.mouth; p.armR = f.armR;
    var drawScale = cam.scale * (1 + 2 * cam.shade * 0); // shade 交由暗场叠加，不改主体比例
    var c = {
      scale: drawScale, cx: cam.cx, cy: cam.cy, clip: null,
      screenX: cam.screenX, screenY: cam.screenY, roll: cam.roll
    };
    // 背景：黑场 + 极暗球面环境光
    offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    offCtx.fillStyle = '#050406';
    offCtx.fillRect(0, 0, W, H);
    var bg = offCtx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * 0.68);
    bg.addColorStop(0, 'rgba(30,42,54,' + (0.18 + f.rim * 0.16).toFixed(3) + ')');
    bg.addColorStop(1, 'rgba(5,4,6,0)');
    offCtx.fillStyle = bg; offCtx.fillRect(0, 0, W, H);

    // 共用原创角色绘制函数，由镜头参数投影（贴轮廓光环在 drawCharacter 内常驻绘制）
    window.Guide.renderCharacter(offCtx, W, H, false, t, p, {
      camera: c,
      dpr: dpr,
      noGaze: true,
      gazeOverride: f.gaze,
      forceBlink: f.blink !== 1 ? f.blink : undefined,
      noFringe: g < 0.02,
      intro: {
        hideBody: f.hideBody,
        mode: f.mode, darkness: f.darkness, rim: f.rim,
        lineLen: f.lineLen, dotOpen: f.dotOpen, dotPulse: f.dotPulse,
        glow: f.glow, eyeGlow: f.eyeGlow, pupilScale: f.pupilScale,
        windowRefl: f.windowRefl
      }
    });

    // 合成到主画布：分离红/青通道 RGB 错位 + 强水平撕裂 + 扫描线 + 闪白 + 径向冲击波
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(off, 0, 0, W, H);
    if (g > 0.01) {
      var dx = 3 + g * 28;
      // 半分辨率红/青通道，降低软件渲染开销
      [ [redCtx, '#FF4D6D'], [cyanCtx, '#4DE8FF'] ].forEach(function (pair) {
        pair[0].setTransform(0.5, 0, 0, 0.5, 0, 0);
        pair[0].globalCompositeOperation = 'source-over';
        pair[0].clearRect(0, 0, W, H);
        pair[0].drawImage(off, 0, 0, W, H);
        pair[0].globalCompositeOperation = 'multiply';
        pair[0].fillStyle = pair[1]; pair[0].fillRect(0, 0, W, H);
      });
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = Math.min(0.72, 0.20 + g * 0.52);
      ctx.drawImage(redOff, -dx, 0, W, H);
      ctx.drawImage(cyanOff, dx, 0, W, H);
      ctx.restore();
      ctx.fillStyle = 'rgba(120,230,255,' + (g * 0.10).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
      var strips = Math.round(5 + g * 14);
      for (var i = 0; i < strips; i++) {
        var sy = ((Math.sin((i + 1) * 78.233 + Math.floor(t * 28)) * 43758.5453) % 1 + 1) % 1 * H;
        var sh = 5 + ((i * 11) % 24);
        var ox = (Math.sin(i * 12.9 + t * 41) * 54) * g;
        ctx.drawImage(off, 0, sy * dpr, off.width, sh * dpr, ox, sy, W, sh);
        if (i % 3 === 0) {
          ctx.save(); ctx.globalAlpha = 0.20;
          ctx.drawImage(i % 2 ? redOff : cyanOff, 0, sy * dpr * 0.5, redOff.width, sh * dpr * 0.5, -ox * 0.7, sy, W, sh);
          ctx.restore();
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.22, g * 0.24).toFixed(3) + ')';
      for (var y = 0; y < H; y += 5) ctx.fillRect(0, y, W, 1.5);
    }
    if (t >= KEY.boom && t < KEY.boom + 0.55) {
      var bk = (t - KEY.boom) / 0.55;
      var fa = Math.pow(1 - bk, 2.4) * 0.74;
      var fg = ctx.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, Math.max(W, H) * (0.30 + bk * 0.95));
      fg.addColorStop(0, 'rgba(255,255,255,' + fa.toFixed(3) + ')');
      fg.addColorStop(0.45, 'rgba(210,245,255,' + (fa * 0.55).toFixed(3) + ')');
      fg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H);
      // 双层径向冲击波（青白 + 淡洋红）
      ctx.strokeStyle = 'rgba(184,240,255,' + ((1 - bk) * 0.84).toFixed(3) + ')';
      ctx.lineWidth = 3.4 * (1 - bk) + 0.6;
      ctx.beginPath(); ctx.arc(W / 2, H / 2, 40 + bk * Math.max(W, H) * 0.72, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,77,141,' + ((1 - bk) * 0.36).toFixed(3) + ')';
      ctx.lineWidth = 1.6 * (1 - bk) + 0.4;
      ctx.beginPath(); ctx.arc(W / 2, H / 2, 20 + bk * Math.max(W, H) * 0.52, 0, Math.PI * 2); ctx.stroke();
    }
  }
  function finish() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(raf); raf = 0;
    stage.hidden = true;
    stage.classList.remove('is-active');
    if (window.Guide && window.Guide.showGate) window.Guide.showGate();
  }
  function loop(now) {
    if (!active) return;
    var t = frozen !== null ? frozen : clamp((now - t0) / 1000, 0, KEY.end);
    drawFrame(t);
    if (t >= KEY.end) { finish(); return; }
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (reduced) return;
    stage = document.getElementById('introStage');
    canvas = document.getElementById('introCanvas');
    skipBtn = document.getElementById('introSkip');
    if (!stage || !canvas || !window.Guide) return;
    ctx = canvas.getContext('2d');
    off = document.createElement('canvas'); offCtx = off.getContext('2d');
    redOff = document.createElement('canvas'); redCtx = redOff.getContext('2d');
    cyanOff = document.createElement('canvas'); cyanCtx = cyanOff.getContext('2d');
    skipBtn.addEventListener('click', finish);
    document.addEventListener('keydown', function (e) { if (active && e.key === 'Escape') finish(); });
    window.addEventListener('resize', function () { if (active) { resize(); if (frozen !== null) drawFrame(frozen); } });
    var fq = parseFloat(qs.get('intro'));
    frozen = isFinite(fq) ? clamp(fq, 0, KEY.end - 0.01) : null;
    active = true;
    stage.hidden = false;
    stage.classList.add('is-active');
    resize();
    if (frozen !== null) drawFrame(frozen);
    else { t0 = performance.now(); raf = requestAnimationFrame(loop); }
  }
  window.Intro = { willPlay: willPlay, start: start, skip: finish, keys: KEY, active: function () { return active; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { if (willPlay()) start(); });
  else if (willPlay()) start();
})();
