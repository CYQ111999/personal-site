/* 引导小人 v2：原创白色圆头立体角色 + 14 种插值动作 + 开场序列 + 触发式反应
 * 独立轻量 Canvas 2D，不并入 01 章 WebGL 主循环；零外部依赖、离线可用。
 * 角色造型、动作帧与全部台词均为原创程序化绘制，仅借鉴「圆头小人 + 唤醒选择 + 章节台词 + 右下常驻」模式。
 */
(function () {
  'use strict';

  var D = window.SITE_DATA;
  var L = D.guideLines;
  var SESSION_KEY = 'whale_guide_choice';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isMobile = window.innerWidth <= 700;
  var opts = {};

  var gateEl, dockEl, gateCanvas, dockCanvas, gateCtx, dockCtx, flyCanvas, flyCtx;
  var speechEl, chatEl, chipsEl, answerEl, copyEl, chatCloseEl, avatarEl, navGuideEl;
  var gateLineEl, gateChoicesEl, gateSkipEl;
  var mode = 'silent', muted = false, gateOpen = false, chatOpen = false;
  var activeChapter = 1, expr = 'idle', pose = 'idle';
  var lastText = '', shown = {}, improvIdx = 0;
  var pending = [], speechTimer = 0;
  var running = false, raf = 0, t0 = 0;
  var qsInstant = false;

  /* ---------- 时间线状态 ---------- */
  var introDone = false;
  var fly = null; // { t, dur, from, to, mode }
  var landStart = -999;
  var gazeX = 0, gazeY = 0, targetGazeX = 0, targetGazeY = 0;
  var headRot = 0, targetHeadRot = 0, bodyLean = 0;
  var distanceBack = 0; // 鼠标靠近时轻微后仰
  var lastInput = performance.now(), idleStage = 0, idleStart = 0;
  var lastReactAt = {}, lastHighAt = 0;
  var poseFrom = null, poseTo = null, poseStart = 0, poseDur = 240;

  /* ---------- 桌宠式交互状态：全屏自由拖放 + 惯性甩动 ---------- */
  var PET_POS_KEY = 'whale_guide_pet_pos';
  var petHover = false, petDown = false, petDragActive = false, petSuppressClick = false;
  var petDownAt = 0, petDownX = 0, petDownY = 0, petLongTimer = 0;
  var petMoveLastX = 0, petMoveLastY = 0, petStartOffX = 0, petStartOffY = 0;
  var petTargetX = 0, petTargetY = 0, petDragVx = 0, petDragVy = 0;
  var petOffX = 0, petOffY = 0, petVelX = 0, petVelY = 0;
  var petFree = false, petGlide = false, petHomeAnim = false, petTilt = 0;
  var petSway = 0, petSwayVel = 0, petScareBack = 0;
  var petPrev = null, petPrevDist = -1, petNearAt = 0, lastPetAt = -9999;

  /* ---------- 14 种动作参数（头/眼/手/脚/身体协调） ---------- */
  var POSES = {
    idle:     { head: 0,   lean: 0,    armL: 0.10, armR: -0.10, eye: 1,    mouth: 0, lift: 0,   foot: 0,   brow: 0 },
    blink:    { head: 0,   lean: 0,    armL: 0.10, armR: -0.10, eye: 0.06, mouth: 0, lift: 0,   foot: 0,   brow: 0 },
    smile:    { head: 0.04,lean: 0,    armL: 0.16, armR: -0.24, eye: 0.94, mouth: 1, lift: 0.1, foot: 0,   brow: 0.05 },
    wave:     { head: -0.05,lean: -0.02,armL: 0.10,armR: -1.05, eye: 1,    mouth: 1, lift: 0.85,foot: 0.1, brow: 0.05 },
    nod:      { head: 0.20,lean: 0.03, armL: 0.12, armR: -0.14, eye: 0.92, mouth: 1, lift: 0,   foot: 0,   brow: 0.04 },
    shake:    { head: -0.18,lean: 0,   armL: 0.20, armR: -0.20, eye: 1,    mouth: 2, lift: 0,   foot: 0,   brow: -0.08 },
    surprise: { head: -0.09,lean: -0.09,armL: -0.42,armR: 0.42, eye: 1.22, mouth: 2, lift: 0.45,foot: 0,   brow: 0.32 },
    facepalm: { head: 0.16,lean: 0.10, armL: 0.06, armR: -1.02, eye: 0.10, mouth: 3, lift: 1.0, foot: 0,   brow: -0.20 },
    cheer:    { head: -0.05,lean: -0.05,armL: -1.05,armR: 1.05, eye: 1,    mouth: 4, lift: 0.9, foot: 0.5, brow: 0.2 },
    think:    { head: 0.19,lean: 0.04, armL: 0.18, armR: -0.62, eye: 0.86, mouth: 3, lift: 0.35,foot: 0,   brow: -0.1 },
    point:    { head: -0.08,lean: 0.08,armL: 0.14, armR: -1.28, eye: 1,    mouth: 1, lift: 0.55,foot: 0.2, brow: 0.08 },
    peek:     { head: 0.16,lean: 0.15, armL: -0.35,armR: -0.48, eye: 1.12, mouth: 2, lift: 0.15,foot: 0,   brow: 0.18 },
    spin:     { head: 0.10,lean: 0,    armL: -0.90,armR: 0.90,  eye: 1,    mouth: 4, lift: 0.8, foot: 0.8, brow: 0.2 },
    sleepy:   { head: 0.24,lean: 0.10, armL: 0.22, armR: -0.22, eye: 0.12, mouth: 4, lift: 0,   foot: 0,   brow: -0.18 }
  };
  var EXPR_POSE = {
    calm: 'idle', idle: 'idle', blink: 'blink', smile: 'smile', wave: 'wave',
    nod: 'nod', shake: 'shake', surprise: 'surprise', facepalm: 'facepalm',
    cheer: 'cheer', think: 'think', point: 'point', peek: 'peek', spin: 'spin', sleepy: 'sleepy'
  };

  function clearPendingTimers() {
    pending.forEach(function (id) { clearTimeout(id); });
    pending = [];
  }
  function later(fn, ms) {
    var id = setTimeout(function () {
      pending = pending.filter(function (x) { return x !== id; });
      fn();
    }, ms);
    pending.push(id);
    return id;
  }
  function once(id) { if (shown[id]) return false; shown[id] = true; return true; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function bezier(a, b, c, d, t) {
    var u = 1 - t;
    return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
  }
  function currentPose(t) {
    if (!poseFrom || !poseTo) return POSES[pose] || POSES.idle;
    var k = easeOut(clamp((performance.now() - poseStart) / poseDur, 0, 1));
    var out = {};
    Object.keys(POSES.idle).forEach(function (key) {
      out[key] = key === 'mouth'
        ? (k < 0.5 ? poseFrom[key] : poseTo[key])
        : mix(poseFrom[key], poseTo[key], k);
    });
    return out;
  }
  function setPose(next, holdMs, dur) {
    var target = EXPR_POSE[next] || next;
    if (!POSES[target] || target === pose) return;
    poseFrom = currentPose(0);
    pose = target;
    expr = target;
    poseTo = POSES[target];
    poseStart = performance.now();
    poseDur = reduced ? 1 : (dur || 240);
    if (holdMs) later(function () { if (pose === target) setPose('idle', 0, 280); }, holdMs);
    if (reduced || muted) drawAll(0);
  }
  function react(key, fn, cooldown, priority) {
    var now = performance.now();
    if (now - (lastReactAt[key] || -9999) < (cooldown || 1000)) return;
    if (priority !== 'high' && now - lastHighAt < 900) return;
    lastReactAt[key] = now;
    if (priority === 'high') lastHighAt = now;
    fn();
  }
  function syncLoop() {
    var need = !reduced && !muted && !document.hidden && (gateOpen || !dockEl.hidden || (fly && fly.active));
    if (need && !running) {
      running = true;
      t0 = performance.now();
      raf = requestAnimationFrame(loop);
    } else if (!need && running) {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      drawAll(0);
    }
  }
  function loop(now) {
    if (!running) return;
    drawAll((now - t0) / 1000);
    raf = requestAnimationFrame(loop);
  }

  /* ---------- 原创立体角色绘制：按参考 White 逐帧校准 ---------- */
  // 窄钟形身体：头下直接衔接，底宽 ≤58（240 单位坐标），底部雾化渐隐，无颈无脚无裙摆
  function bodyPath(ctx) {
    ctx.beginPath();
    ctx.moveTo(104, 140);
    ctx.bezierCurveTo(102, 168, 95, 202, 91, 236);
    ctx.quadraticCurveTo(90, 250, 120, 250);
    ctx.quadraticCurveTo(150, 250, 149, 236);
    ctx.bezierCurveTo(145, 202, 138, 168, 136, 140);
    ctx.closePath();
  }
  // 正圆略扁白色球体，直径 124，头占整体可见高度约 57%
  function headPath(ctx) {
    ctx.beginPath();
    ctx.ellipse(120, 90, 62, 62, 0, 0, Math.PI * 2);
    ctx.closePath();
  }
  // 仅动作时从身体侧面伸出的白色圆润短臂，无指手套、无萌化圆手
  function drawArm(ctx, sx, sy, angle, paper, flip) {
    var ex = sx + Math.sin(angle) * 36 * (flip ? -1 : 1);
    var ey = sy - Math.cos(angle) * 36;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = paper ? '#FFFDF8' : '#FAF7F3';
    ctx.lineWidth = 9.5;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    if (paper) { ctx.strokeStyle = '#2A2420'; ctx.lineWidth = 1.6; ctx.stroke(); }
    ctx.restore();
    return { x: ex, y: ey };
  }
  /* ---------- 赛博光影：脉动光环 / 能量涟漪 / 微尘与扫描线 ---------- */
  var ripples = [], energy = 0;
  function ripple(strong) {
    if (reduced) return;
    ripples.push({ at: performance.now(), dur: strong ? 880 : 660, strong: !!strong });
    energy = Math.min(1, energy + (strong ? 0.9 : 0.55));
  }
  // 身体两侧轮廓开放路径（不含雾化底边），光环沿头+身体完整轮廓贴附
  function bodyGlowPath(ctx) {
    ctx.beginPath();
    ctx.moveTo(104, 140);
    ctx.bezierCurveTo(102, 168, 95, 202, 91, 236);
    ctx.quadraticCurveTo(90, 248, 102, 250);
    ctx.moveTo(136, 140);
    ctx.bezierCurveTo(138, 168, 145, 202, 149, 236);
    ctx.quadraticCurveTo(150, 248, 138, 250);
  }
  // 极淡暗色径向衬底：半径 ≤104，在画布边界处 alpha 精确为 0；只填渐变外接正方形，杜绝方框痕迹
  function drawBackdrop(ctx, paper, intro) {
    if (intro && intro.darkness > 0.4) return;
    var g = ctx.createRadialGradient(120, 142, 10, 120, 142, 104);
    if (paper) {
      g.addColorStop(0, 'rgba(42,52,62,.20)');
      g.addColorStop(0.55, 'rgba(42,52,62,.09)');
      g.addColorStop(1, 'rgba(42,52,62,0)');
    } else {
      g.addColorStop(0, 'rgba(8,6,10,.16)');
      g.addColorStop(0.62, 'rgba(8,6,10,.08)');
      g.addColorStop(1, 'rgba(8,6,10,0)');
    }
    ctx.fillStyle = g; ctx.fillRect(16, 38, 208, 208);
  }
  // 常驻「贴轮廓光环」：4 层外扩描边 + 阴影辉光 + 微错位洋红赛博边；3.5s 呼吸 + energy 瞬强
  function drawAura(ctx, t, paper, e, intro, headAngle, camScale, stretch) {
    var breath = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.80); // 周期约 3.5s
    var k = (0.86 + 0.20 * breath) * (1 + 0.42 * e);
    if (intro && intro.darkness > 0.5) k *= 0.62; // 暗场 rim 阶段收敛为暗场轮廓光
    var blurK = 1 / Math.sqrt(Math.max(1, camScale || 1));
    var layers = [
      { w: 30, a: 0.08, c: '140,216,255' },
      { w: 20, a: 0.18, c: '156,226,255' },
      { w: 12, a: 0.34, c: '198,242,255' },
      { w: 6,  a: 0.55, c: '207,244,255' }
    ];
    ctx.save();
    if (stretch) {
      var st = Math.min(0.28, Math.abs(stretch));
      ctx.translate(120, 172); ctx.scale(1 + st, 1 - st * 0.35); ctx.translate(-120, -172);
    }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    layers.forEach(function (L, idx) {
      var w = L.w * (0.95 + 0.10 * breath + 0.12 * e);
      var alpha = Math.min(paper ? 0.20 : 0.72, L.a * (paper ? 0.34 : 1) * k);
      ctx.strokeStyle = 'rgba(' + (paper ? '60,84,98' : L.c) + ',' + alpha.toFixed(3) + ')';
      ctx.lineWidth = w;
      // 仅最外层做一次高斯模糊，内层为清晰渐变描边：保持贴轮廓光晕观感，显著降低软件渲染开销
      ctx.shadowColor = paper ? 'rgba(40,55,68,.28)' : 'rgba(150,230,255,.65)';
      ctx.shadowBlur = (idx === 0 && !paper) ? (14 + 10 * breath + 8 * e) * blurK : 0;
      bodyGlowPath(ctx); ctx.stroke();
      ctx.save();
      ctx.translate(120, 150); ctx.rotate(clamp(headAngle || 0, -0.16, 0.16)); ctx.translate(-120, -150);
      headPath(ctx); ctx.stroke();
      ctx.restore();
    });
    ctx.translate(2, -1);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,90,150,' + Math.min(paper ? .06 : .18, (paper ? .05 : .16) * k).toFixed(3) + ')';
    ctx.lineWidth = 4.5;
    bodyGlowPath(ctx); ctx.stroke();
    ctx.save();
    ctx.translate(120, 150); ctx.rotate(clamp(headAngle || 0, -0.16, 0.16)); ctx.translate(-120, -150);
    headPath(ctx); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }
  function drawRipples(ctx, paper) {
    if (reduced) return;
    var now = performance.now();
    ripples = ripples.filter(function (r) { return now - r.at < r.dur; });
    ripples.forEach(function (r) {
      var k = (now - r.at) / r.dur;
      var rad = 34 + k * (r.strong ? 108 : 82);
      ctx.save();
      ctx.strokeStyle = paper ? 'rgba(70,90,105,' + ((1 - k) * 0.16).toFixed(3) + ')'
        : 'rgba(184,240,255,' + ((1 - k) * 0.62).toFixed(3) + ')';
      ctx.lineWidth = 1.4 - k * 0.8;
      ctx.beginPath(); ctx.ellipse(120, 172, rad, rad * 0.72, 0, 0, Math.PI * 2); ctx.stroke();
      if (r.strong) {
        ctx.strokeStyle = paper ? 'rgba(70,90,105,' + ((1 - k) * 0.09).toFixed(3) + ')'
          : 'rgba(255,77,141,' + ((1 - k) * 0.26).toFixed(3) + ')';
        ctx.lineWidth = 0.9 - k * 0.5;
        ctx.beginPath(); ctx.ellipse(120, 172, rad * 0.66, rad * 0.48, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    });
  }
  function drawDust(ctx, t, paper, e) {
    if (reduced || paper) return;
    for (var i = 0; i < 14; i++) {
      var ph = (t * (0.16 + (i % 3) * 0.05) + i * 0.097) % 1;
      var ang = i * 0.45 + t * 0.35;
      var x = 120 + Math.cos(ang) * (62 + (i % 5) * 9);
      var y = 244 - ph * 200;
      var a = (1 - ph) * (i % 4 === 0 ? 0.52 : 0.44);
      ctx.fillStyle = i % 4 === 0 ? 'rgba(255,120,170,' + (a * 0.55).toFixed(3) + ')'
        : 'rgba(184,240,255,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x, y, 1.1 + (i % 3) * 0.35, 0, Math.PI * 2); ctx.fill();
    }
    // 扫描线仅在能量激活时出现，静态门/右下常驻不产生杂散横线
    if (e > 0.05) {
      var sy = (t * 42) % 270;
      ctx.fillStyle = 'rgba(184,240,255,' + (0.045 * e).toFixed(3) + ')';
      ctx.fillRect(-10, sy, 260, 1.0);
      ctx.fillStyle = 'rgba(184,240,255,' + (0.032 * e).toFixed(3) + ')';
      ctx.fillRect(-10, (sy + 135) % 270, 260, 0.9);
    }
  }

  // 四格窗形环境反射：双眼使用同一光源方向（不镜像），带十字窗棂、柔和渐变与双层高光
  function drawWindowRefl(ctx, ex, ey, rx, ry) {
    var wx = ex - rx * 0.30, wy = ey - ry * 0.18;
    var ww = rx * 0.98, wh = ry * 0.90;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
    var wg = ctx.createLinearGradient(wx - ww / 2, wy - wh / 2, wx + ww / 2, wy + wh / 2);
    wg.addColorStop(0, 'rgba(255,255,255,.98)');
    wg.addColorStop(0.52, 'rgba(214,242,255,.94)');
    wg.addColorStop(1, 'rgba(128,190,232,.82)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(wx - ww / 2 + 1.2, wy - wh / 2);
    ctx.quadraticCurveTo(wx, wy - wh / 2 - 1.1, wx + ww / 2 - 1.2, wy - wh / 2);
    ctx.lineTo(wx + ww / 2, wy + wh / 2);
    ctx.quadraticCurveTo(wx, wy + wh / 2 + 1.1, wx - ww / 2, wy + wh / 2);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(18,26,38,.88)';
    ctx.lineWidth = Math.max(0.75, rx * 0.075);
    ctx.beginPath();
    ctx.moveTo(wx, wy - wh / 2); ctx.lineTo(wx, wy + wh / 2);
    ctx.moveTo(wx - ww / 2, wy); ctx.lineTo(wx + ww / 2, wy);
    ctx.stroke();
    ctx.lineWidth = Math.max(0.5, rx * 0.045);
    ctx.strokeStyle = 'rgba(255,126,104,.42)';
    ctx.beginPath(); ctx.moveTo(wx - ww / 2, wy - wh / 2); ctx.lineTo(wx - ww / 2, wy + wh / 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(140,235,255,.50)';
    ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy - wh / 2); ctx.lineTo(wx + ww / 2, wy + wh / 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.96)';
    ctx.beginPath(); ctx.arc(wx - ww * 0.24, wy - wh * 0.24, Math.max(0.9, rx * 0.14), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(220,248,255,.78)';
    ctx.beginPath(); ctx.arc(wx + ww * 0.30, wy + wh * 0.30, Math.max(0.55, rx * 0.075), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawCharacter(ctx, W, H, paper, t, p, opts2) {
    opts2 = opts2 || {};
    var dpr = opts2.dpr || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var s = Math.min(W / 240, H / 250) * (opts2.scale || 1);
    var camScale = opts2.camera ? opts2.camera.scale : s;
    var blurK = 1 / Math.sqrt(Math.max(1, camScale));
    var breathe = reduced ? 1 : 1 + Math.sin(t * 1.96) * 0.008;
    var floatY = reduced ? 0 : Math.sin(t * 1.55) * 2.4;
    var landK = opts2.land > 0 ? Math.sin(Math.min(1, opts2.land) * Math.PI * 2) * (1 - opts2.land) * 0.10 : 0;
    var clipped = false;
    if (opts2.camera) {
      var cam = opts2.camera;
      s = cam.scale;
      var cxp = cam.screenX !== undefined ? cam.screenX : W / 2;
      var cyp = cam.screenY !== undefined ? cam.screenY : H / 2;
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (cxp - cam.cx * s), dpr * (cyp - cam.cy * s));
      if (cam.roll) { ctx.translate(cam.cx, cam.cy); ctx.rotate(cam.roll); ctx.translate(-cam.cx, -cam.cy); }
      if (cam.clip) {
        ctx.save();
        ctx.beginPath(); ctx.rect(cam.clip[0], cam.clip[1], cam.clip[2], cam.clip[3]); ctx.clip();
        clipped = true;
      }
    } else {
      var sx = (W - 240 * s) / 2, sy = (H - 250 * s) / 2 + floatY * s + (opts2.focusY || 0) * s;
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * sx, dpr * sy);
    }
    ctx.translate(120, 250);
    ctx.rotate(p.lean * 0.45 + (opts2.spin || 0));
    ctx.scale(breathe * (1 + landK), breathe * (1 - landK * 0.7));
    ctx.translate(-120, -250);

    var intro = opts2.intro || {};
    // 极淡暗色衬底 + 常驻贴轮廓青白光环 + 能量涟漪 + 微尘扫描线（入场全程保留）
    if (!opts2.noAura) {
      drawBackdrop(ctx, paper, intro);
      drawAura(ctx, t, paper, energy, intro, p.head + headRot, camScale, opts2.auraStretch);
      drawRipples(ctx, paper);
      drawDust(ctx, t, paper, energy);
    }
    // 极轻 RGB 色差边缘（≤ .03，随动作强弱轻微变化）
    if (!opts2.noFringe) {
      var fr = 1.0 + energy * 1.4;
      ctx.save(); ctx.translate(-fr, 0);
      ctx.fillStyle = 'rgba(255,77,141,.024)';
      if (!intro.hideBody) bodyPath(ctx); ctx.fill(); headPath(ctx); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.translate(fr, 0);
      ctx.fillStyle = 'rgba(184,240,255,.024)';
      if (!intro.hideBody) bodyPath(ctx); ctx.fill(); headPath(ctx); ctx.fill();
      ctx.restore();
    }

    if (!intro.hideBody) {
      // 窄钟形白色身体：上白下雾化渐隐到底透明，无腰线、无裙摆、无脚
      var bg = ctx.createLinearGradient(0, 140, 0, 250);
      bg.addColorStop(0, '#FFFFFF');
      bg.addColorStop(0.34, paper ? '#EDEAE2' : '#F4F3F1');
      bg.addColorStop(0.62, paper ? 'rgba(230,226,216,.80)' : 'rgba(225,232,238,.66)');
      bg.addColorStop(0.82, paper ? 'rgba(230,226,216,.30)' : 'rgba(200,228,242,.24)');
      bg.addColorStop(1, paper ? 'rgba(239,236,225,0)' : 'rgba(184,240,255,0)');
      ctx.fillStyle = bg; bodyPath(ctx); ctx.fill();
      var warm = ctx.createLinearGradient(0, 196, 0, 250);
      warm.addColorStop(0, 'rgba(255,150,72,0)');
      warm.addColorStop(1, paper ? 'rgba(255,150,72,.05)' : 'rgba(255,150,72,.08)');
      ctx.fillStyle = warm; bodyPath(ctx); ctx.fill();
      if (paper) { ctx.strokeStyle = 'rgba(42,36,32,.75)'; ctx.lineWidth = 1.8; bodyPath(ctx); ctx.stroke(); }
      ctx.save();
      ctx.strokeStyle = paper ? 'rgba(70,90,105,.28)' : 'rgba(210,245,255,.50)';
      ctx.lineWidth = 2.0;
      ctx.shadowColor = 'rgba(150,230,255,.65)'; ctx.shadowBlur = intro.darkness > 0.4 ? 0 : 12 * blurK;
      bodyGlowPath(ctx); ctx.stroke(); ctx.restore();

      // 仅动作时伸出短臂（常态无可见手）
      var armAngleL = p.armL + (reduced ? 0 : Math.sin(t * 1.7) * 0.02);
      var armAngleR = p.armR + (reduced ? 0 : (pose === 'wave' ? Math.sin(t * 9) * 0.12 : Math.sin(t * 1.7 + 1) * 0.02));
      if (Math.abs(armAngleL) > 0.35) drawArm(ctx, 104, 172, -armAngleL, paper, true);
      if (Math.abs(armAngleR) > 0.35) drawArm(ctx, 136, 172, armAngleR, paper, false);
    }

    // 可独立转动的头部（±12°）
    ctx.save();
    ctx.translate(120, 150);
    ctx.rotate(clamp(p.head + headRot, -0.16, 0.16));
    ctx.translate(-120, -150);
    var hg = ctx.createRadialGradient(96, 56, 8, 122, 96, 86);
    hg.addColorStop(0, '#FFFFFF');
    hg.addColorStop(0.66, paper ? '#FBF8F2' : '#FAFBFB');
    hg.addColorStop(1, paper ? '#E6DFD4' : '#E4EBF0');
    ctx.fillStyle = hg; headPath(ctx); ctx.fill();
    if (paper) { ctx.strokeStyle = '#2A2420'; ctx.lineWidth = 2.2; headPath(ctx); ctx.stroke(); }
    ctx.save(); headPath(ctx); ctx.clip();
    var hi = ctx.createRadialGradient(96, 50, 2, 96, 50, 48);
    hi.addColorStop(0, 'rgba(255,255,255,.92)'); hi.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hi; ctx.beginPath(); ctx.ellipse(96, 52, 36, 24, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    var bounce = ctx.createLinearGradient(0, 118, 0, 152);
    bounce.addColorStop(0, 'rgba(255,150,72,0)');
    bounce.addColorStop(1, paper ? 'rgba(255,150,72,.04)' : 'rgba(255,150,72,.08)');
    ctx.fillStyle = bounce; headPath(ctx); ctx.fill();
    // 青白内沿亮边 + 极淡洋红微错位轮廓光（与身体光连成一整圈）
    ctx.save();
    ctx.strokeStyle = paper ? 'rgba(60,84,98,.20)' : 'rgba(210,245,255,.75)';
    ctx.lineWidth = paper ? 1.4 : 2.3;
    ctx.shadowColor = 'rgba(150,230,255,.65)'; ctx.shadowBlur = intro.darkness > 0.4 ? 0 : (paper ? 6 : 15) * blurK;
    headPath(ctx); ctx.stroke();
    ctx.translate(1.2, 0);
    ctx.strokeStyle = paper ? 'rgba(255,90,150,.06)' : 'rgba(255,90,150,.18)';
    ctx.lineWidth = 1.0; ctx.shadowBlur = 0;
    headPath(ctx); ctx.stroke();
    ctx.restore();
    // 11 秒电影入场：暗球轮廓光与眼部辉光（仅 intro 启用）
    if (intro.darkness > 0) {
      ctx.save(); headPath(ctx); ctx.clip();
      var dg = ctx.createRadialGradient(120, 90, 22, 120, 96, 82);
      dg.addColorStop(0, 'rgba(4,6,10,' + (intro.darkness * 0.99).toFixed(3) + ')');
      dg.addColorStop(0.72, 'rgba(5,8,13,' + (intro.darkness * 0.98).toFixed(3) + ')');
      dg.addColorStop(1, 'rgba(8,16,24,' + (intro.darkness * 0.94).toFixed(3) + ')');
      ctx.fillStyle = dg; ctx.fillRect(40, 20, 160, 150);
      ctx.restore();
      if (intro.rim > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(190,238,255,' + (intro.rim * 0.88).toFixed(3) + ')';
        ctx.lineWidth = 2.0 + intro.rim * 1.4;
        ctx.shadowColor = 'rgba(120,220,255,' + (intro.rim * 0.9).toFixed(3) + ')';
        ctx.shadowBlur = (12 + intro.rim * 18) * blurK;
        headPath(ctx); ctx.stroke();
        ctx.restore();
      }
    }
    // 超大椭圆黑眼（双眼间距 0.5 头宽，位于头部中线略下），几乎无眼白
    var blinkK = reduced ? 1 : (opts2.forceBlink !== undefined ? opts2.forceBlink : p.eye);
    var pupils = opts2.gazeOverride || (opts2.noGaze ? { x: 0, y: 0 } : gaze);
    var px = clamp(pupils.x, -1, 1) * 4.2, py = clamp(pupils.y, -1, 1) * 3.4;
    [89, 151].forEach(function (ex) {
      var ey = 96;
      if (intro.mode === 'rim') return;
      if (intro.mode === 'line') {
        var lw = intro.lineLen || 0;
        ctx.save();
        ctx.strokeStyle = 'rgba(232,248,255,' + (0.92 * (intro.glow || 1)).toFixed(3) + ')';
        ctx.lineWidth = 2.8; ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(120,220,255,.95)'; ctx.shadowBlur = 10 + (intro.glow || 0) * 10;
        ctx.beginPath();
        ctx.moveTo(ex - 18 * lw, ey - 1);
        ctx.quadraticCurveTo(ex, ey + 11, ex + 18 * lw, ey - 1);
        ctx.stroke();
        if (lw > 0.45) {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath(); ctx.arc(ex - 18 * lw, ey - 1, 1.5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(ex + 18 * lw, ey - 1, 1.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        return;
      }
      if (intro.mode === 'dot') {
        var op = intro.dotOpen || 0;
        ctx.save();
        ctx.strokeStyle = 'rgba(228,246,255,' + (0.9 * (intro.glow || 1)).toFixed(3) + ')';
        ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(120,220,255,.9)'; ctx.shadowBlur = 8 + (intro.glow || 0) * 8;
        ctx.beginPath();
        ctx.moveTo(ex - 13, ey + 2 - op * 2);
        ctx.quadraticCurveTo(ex, ey + 8 + op * 3, ex + 13, ey + 2 - op * 2);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(ex + px * 0.4, ey + 3.4, (1.4 + (intro.dotPulse || 0) * 3.2) * op, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return;
      }
      if (blinkK < 0.35) {
        ctx.strokeStyle = '#141010'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ex - 12, ey + 3); ctx.quadraticCurveTo(ex, ey + (blinkK < 0.12 ? 8 : 4), ex + 12, ey + 3); ctx.stroke();
      } else {
        var ps = intro.pupilScale || 1;
        var rx = (pose === 'surprise' || pose === 'peek' ? 15.5 : 14.5) * ps;
        var ry = (pose === 'surprise' ? 22 : 20.5) * Math.min(1, blinkK) * ps;
        if (intro.eyeGlow) {
          ctx.save();
          var eg = ctx.createRadialGradient(ex, ey, 4, ex, ey, 34);
          eg.addColorStop(0, 'rgba(200,240,255,' + (intro.eyeGlow * 0.55).toFixed(3) + ')');
          eg.addColorStop(1, 'rgba(200,240,255,0)');
          ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, 34, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        // 青/红 RGB 色差描边
        ctx.save();
        ctx.strokeStyle = 'rgba(255,77,141,.32)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.ellipse(ex + px - 1.2, ey + py, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(140,235,255,.34)';
        ctx.beginPath(); ctx.ellipse(ex + px + 1.2, ey + py, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#0B0B0E';
        ctx.beginPath(); ctx.ellipse(ex + px, ey + py, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        // 四格窗形环境反射（常态与特写统一，同一光源方向）
        drawWindowRefl(ctx, ex + px, ey + py, rx, ry);
      }
    });
    // 极简嘴型：细线 / 小弧 / 小圆，不做幼态五官
    ctx.strokeStyle = '#282529'; ctx.fillStyle = '#282529'; ctx.lineWidth = 1.4;
    var m = Math.round(p.mouth);
    if (m === 2) { ctx.beginPath(); ctx.ellipse(120, 132, 3.2, 4.2, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (m === 3) { ctx.beginPath(); ctx.moveTo(115, 133); ctx.quadraticCurveTo(120, 128, 125, 133); ctx.stroke(); }
    else if (m === 4) {
      var oh = 2.0 + (reduced ? 0 : Math.sin(t * 5) * 0.7);
      ctx.beginPath(); ctx.ellipse(120, 132, 2.6, oh, 0, 0, Math.PI * 2); ctx.fill();
    } else if (m === 1) { ctx.beginPath(); ctx.moveTo(113, 129); ctx.quadraticCurveTo(120, 135, 127, 129); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(115, 131); ctx.lineTo(125, 131); ctx.stroke(); }

    // 捂脸时白色圆手盖住半边脸
    if (pose === 'facepalm') {
      ctx.save(); ctx.translate(142, 108); ctx.rotate(-0.22);
      ctx.fillStyle = paper ? '#FFFDF8' : '#F7F3EE';
      ctx.beginPath(); ctx.ellipse(0, 0, 14, 18, 0, 0, Math.PI * 2); ctx.fill();
      if (paper) { ctx.strokeStyle = '#2A2420'; ctx.lineWidth = 1.6; ctx.stroke(); }
      ctx.restore();
    }
    ctx.restore(); // head
    if (clipped) ctx.restore();
  }
  var gaze = { x: 0, y: 0 };

  // 统一 DPR 画布尺寸：CSS 显示尺寸 × min(dpr,2)（移动端 ≤1.5），绘制用 CSS 逻辑坐标
  function resizeCanvas(canvas, cssW, cssH) {
    var dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    var w = Math.max(1, Math.round(cssW * dpr)), h = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    return dpr;
  }
  function canvasMetrics(canvas, fbW, fbH) {
    var cw = canvas.clientWidth > 0 ? canvas.clientWidth : fbW;
    var ch = canvas.clientHeight > 0 ? canvas.clientHeight : fbH;
    return { w: cw, h: ch, dpr: resizeCanvas(canvas, cw, ch) };
  }

  function drawAll(t) {
    if (!gateCtx || !dockCtx) return;
    var paper = document.body.dataset.chapter === '2';
    var now = performance.now();
    petTick();
    if (!reduced) energy = Math.max(0, energy - 0.018);
    var p = currentPose(t);

    // 视线跟随 / 头转向 / 靠近后仰：每帧平滑插值写入，reduced 保持 0
    if (reduced) {
      gaze.x = gaze.y = 0;
      headRot = 0;
      bodyLean = 0;
    } else {
      gaze.x += (targetGazeX - gaze.x) * 0.15;
      gaze.y += (targetGazeY - gaze.y) * 0.15;
      headRot += (targetHeadRot - headRot) * 0.14;
      bodyLean += (distanceBack - bodyLean) * 0.14;
      p.lean += bodyLean;
    }

    if (!reduced && pose === 'idle') {
      var ph = t % 4.3;
      if (ph > 4.10) p.eye = ph > 4.21 ? 0.06 : 0.45;
    }
    if (pose === 'point') p.armR -= 0.18;

    if (gateOpen) {
      // 选择门与 11s 序列末端共用同一 drawCharacter 与尺寸基准；画布四周留足光晕余量
      var gs = canvasMetrics(gateCanvas, isMobile ? 360 : 440, isMobile ? 460 : 580);
      var gp = Object.assign({}, p);
      gp.lean -= bodyLean;
      drawCharacter(gateCtx, gs.w, gs.h, false, t, gp, { dpr: gs.dpr, scale: isMobile ? 0.86 : 0.90 });
    } else {
      var ds = canvasMetrics(dockCanvas, isMobile ? 130 : 180, isMobile ? 152 : 210);
      var land = now - landStart < 650 ? clamp((now - landStart) / 650, 0, 1) : 0;
      if (!reduced) { p.lean += petSway; if (petHover) p.head -= 0.03; }
      drawCharacter(dockCtx, ds.w, ds.h, paper, t, p, {
        dpr: ds.dpr, land: land, scale: isMobile ? 0.53846 : 0.53333,
        spin: reduced ? 0 : petTilt, auraStretch: reduced ? 0 : petVelX * 0.006
      });
    }
    if (fly && fly.active) drawFly(t, p);
  }
  function finishIntro() {
    if (introDone) return;
    introDone = true;
    gateEl.classList.remove('is-intro');
    gateEl.classList.add('is-ready');
    gateLineEl.textContent = L.gate.text;
    gateChoicesEl.removeAttribute('hidden');
    gateSkipEl.setAttribute('hidden', '');
    setPose('idle', 0);
  }
  function drawFly(t, p) {
    var k = fly.freeze !== undefined ? fly.freeze : easeOut(clamp((performance.now() - fly.t0) / fly.dur, 0, 1));
    var x = bezier(fly.from.x, fly.c1.x, fly.c2.x, fly.to.x, k);
    var y = bezier(fly.from.y, fly.c1.y, fly.c2.y, fly.to.y, k);
    var size = mix(fly.from.size, fly.to.size, k);
    if (k >= 1) {
      fly.active = false;
      flyCanvas.classList.remove('is-active');
      dockEl.hidden = false;
      landStart = performance.now();
      ripple(false);
      avatarEl.classList.remove('is-landing');
      void avatarEl.offsetWidth;
      avatarEl.classList.add('is-landing');
      syncLoop();
      if (fly.mode === 'tour') {
        setPose('point', 1400);
        if (L.chooseTour) say(L.chooseTour.text, L.chooseTour.expr, null, 3200);
        later(function () { enterChapter(activeChapter); }, 3400);
      } else {
        setPose('wave', 1100);
        if (L.chooseSolo) say(L.chooseSolo.text, L.chooseSolo.expr, null, 3200);
      }
      return;
    }
    flyCtx.setTransform(1, 0, 0, 1, 0, 0);
    flyCtx.clearRect(0, 0, flyCanvas.width, flyCanvas.height);
    drawCharacter(flyCtx, innerWidth, innerHeight, false, t, p, {
      dpr: fly.dpr,
      camera: { scale: size / 240, cx: 120, cy: 125, screenX: x, screenY: y }
    });
  }
  function startFly(choice) {
    var av = avatarEl.getBoundingClientRect();
    flyCanvas.style.width = innerWidth + 'px';
    flyCanvas.style.height = innerHeight + 'px';
    var dpr = resizeCanvas(flyCanvas, innerWidth, innerHeight);
    var from = { x: innerWidth * 0.5, y: innerHeight * 0.42, size: 200 };
    var to = { x: av.left + av.width / 2, y: av.top + av.height / 2, size: av.width };
    fly = {
      active: true, mode: choice, dpr: dpr, t0: performance.now(), dur: reduced ? 1 : (choice === 'tour' ? 1050 : 880),
      freeze: (function () { var f = parseFloat(new URLSearchParams(location.search).get('fly')); return isFinite(f) ? clamp(f, 0, 0.99) : undefined; })(),
      from: from, to: to,
      c1: { x: from.x + (to.x - from.x) * 0.22, y: from.y - innerHeight * 0.22 },
      c2: { x: from.x + (to.x - from.x) * 0.72, y: to.y + innerHeight * 0.12 }
    };
    dockEl.hidden = true;
    flyCanvas.classList.add('is-active');
    syncLoop();
  }

  /* ---------- 台词调度 ---------- */
  function say(text, exprName, id, duration) {
    if (muted || gateOpen || chatOpen) return;
    if (text === lastText && speechEl.classList.contains('is-visible')) return;
    lastText = text;
    if (id) shown[id] = true;
    speechEl.textContent = text;
    speechEl.classList.add('is-visible');
    if (exprName) setPose(exprName, 2600);
    clearTimeout(speechTimer);
    speechTimer = setTimeout(function () {
      speechEl.classList.remove('is-visible');
      lastText = '';
    }, duration || 7000);
  }
  function fireLine(line) {
    if (!line) return;
    if (performance.now() - lastPetAt < 2200) { later(function () { fireLine(line); }, 2200); return; }
    say(line.text, line.expr, line.id, 7000);
  }
  function chapterLines(ch) { return L.chapters[String(ch)] || []; }
  function enterChapter(ch, progress) {
    activeChapter = ch;
    if (muted || gateOpen || mode !== 'tour') return;
    ripple(false);
    if (ch === 2) react('shield', function () { setPose('point', 1600); }, 2000, 'high');
    else react('lead', function () { setPose('point', 1200); }, 1400);
    chapterLines(ch).forEach(function (line) {
      if (line.at === 'enter' && once(line.id)) fireLine(line);
    });
    maybeProgressLine(progress || 0);
  }
  function maybeProgressLine(progress) {
    if (muted || gateOpen || mode !== 'tour') return;
    chapterLines(activeChapter).forEach(function (line) {
      if (line.at === 'progress' && progress > 0.32 && once(line.id)) fireLine(line);
    });
    if (activeChapter === 5 && progress > 0.85 && L.finish && once('finish')) {
      say(L.finish.text, L.finish.expr, null, 6000);
    }
  }
  function onScatter() {
    if (muted || gateOpen) return;
    react('scatter', function () {
      ripple(true);
      setPose('surprise', 1950);
      if (mode === 'tour' && activeChapter === 1) {
        var b = null, c = null;
        chapterLines(1).forEach(function (l) { if (l.id === 'c1b') b = l; if (l.id === 'c1c') c = l; });
        if (b && once(b.id)) {
          fireLine(b);
          if (c) later(function () { if (activeChapter === 1 && once(c.id)) fireLine(c); }, 7400);
        }
      }
      later(function () {
        setPose('nod', 1800);
        if (mode === 'tour' && activeChapter === 1 && L.reactions.scatterReturn && once(L.reactions.scatterReturn.id)) {
          fireLine(L.reactions.scatterReturn);
        }
      }, 1900);
    }, 2200, 'high');
  }
  function onReaction(key) {
    if (muted || gateOpen) return;
    var r = L.reactions[key];
    if (!r) return;
    if (key === 'rumbling') {
      react('rumbling', function () {
        ripple(true);
        setPose('facepalm', 3600);
        say(r.text, r.expr, r.id, 5200);
      }, 2600, 'high');
      return;
    }
    react(key, function () {
      if (mode !== 'tour') { setPose(r.expr || 'smile', 2000); return; }
      if (once(r.id)) say(r.text, r.expr, r.id, 7000);
      else setPose(r.expr || 'smile', 2000);
    }, 1400, key === 'cmd' || key === 'ticket' || key === 'copyEmail' ? 'high' : 'normal');
  }
  function onAvatarTap() {
    if (gateOpen || muted) return;
    react('tap', function () {
      ripple(true);
      landStart = performance.now();
      var pool = L.improv || [];
      var item = pool.length ? pool[improvIdx++ % pool.length] : { expr: 'wave', text: '嗨。' };
      setPose(item.expr === 'calm' ? 'wave' : item.expr, 2600);
      if (mode === 'tour' && !chatOpen) say(item.text, item.expr, null, 5200);
    }, 700, 'high');
  }

  /* ---------- 问答气泡 ---------- */
  function renderChips() {
    chipsEl.innerHTML = '';
    L.qa.forEach(function (item, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = item.q;
      b.addEventListener('click', function () { answerQA(item, b); });
      chipsEl.appendChild(b);
      if (i === 0) item._btn = b;
    });
  }
  function answerQA(item, btn) {
    chipsEl.querySelectorAll('button').forEach(function (b) { b.removeAttribute('aria-current'); });
    if (btn) btn.setAttribute('aria-current', 'true');
    answerEl.textContent = item.a;
    copyEl.hidden = !item.copyEmail;
    if (item.home) home();
    setPose(item.expr === 'calm' ? 'smile' : item.expr, 3200);
    speechEl.classList.remove('is-visible');
  }
  function openChat() {
    chatOpen = true;
    chatEl.hidden = false;
    avatarEl.setAttribute('aria-expanded', 'true');
    answerEl.textContent = '';
    copyEl.hidden = true;
    chipsEl.querySelectorAll('button').forEach(function (b) { b.removeAttribute('aria-current'); });
    setPose('wave', 2400);
  }
  function closeChat() {
    chatOpen = false;
    chatEl.hidden = true;
    avatarEl.setAttribute('aria-expanded', 'false');
    setPose('idle', 0);
  }

  /* ---------- 开场门 / 飞入 / 静音 ---------- */
  function syncNavButton() {
    if (!navGuideEl) return;
    navGuideEl.textContent = muted ? '召唤引导' : '静音引导';
    navGuideEl.setAttribute('aria-pressed', muted ? 'true' : 'false');
    navGuideEl.setAttribute('aria-label', muted ? '召唤引导小人' : '静音引导');
  }
  function openGate() {
    gateOpen = true;
    gateEl.hidden = false;
    gateEl.classList.remove('is-intro');
    gateEl.classList.add('is-ready');
    gateChoicesEl.removeAttribute('hidden');
    gateSkipEl.setAttribute('hidden', '');
    gateLineEl.textContent = L.gate.text;
    dockEl.hidden = true;
    introDone = true;
    setPose('idle', 0);
    drawAll(0);
    syncLoop();
  }
  function choose(choice) {
    try { sessionStorage.setItem(SESSION_KEY, choice); } catch (e) {}
    gateOpen = false;
    gateEl.hidden = true;
    mode = choice === 'tour' ? 'tour' : 'silent';
    muted = false;
    syncNavButton();
    if (qsInstant || reduced) {
      dockEl.hidden = false;
      landStart = performance.now();
      syncLoop();
      if (mode === 'tour') {
        if (L.chooseTour) say(L.chooseTour.text, L.chooseTour.expr, null, 3200);
        later(function () { enterChapter(activeChapter); }, 3400);
      } else if (L.chooseSolo) say(L.chooseSolo.text, L.chooseSolo.expr, null, 3200);
    } else startFly(choice);
    syncLoop();
  }
  function toggleMute() {
    if (gateOpen) { if (!introDone) finishIntro(); else choose('silent'); return; }
    muted = !muted;
    if (muted) { closeChat(); speechEl.classList.remove('is-visible'); }
    else { dockEl.hidden = false; syncLoop(); }
    syncNavButton();
    syncLoop();
  }

  /* ---------- P1 桌宠式交互：hover / 离开 / 靠近 / 停留 / 弹性拖拽 / 双击 / 惯性摆动 ---------- */
  function petLine(key, expr, hold) {
    var r = L.reactions[key];
    var e = (r && r.expr) || expr || 'smile';
    lastPetAt = performance.now();
    if (mode === 'tour' && !chatOpen && r) say(r.text, e, null, 4200);
    else setPose(e, hold || 1500);
  }
  // 全屏视口边界（四周 24px 软边距），不再限制右下安全区
  function petViewportBounds() {
    var r = avatarEl.getBoundingClientRect();
    var baseX = r.left + r.width / 2 - petOffX;
    var baseY = r.top + r.height / 2 - petOffY;
    var pad = 24;
    return {
      minX: pad + r.width / 2 - baseX,
      maxX: innerWidth - pad - r.width / 2 - baseX,
      minY: pad + r.height / 2 - baseY,
      maxY: innerHeight - pad - r.height / 2 - baseY
    };
  }
  function savePetPos() {
    try { sessionStorage.setItem(PET_POS_KEY, Math.round(petOffX) + ',' + Math.round(petOffY)); } catch (e) {}
  }
  function restorePetPos() {
    try {
      var raw = sessionStorage.getItem(PET_POS_KEY);
      if (!raw) return;
      var a = raw.split(','), x = parseFloat(a[0]), y = parseFloat(a[1]);
      if (!isFinite(x) || !isFinite(y) || (!x && !y)) return;
      var b = petViewportBounds();
      petOffX = petTargetX = clamp(x, b.minX, b.maxX);
      petOffY = petTargetY = clamp(y, b.minY, b.maxY);
      petFree = true;
      dockEl.style.transform = 'translate3d(' + petOffX.toFixed(1) + 'px,' + petOffY.toFixed(1) + 'px,0)';
    } catch (e) {}
  }
  function home() {
    petGlide = false; petFree = false; petHomeAnim = !reduced;
    petVelX = petVelY = 0;
    if (reduced) { petOffX = petOffY = petTargetX = petTargetY = 0; applyPetTransform(); }
    else { ripple(false); setPose('nod', 1200); }
    try { sessionStorage.removeItem(PET_POS_KEY); } catch (e) {}
  }
  function applyPetTransform() {
    dockEl.style.transform = (petOffX || petOffY)
      ? 'translate3d(' + petOffX.toFixed(1) + 'px,' + petOffY.toFixed(1) + 'px,0)' : '';
  }
  function petTick() {
    if (reduced) { applyPetTransform(); return; }
    var b = petViewportBounds();
    if (petDragActive) {
      petOffX += (petTargetX - petOffX) * 0.42;
      petOffY += (petTargetY - petOffY) * 0.42;
      petVelX = petDragVx; petVelY = petDragVy;
    } else if (petGlide) {
      petVelX *= 0.955; petVelY *= 0.955;
      petOffX += petVelX; petOffY += petVelY;
      // 屏幕边缘软碰撞回弹
      if (petOffX < b.minX) { petOffX = b.minX; petVelX = -petVelX * 0.42; ripple(false); }
      else if (petOffX > b.maxX) { petOffX = b.maxX; petVelX = -petVelX * 0.42; ripple(false); }
      if (petOffY < b.minY) { petOffY = b.minY; petVelY = -petVelY * 0.42; ripple(false); }
      else if (petOffY > b.maxY) { petOffY = b.maxY; petVelY = -petVelY * 0.42; ripple(false); }
      if (Math.abs(petVelX) + Math.abs(petVelY) < 0.09) {
        petGlide = false; petVelX = petVelY = 0; petFree = true;
        petTargetX = petOffX; petTargetY = petOffY;
        savePetPos();
      }
    } else if (petHomeAnim) {
      petVelX += (0 - petOffX) * 0.09; petVelX *= 0.76; petOffX += petVelX;
      petVelY += (0 - petOffY) * 0.09; petVelY *= 0.76; petOffY += petVelY;
      if (Math.abs(petOffX) + Math.abs(petOffY) + Math.abs(petVelX) + Math.abs(petVelY) < 0.4) {
        petOffX = petOffY = petVelX = petVelY = 0; petHomeAnim = false; petFree = false;
        savePetPos();
      }
    } else if (petFree) {
      petOffX = petTargetX; petOffY = petTargetY;
    }
    petTilt += (clamp(petVelX * 0.0026, -0.314, 0.314) - petTilt) * 0.20;
    if (Math.abs(petTilt) < 0.001) petTilt = 0;
    dockEl.style.transform = (petOffX || petOffY)
      ? 'translate3d(' + petOffX.toFixed(1) + 'px,' + petOffY.toFixed(1) + 'px,0)' : '';
    petSwayVel += -petSway * 0.24 - petSwayVel * 0.14;
    petSway += petSwayVel;
    if (Math.abs(petSway) < 0.0008 && Math.abs(petSwayVel) < 0.0008) petSway = petSwayVel = 0;
    petScareBack *= 0.88;
  }
  function petEnter() {
    if (gateOpen || muted || chatOpen || petDragActive) return;
    petHover = true;
    lastInput = performance.now();
    if (!reduced) { energy = Math.min(1, energy + 0.45); ripple(false); }
    react('petHover', function () { petLine('petHover', 'smile', 1300); }, 4200, 'normal');
  }
  function petLeaveEvt() {
    if (!petHover) return;
    petHover = false;
    petNearAt = 0;
    if (petDragActive) return;
    react('petLeave', function () { petLine('petLeave', 'wave', 1000); }, 4200, 'normal');
  }
  function petDouble() {
    if (gateOpen || muted) return;
    if (chatOpen) closeChat();
    react('petDouble', function () {
      ripple(true);
      landStart = performance.now();
      if (!reduced) { energy = 1; petSwayVel += petHover ? -0.09 : 0.09; }
      petLine('petDouble', 'cheer', 1800);
    }, 1600, 'high');
  }
  function petPointerDown(e) {
    if (gateOpen || muted || chatOpen) return;
    petDown = true;
    petDragActive = false;
    petSuppressClick = false;
    petDownAt = performance.now();
    petDownX = e.clientX; petDownY = e.clientY;
    petMoveLastX = e.clientX; petMoveLastY = e.clientY;
    petStartOffX = petOffX; petStartOffY = petOffY;
    petDragVx = petDragVy = 0;
    petGlide = false; petHomeAnim = false;
    try { avatarEl.setPointerCapture(e.pointerId); } catch (err) {}
    if (e.pointerType === 'touch' && !reduced) {
      clearTimeout(petLongTimer);
      petLongTimer = setTimeout(function () {
        if (petDown && !petDragActive) { petSuppressClick = true; petDouble(); }
      }, 550);
    }
  }
  function petPointerUp() {
    if (!petDown) return;
    clearTimeout(petLongTimer);
    petDown = false;
    if (petDragActive) {
      petDragActive = false;
      petSuppressClick = true;
      setTimeout(function () { petSuppressClick = false; }, 80);
      avatarEl.classList.remove('is-dragging');
      if (reduced) {
        petFree = true; petTargetX = petOffX; petTargetY = petOffY; savePetPos();
        setPose('wave', 900);
      } else {
        // 按松手速度做惯性滑行 + 摩擦衰减 + 边缘软碰撞，不停在右下角
        petVelX = clamp(petDragVx * 1.85, -44, 44);
        petVelY = clamp(petDragVy * 1.85, -44, 44);
        var spd = Math.hypot(petVelX, petVelY);
        petGlide = spd > 0.6;
        petFree = !petGlide;
        petTargetX = petOffX; petTargetY = petOffY;
        if (spd > 20) {
          ripple(true); energy = Math.min(1, energy + 1);
          petLine('petDouble', 'cheer', 1300);
        } else {
          ripple(false); setPose('wave', 900);
        }
        if (!petGlide) savePetPos();
      }
    }
  }

  /* ---------- 触发矩阵：视线 / 滚动 / 空闲 / 弹窗观测 ---------- */
  function onPointer(e) {
    lastInput = performance.now();
    if (idleStage) { idleStage = 0; setPose('idle', 0); }
    var rect = avatarEl.getBoundingClientRect();
    var mx = e.clientX || 0, my = e.clientY || 0;
    var dx = mx - (rect.left + rect.width / 2), dy = my - (rect.top + rect.height / 2);
    var dist = Math.hypot(dx, dy);
    var now = performance.now();
    var dt = petPrev ? Math.max(8, now - petPrev.t) : 16;
    var vx = petPrev ? (mx - petPrev.x) / dt : 0;
    var spd = petPrev ? Math.hypot(mx - petPrev.x, my - petPrev.y) / dt : 0;
    var approach = petPrevDist >= 0 ? (petPrevDist - dist) / dt : 0;
    if (!reduced) {
      targetGazeX = clamp(dx / 420, -1, 1);
      targetGazeY = clamp(dy / 420, -1, 1);
      targetHeadRot = clamp(dx / 720, -0.23, 0.23);
      distanceBack = (dist < 120 ? 0.09 : 0) + petScareBack;
    }
    // 全屏跟随：按住后指针离开本体仍由 document 接收，无右下安全区限制
    if (petDown) {
      if (!petDragActive && Math.hypot(mx - petDownX, my - petDownY) > 7) {
        petDragActive = true;
        avatarEl.classList.add('is-dragging');
        if (!reduced) react('petDrag', function () {
          ripple(true);
          energy = Math.min(1, energy + 0.9);
          petLine('petDrag', 'surprise', 1500);
        }, 2200, 'high');
      }
      if (petDragActive) {
        var b = petViewportBounds();
        petTargetX = clamp(petStartOffX + (mx - petDownX), b.minX - 14, b.maxX + 14);
        petTargetY = clamp(petStartOffY + (my - petDownY), b.minY - 14, b.maxY + 14);
        if (reduced) { petOffX = petTargetX; petOffY = petTargetY; applyPetTransform(); }
        else {
          petDragVx = petDragVx * 0.45 + (mx - petMoveLastX) * 0.55;
          petDragVy = petDragVy * 0.45 + (my - petMoveLastY) * 0.55;
        }
      }
      petMoveLastX = mx; petMoveLastY = my;
    }
    if (!gateOpen && !muted && !petDragActive) {
      if (!reduced) {
        if (approach > 1.35 && dist < 240 && !petHover) {
          react('petScare', function () {
            ripple(true); energy = Math.min(1, energy + 0.9);
            petScareBack = 0.16;
            setPose('surprise', 1500);
            petLine('petScare', 'surprise', 1500);
          }, 2600, 'high');
        } else if (approach > 0.02 && approach < 0.55 && dist < 190 && dist > 68 && !petHover) {
          react('petPeek', function () {
            energy = Math.min(1, energy + 0.32);
            ripple(false);
            petLine('petPeek', 'peek', 1800);
          }, 4200, 'normal');
        }
        if (spd > 2.0 && dist > 180) {
          react('petSwipe', function () {
            petSwayVel += clamp(vx * 0.14, -0.24, 0.24);
            energy = Math.min(1, energy + 0.4);
            targetGazeX = clamp(vx * 0.45, -1, 1);
            petLine('petSwipe', 'shake', 1100);
          }, 3200, 'normal');
        }
      } else if (approach > 1.35 && dist < 240 && !petHover) {
        react('petScare', function () { petLine('petScare', 'surprise', 1500); }, 2600, 'high');
      }
    }
    petPrev = { x: mx, y: my, t: now };
    petPrevDist = dist;
  }
  // 在定时空闲检测中判定「附近停留 >2.5s」，鼠标静止也能触发
  function checkPetLinger() {
    if (muted || gateOpen || chatOpen || petDragActive || petHover) { petNearAt = 0; return; }
    var now = performance.now();
    if (!petPrev || petPrevDist >= 220 || now - petPrev.t > 3200) { petNearAt = 0; return; }
    if (!petNearAt) { petNearAt = now; return; }
    if (now - petNearAt > 2500) {
      react('petLinger', function () {
        petLine('petLinger', 'wave', 1800);
        if (!reduced) { energy = Math.min(1, energy + 0.35); ripple(false); }
      }, 6000, 'normal');
      petNearAt = now;
    }
  }
  var lastScrollY = 0, lastScrollAt = 0;
  function onWindowScroll() {
    var y = window.scrollY, now = performance.now(), dt = Math.max(16, now - lastScrollAt);
    var speed = Math.abs(y - lastScrollY) / dt;
    lastScrollY = y; lastScrollAt = now;
    if (speed > 1.2) {
      lastInput = now;
      if (idleStage) { idleStage = 0; setPose('idle', 0); }
      react('scrollFast', function () { setPose('point', 900, 200); }, 1300);
    }
  }
  function checkIdle() {
    checkPetLinger();
    if (reduced || muted || gateOpen || chatOpen || fly) return;
    var elapsed = performance.now() - lastInput;
    if (elapsed > 12000 && idleStage === 0) {
      idleStage = 1; idleStart = performance.now();
      react('idleLook', function () { setPose('think', 3600, 300); }, 15000);
    } else if (idleStage === 1 && performance.now() - idleStart > 3600) {
      idleStage = 2;
      setPose('sleepy', 0, 320);
    }
  }
  function initObservers() {
    document.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('scroll', onWindowScroll, { passive: true });
    var ticket = document.getElementById('ticketModal');
    if (ticket && window.MutationObserver) {
      new MutationObserver(function () {
        if (!ticket.hidden) onReaction('ticket');
      }).observe(ticket, { attributes: true, attributeFilter: ['hidden'] });
    }
    setInterval(checkIdle, 1000);
  }

  function init(config) {
    opts = config || {};
    gateEl = document.getElementById('guideGate');
    dockEl = document.getElementById('guideDock');
    gateCanvas = document.getElementById('guideGateCanvas');
    dockCanvas = document.getElementById('guideDockCanvas');
    flyCanvas = document.getElementById('guideFlyCanvas');
    if (!gateEl || !dockEl) return;
    gateCtx = gateCanvas.getContext('2d');
    dockCtx = dockCanvas.getContext('2d');
    flyCtx = flyCanvas && flyCanvas.getContext('2d');
    speechEl = document.getElementById('guideSpeech');
    chatEl = document.getElementById('guideChat');
    chipsEl = document.getElementById('guideChips');
    answerEl = document.getElementById('guideChatAnswer');
    copyEl = document.getElementById('guideChatCopy');
    chatCloseEl = document.getElementById('guideChatClose');
    avatarEl = document.getElementById('guideAvatar');
    navGuideEl = document.getElementById('navGuide');
    gateLineEl = document.getElementById('guideGateLine');
    gateChoicesEl = document.querySelector('.guide-gate-choices');
    gateSkipEl = document.getElementById('guideSkip');

    renderChips();
    document.getElementById('guideTour').addEventListener('click', function () { choose('tour'); });
    document.getElementById('guideSolo').addEventListener('click', function () { choose('silent'); });
    gateSkipEl.addEventListener('click', finishIntro);
    navGuideEl.addEventListener('click', toggleMute);
    avatarEl.addEventListener('click', function (e) {
      if (petSuppressClick || (e && e.detail >= 2)) return;
      if (chatOpen) closeChat(); else { openChat(); onAvatarTap(); }
    });
    avatarEl.addEventListener('pointerenter', petEnter);
    avatarEl.addEventListener('pointerleave', petLeaveEvt);
    avatarEl.addEventListener('pointerdown', petPointerDown);
    avatarEl.addEventListener('dblclick', function (e) { e.preventDefault(); petDouble(); });
    document.addEventListener('pointerup', petPointerUp);
    document.addEventListener('pointercancel', petPointerUp);
    chatCloseEl.addEventListener('click', closeChat);
    copyEl.addEventListener('click', function () {
      if (opts.onCopyEmail) opts.onCopyEmail();
      onReaction('copyEmail');
      copyEl.textContent = '已复制';
      later(function () { copyEl.textContent = '复制邮箱'; }, 1800);
    });
    avatarEl.addEventListener('pointermove', function (e) {
      if (opts.onPointerMove) opts.onPointerMove(e.clientX, e.clientY);
    }, { passive: true });
    document.addEventListener('visibilitychange', syncLoop);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (chatOpen) closeChat();
        else if (gateOpen && !introDone) finishIntro();
      }
    });

    var qs = new URLSearchParams(location.search);
    qsInstant = qs.get('instant') === '1';
    if (qsInstant) document.body.classList.add('is-instant');
    window.addEventListener('resize', function () {
      isMobile = window.innerWidth <= 700;
      drawAll(0);
    });
    var chQ = parseInt(qs.get('chapter'), 10);
    if (chQ >= 1 && chQ <= 6) { activeChapter = chQ; document.body.dataset.chapter = String(chQ); }
    var saved = '';
    try { saved = sessionStorage.getItem(SESSION_KEY) || ''; } catch (e) {}
    if (qs.get('guide') === 'gate') {
      try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
      openGate();
    } else if (qs.get('guide') === 'reset') {
      try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
      if (window.Intro && !reduced) window.Intro.start(); else openGate();
    } else if (qs.get('guide') === 'tour' || qs.get('guide') === 'silent' || qs.get('guide') === 'chat') {
      choose(qs.get('guide') === 'chat' ? 'tour' : qs.get('guide'));
      if (qs.get('guide') === 'chat') {
        openChat();
        var qaIdx = parseInt(qs.get('qa'), 10);
        if (qaIdx >= 0 && qaIdx < L.qa.length) answerQA(L.qa[qaIdx], chipsEl.children[qaIdx]);
      }
    } else if (saved === 'tour' || saved === 'silent') {
      mode = saved;
      dockEl.hidden = false;
      syncNavButton();
      syncLoop();
      if (mode === 'tour') later(function () { enterChapter(activeChapter); }, 420);
    } else if (!(window.Intro && !reduced)) {
      openGate();
    }
    initObservers();
    var moodQ = qs.get('mood');
    if (moodQ && POSES[moodQ]) {
      later(function () { setPose(moodQ, 0, 1); }, 120);
      if (moodQ === 'gaze') { targetGazeX = 0.95; targetGazeY = -0.55; targetHeadRot = 0.18; }
    }
    var lineQ = qs.get('line');
    if (lineQ) {
      var found = null;
      Object.keys(L.chapters).forEach(function (c) {
        L.chapters[c].forEach(function (l) { if (l.id === lineQ) found = l; });
      });
      if (found) setTimeout(function () { say(found.text, found.expr, null, 99999); }, 80);
    }
    drawAll(0);
    if (!dockEl.hidden) restorePetPos();
  }

  window.Guide = {
    init: init,
    renderCharacter: drawCharacter,
    POSES: POSES,
    showGate: function () {
      if (!gateEl) return;
      gateOpen = true;
      introDone = true;
      gateEl.hidden = false;
      gateEl.classList.remove('is-intro');
      gateEl.classList.add('is-ready');
      gateChoicesEl.removeAttribute('hidden');
      gateSkipEl.setAttribute('hidden', '');
      gateLineEl.textContent = L.gate.text;
      dockEl.hidden = true;
      drawAll(0);
      syncLoop();
    },
    notify: function (event, payload) {
      switch (event) {
        case 'chapter': enterChapter(payload.chapter, payload.progress || 0); break; // 保留原进度透传
        case 'progress': maybeProgressLine(payload || 0); break;
        case 'scatter': onScatter(); break;
        case 'archNode': case 'film': case 'cmd': case 'copyEmail': case 'ticket': case 'rumbling': onReaction(event); break;
        case 'paused': syncLoop(); break;
      }
    },
    setChapter: function (ch) { activeChapter = ch; if (document.body.dataset.chapter === '2') drawAll(0); },
    setPaused: function () { syncLoop(); },
    home: home,
    state: function () { return { mode: mode, muted: muted, gateOpen: gateOpen, chatOpen: chatOpen, expr: expr, pose: pose, introDone: introDone }; },
    petDebug: function () {
      return { hover: petHover, down: petDown, drag: petDragActive, offX: petOffX, offY: petOffY,
        glide: petGlide, free: petFree, home: petHomeAnim, tilt: petTilt,
        sway: petSway, swayVel: petSwayVel, scareBack: petScareBack, prevDist: petPrevDist,
        nearAt: petNearAt, lastPetAt: lastPetAt, lastHighAt: lastHighAt, reactions: Object.keys(lastReactAt) };
    }
  };
})();
