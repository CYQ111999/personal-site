/* 01 偶然之鲸：WebGL1 实例化鸟群引擎（原创实现）
 * - 离屏密度场采样 → 单实例缓冲 Float32Array（8 float/鸟）
 * - 静态折翼海鸥几何（16 三角形）一次 drawArraysInstancedANGLE
 * - 逐帧运动全部在顶点着色器；CPU 只在鼠标拖尾活跃时局部更新 drift 缓冲
 * - 降级链：WebGL instanced → Canvas 2D 单次 beginPath/fill → reduced-motion 静态
 */
(function () {
  'use strict';
  var TAU = Math.PI * 2;
  var FRAME_W = 1000, FRAME_H = 420, FRAME_CY = 221, FRAME_CX = 516;

  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function bell(r) { return r() + r() + r() + r() - 2; }

  /* 原创鲸鱼轮廓：斜向 -25° 构图（尾柄左下、头右上），额隆圆钝、双叶不对称尾鳍、宽基扇形胸鳍 */
  function whalePath() {
    var w = new Path2D();
    // 饱满纺锤身：背缘平缓拱起，腹缘带弧度，头部带额隆隆起与下颌收线
    w.moveTo(866, 46);
    w.bezierCurveTo(895, 26, 930, 30, 942, 58);   // 额隆隆起
    w.bezierCurveTo(950, 82, 938, 108, 910, 124); // 圆钝宽头下缘
    w.bezierCurveTo(886, 140, 850, 156, 806, 172); // 下颌收线
    w.bezierCurveTo(720, 218, 610, 268, 490, 296); // 饱满腹部弧线
    w.bezierCurveTo(392, 320, 310, 336, 262, 340);
    w.bezierCurveTo(246, 342, 240, 330, 246, 318);
    w.bezierCurveTo(280, 286, 360, 234, 460, 182);
    w.bezierCurveTo(600, 108, 740, 58, 830, 48);  // 背缘拱起
    w.bezierCurveTo(844, 47, 856, 47, 866, 46);
    w.closePath();
    // 上叶尾鳍：宽厚上扬如帆
    w.moveTo(252, 320);
    w.bezierCurveTo(220, 288, 185, 246, 145, 212);
    w.bezierCurveTo(120, 190, 96, 184, 88, 204);
    w.bezierCurveTo(82, 224, 108, 262, 150, 290);
    w.bezierCurveTo(190, 316, 228, 326, 252, 328);
    w.closePath();
    // 下叶尾鳍：更长更尖，边缘有飞散感
    w.moveTo(250, 328);
    w.bezierCurveTo(215, 342, 178, 368, 140, 398);
    w.bezierCurveTo(124, 410, 110, 414, 114, 396);
    w.bezierCurveTo(122, 366, 158, 336, 206, 322);
    w.bezierCurveTo(226, 316, 242, 318, 250, 328);
    w.closePath();
    // 宽基扇形长胸鳍：前缘弧线，末端收尖，向右下伸出
    w.moveTo(700, 206);
    w.bezierCurveTo(660, 254, 596, 316, 496, 382);
    w.bezierCurveTo(468, 400, 442, 404, 440, 384);
    w.bezierCurveTo(440, 354, 472, 308, 518, 270);
    w.bezierCurveTo(556, 240, 590, 222, 626, 216);
    w.closePath();
    // 靠尾柄上方的小背鳍，轮廓柔和
    w.moveTo(400, 232);
    w.bezierCurveTo(382, 205, 362, 190, 348, 188);
    w.bezierCurveTo(354, 212, 358, 228, 360, 240);
    w.closePath();
    return w;
  }
  window.WHALE_PATH_V4 = whalePath;

  /* 折翼海鸥网格：22 个三角形，头/喙、叉尾、带折角与羽端分叉的双翼 */
  function gullTriangles() {
    var tris = [];
    function tri(a, b, c) { tris.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); }
    for (var si = 0; si < 2; si++) {
      var s = si ? 1 : -1;
      var head = [0.46, 0, 0.03];
      var beak = [0.56, 0, 0.015];
      var tail = [-0.40, 0, -0.02];
      var fork = [-0.56, 0.12 * s, -0.032];
      var root = [0.12, 0, 0];
      var belly = [-0.04, 0.085 * s, 0];
      var bellyBack = [-0.16, 0, 0];
      var shoulder = [0.06, 0.30 * s, 0.10];
      var elbow = [-0.12, 0.58 * s, 0.14];
      var wrist = [-0.22, 0.78 * s, 0.11];
      var trailing = [-0.28, 0.46 * s, 0.03];
      var notch = [-0.26, 0.85 * s, -0.01];
      var tip = [-0.36, 1.0 * s, -0.05];
      tri(head, beak, root);
      tri(head, tail, belly);
      tri(tail, fork, belly);
      tri(belly, root, shoulder);
      tri(root, bellyBack, shoulder);
      tri(bellyBack, tail, shoulder);
      tri(shoulder, tail, trailing);
      tri(shoulder, trailing, elbow);
      tri(elbow, trailing, wrist);
      tri(wrist, trailing, notch);
      tri(notch, trailing, tip);
    }
    return new Float32Array(tris);
  }
  var GULL_TRIS = gullTriangles();

  var VS = [
    'precision highp float;',
    'attribute vec3 aWing;',
    'attribute vec4 aPos;',   // x, y, z, size
    'attribute vec4 aState;', // kind, phase, b, seed
    'attribute vec3 aDrift;',
    'uniform vec4 uScreen;',  // W, H, scale, centerY
    'uniform vec4 uPlay;',    // t, e(scroll), hit(rumble), rot
    'uniform vec4 uHand;',    // mx/W, my/H, wind, ySquash
    'uniform vec2 uBlast;',   // pulse origin normalized
    'uniform float uEntry;',  // 0→1 入场汇聚进度
    'varying vec4 vShade;',
    'void main(){',
    '  float t=uPlay.x, e=uPlay.y, hit=uPlay.z, rot=uPlay.w;',
    '  float x=aPos.x, y=aPos.y, z=aPos.z, w=aPos.w;',
    '  float kind=aState.x, a=aState.y, b=aState.z, seed=aState.w;',
    '  y=221.0+(y-221.0)*uHand.w;',
    '  float tail=clamp((340.0-x)/260.0,0.0,1.0);',
    '  float sway=sin(t*0.74-x*0.0058);',
    '  float phase=t*(0.62+b*0.84)+a;',
    '  float longwave=cos(x*0.0088+y*0.0105-t*0.56);',
    '  float bend=sin(t*0.80+y*0.0115+x*0.005);',
    '  y+=tail*tail*(34.0*sway+8.0*(y-221.0)*0.01*sin(0.86*t))+7.0*longwave+bend*4.0;',
    '  x+=longwave*7.0+8.0*sin(0.42*t+a*0.08)+17.0*tail*sin(t*0.76);',
    '  x+=cos(phase)*2.6; y+=sin(phase)*2.6;',
    '  if(kind>1.5&&kind<2.5){',
    '    x+=sin(t*0.36+a)*24.0+z*11.0; y+=cos(t*0.43+a*1.27)*25.0;',
    '  }',
    '  if(kind>2.5&&kind<3.5){',
    '    x=mod(aPos.x+280.0+t*(21.0+b*37.0),1560.0)-280.0;',
    '    y+=sin(t*0.47+a)*35.0+z*14.0;',
    '  }',
    '  if(kind>3.5){',
    '    float q=fract(t*0.031+seed);',
    '    x=q*1620.0-310.0;',
    '    y=225.0+(b-0.49)*320.0+sin(q*5.2+a)*78.0;',
    '  }',
    '  vec2 m=(vec2(x,y)-vec2(516.0,221.0))*uScreen.z;',
    '  float cr=cos(rot), sr=sin(rot);',
    '  vec2 point=vec2(m.x*cr-m.y*sr, m.x*sr+m.y*cr);',
    '  point+=vec2(uScreen.x*0.52,uScreen.y*0.39)-vec2(uHand.x-0.5,uHand.y-0.5)*z*42.0*smoothstep(0.0,0.25,uHand.z);',
    '  point+=aDrift.xy;',
    '  float scatter=1.0-smoothstep(0.0,1.0,uEntry);',
    '  if(scatter>0.001){',
    '    float ea=a*3.1+seed*9.7;',
    '    point+=vec2(cos(ea),sin(ea))*(0.34+0.46*b)*uScreen.xy*scatter;',
    '  }',
    '  float burst=clamp(hit,0.0,1.25);',
    '  if(burst>0.001){',
    '    vec2 away=point-uBlast*uScreen.xy;',
    '    point+=burst*(vec2(cos(a+t*0.47),sin(a+t*0.47))*sqrt(seed)*0.36*uScreen.xy+vec2(0.04,-0.16)*uScreen.yy+away*vec2(0.72,0.62));',
    '  }',
    '  float fold=smoothstep(0.10*b,0.90+0.08*b,e);',
    '  float crosswind=sin(fold*3.14159265);',
    '  if(e>0.001){',
    '    float u=min(uScreen.x/1580.0,uScreen.y/1180.0);',
    '    vec2 anchor=vec2(uScreen.x*(0.08+0.84*seed), uScreen.y*(0.30+0.19*sin(seed*9.1+b*3.4)));',
    '    vec2 curl=vec2(42.0+cos(a)*52.0+30.0*sin(y*0.025+7.0*e), -45.0+38.0*sin(a)+26.0*sin(x*0.015+4.0*e));',
    '    if(kind<1.5){point=mix(point,anchor,fold)+u*crosswind*curl;}',
    '    else{point+=vec2(uScreen.x*fold*(b-0.34)*1.25,-uScreen.y*fold*(0.75+seed*0.4));}',
    '  }',
    '  w*=1.0+0.10*crosswind-0.88*fold;',
    '  float cycle=fract(t*(0.22+0.12*b)+seed);',
    '  float duty=0.35+0.40*b;',
    '  float activeFlap=1.0-smoothstep(duty,duty+0.12,cycle);',
    '  float beat=sin(t*(4.2+4.3*b)+a)*activeFlap;',
    '  float glide=(1.0-activeFlap)*0.16*sin(phase*0.4);',
    '  float reach=abs(aWing.y);',
    '  float cant=sin(phase*0.39)*0.43+z*0.28;',
    '  float lift=aWing.z+beat*(0.49*reach+0.59*reach*reach)+glide*reach;',
    '  float bank=-0.20+0.34*sin(a+phase*0.43)-0.24*tail+aDrift.z+hit*0.55*cos(a);',
    '  float cb=cos(bank), sb=sin(bank);',
    '  vec2 local=vec2(aWing.x+aWing.y*(0.68+0.19*cant)-0.23*reach*beat, -lift+cant*aWing.y);',
    '  local=vec2(cb*local.x-sb*local.y, sb*local.x+cb*local.y);',
    '  point+=local*max(1.2,w*max(uScreen.z,0.40));',
    '  float fade=(1.0-smoothstep(0.48,0.99,e))*(1.0-smoothstep(0.55,1.0,abs(e)))*mix(0.35,1.0,uEntry);',
    '  vec3 col=vec3(0.043+0.018*b,0.020+0.008*b,0.020+0.008*b);',
    '  float alpha=(0.86+0.13*seed)*fade;',
    '  vShade=vec4(col,alpha);',
    '  gl_Position=vec4(point/uScreen.xy*vec2(2.0,-2.0)+vec2(-1.0,1.0),0.0,1.0);',
    '}'
  ].join('\n');
  var FS = [
    'precision mediump float;',
    'varying vec4 vShade;',
    'void main(){ gl_FragColor=vec4(vShade.rgb*vShade.a,vShade.a); }'
  ].join('\n');

  function Flock(canvas, opts) {
    this.canvas = canvas;
    this.isMobile = !!opts.isMobile;
    this.reduced = !!opts.reduced;
    this.instant = new URLSearchParams(location.search).get('instant') === '1';
    this.master = !!opts.master;
    this.adaptive = opts.adaptive !== false;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2);
    this.time = 0;
    this.scroll = 0;
    this.hit = 0;
    this.pulseStart = -999;
    this.pulseDuration = 1.85;
    this.blastX = 0.5;
    this.blastY = 0.42;
    this.paused = false;
    this.visible = true;
    this.tier = 0;
    this.fps = 60;
    this._frames = 0;
    this._perfStart = 0;
    this._fpsStart = 0;
    this._fpsFrames = 0;
    this.trail = [[0.5, 0.42, 1], [0.5, 0.42, 0.98], [0.5, 0.42, 0.94]];
    this.wind = 0;
    this.lastMove = -9999;
    this.fx = 0.966; this.fy = -0.259;
    this.stirring = false;
    this.dirtyDrift = true;
    this.resize();
    this.build();
    this.initGL();
    if (this.reduced) this.render();
  }

  Flock.prototype.resize = function () {
    this.w = this.canvas.clientWidth || window.innerWidth;
    this.h = this.canvas.clientHeight || window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2);
    this.canvas.width = Math.max(1, Math.round(this.w * this.dpr));
    this.canvas.height = Math.max(1, Math.round(this.h * this.dpr));
    var slim = this.w / this.h < 0.92;
    // 鲸形路径本身已按 -25° 斜向绘制，着色器仅做极小姿态校正
    this.rot = slim ? -0.06 : 0.0;
    this.ySquash = slim ? 1.0 : 1.0;
    this.scale = slim
      ? Math.min(this.w * 0.92 / 856, this.h * 0.38 / 382)
      : Math.min(this.w * 0.76 / 856, this.h * 0.52 / 382);
  };

  /* 离屏密度场：轮廓填充 + 13 条明暗笔触 + 低频噪声斑块；按 alpha 概率采样 */
  Flock.prototype.sampleField = function (count, rand) {
    var off = document.createElement('canvas');
    off.width = FRAME_W; off.height = FRAME_H;
    var g = off.getContext('2d', { willReadFrequently: true });
    var shape = whalePath();
    g.fillStyle = '#ffffff';
    g.fill(shape);
    g.save();
    g.clip(shape);
    // 明暗笔触：沿 -25° 身体走向的疏密纹理带
    for (var i = 0; i < 14; i++) {
      var offY = -120 + i * 24;
      g.strokeStyle = 'rgba(0,0,0,' + (0.10 + (i % 4) * 0.045).toFixed(3) + ')';
      g.lineWidth = 2 + (i % 3) * 2.0;
      g.beginPath();
      g.moveTo(170, 320 + offY * 0.45);
      g.bezierCurveTo(380, 250 + offY * 0.8, 660, 140 + offY, 960, 72 + offY);
      g.stroke();
    }
    // 低频噪声斑块：制造云雾状疏密
    for (var p = 0; p < 110; p++) {
      var cx = rand() * FRAME_W, cy = rand() * FRAME_H;
      var rx = 16 + rand() * 62, ry = 6 + rand() * 24;
      var dark = rand() < 0.55;
      g.fillStyle = dark ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.08)';
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, -0.44 + rand() * 0.4, 0, TAU);
      g.fill();
    }
    g.restore();
    this.fieldCanvas = off;
    var data = g.getImageData(0, 0, FRAME_W, FRAME_H).data;
    var out = [];
    var maxAttempts = count * 30;
    for (var a = 0; a < maxAttempts && out.length < count; a++) {
      var x = rand() * FRAME_W, y = rand() * FRAME_H;
      var alpha = data[((y | 0) * FRAME_W + (x | 0)) * 4 + 3];
      if (alpha === 0 || rand() > alpha / 255) continue;
      // 柔和 0.85–1.25 密度调制，保证内部密实不透光
      var edge = alpha < 245 ? 1.18 : 1.0;
      var sh = 1.05 + 0.12 * Math.sin(x * 0.016 + Math.sin(y * 0.029) * 1.4)
                    + 0.08 * Math.cos(x * 0.007 - y * 0.022);
      if (rand() > Math.min(1.25, sh * edge)) continue;
      out.push([x + bell(rand) * 3.0, y + bell(rand) * 3.0]);
    }
    while (out.length < count) {
      out.push([60 + rand() * 900, 100 + rand() * 270]);
    }
    return out;
  };

  Flock.prototype.totalCount = function () {
    return this.isMobile ? 10000 : 22000;
  };
  Flock.prototype.tierCount = function () {
    return this.isMobile
      ? [10000, 7500, 5000][this.tier]
      : [22000, 18000, 14000][this.tier];
  };

  Flock.prototype.build = function () {
    var rand = rng(20261230);
    var total = this.totalCount();
    var strays = this.isMobile ? 850 : 2000;
    var big = this.isMobile ? 40 : 80;
    var giants = this.isMobile ? 6 : 10;
    var main = total - strays - big - giants;
    var pts = this.sampleField(main, rand);
    var attrs = new Float32Array(total * 8);
    var k = 0;
    function push(x, y, z, size, kind) {
      attrs[k++] = x; attrs[k++] = y; attrs[k++] = z; attrs[k++] = size;
      attrs[k++] = kind; attrs[k++] = rand() * TAU; attrs[k++] = rand(); attrs[k++] = rand();
    }
    for (var i = 0; i < main; i++) {
      var px = pts[i][0], py = pts[i][1], z = bell(rand) * 0.55;
      var slip = rand();
      var kind = slip < 0.84 ? 0 : 1;
      // 幂律分布：密集 3–6px 小鸟 + 大量 5–10px 中鸟 + 少量 14–24px 大鸟
      var u = rand();
      var size = (2.2 + Math.pow(u, 2.2) * 7.4 + z * 1.1) * (kind ? 1.45 : 1);
      // 头部区域略放大
      size *= 1 + 0.14 * Math.exp(-((px - 860) * (px - 860) / 18000 + (py - 90) * (py - 90) / 5200));
      push(px, py, z, size, kind);
    }
    // 游离鸟：多数沿鲸身外缘毛边飞散，少数均匀散布天空
    for (var s = 0; s < strays; s++) {
      var sx, sy;
      if (s < strays * 0.72) {
        var base = pts[(rand() * main) | 0];
        sx = base[0] + bell(rand) * (16 + 34 * rand());
        sy = base[1] + bell(rand) * (16 + 34 * rand());
      } else {
        sx = rand() * 1120 - 80;
        sy = rand() * 460 - 20;
      }
      push(sx, sy, bell(rand), 3.0 + 10 * Math.pow(rand(), 3), 2);
    }
    // 大号自由盘旋鸟，全屏自然散布（左上、右侧、鲸群下方）
    for (var b = 0; b < big; b++) {
      push(rand() * 1560 - 280, rand() * 520 - 60, 1.1 + rand() * 0.8,
        13 + 11 * Math.pow(rand(), 2), 3);
    }
    // 若干巨型掠影
    for (var g = 0; g < giants; g++) {
      push(0, 0, 1.6, 26 + (g % 3) * 8, 4);
    }
    // 洗牌，保证降档前缀仍包含完整类别分布
    var n = total;
    for (var h = n - 1; h > 0; h--) {
      var j = (rand() * (h + 1)) | 0;
      for (var c = 0; c < 8; c++) {
        var tmp = attrs[h * 8 + c]; attrs[h * 8 + c] = attrs[j * 8 + c]; attrs[j * 8 + c] = tmp;
      }
    }
    this.attrs = attrs;
    this.num = n;
    this.drift = new Float32Array(n * 3);
    this.proj = new Float32Array(n * 2);
    this.updateProjection();
  };

  Flock.prototype.updateProjection = function () {
    var a = this.attrs, p = this.proj, n = this.num;
    var cr = Math.cos(this.rot), sr = Math.sin(this.rot);
    var s = this.scale, W = this.w, H = this.h, sq = this.ySquash;
    var hx = (this.handX || 0.5) - 0.5, hy = (this.handY || 0.42) - 0.5;
    for (var i = 0; i < n; i++) {
      var j = i * 8, z = a[j + 2];
      var y = FRAME_CY + (a[j + 1] - FRAME_CY) * sq;
      var mx = (a[j] - FRAME_CX) * s, my = (y - FRAME_CY) * s;
      p[i * 2] = mx * cr - my * sr + W * 0.52 - hx * z * 42;
      p[i * 2 + 1] = mx * sr + my * cr + H * 0.39 - hy * z * 42;
    }
  };

  Flock.prototype.initGL = function () {
    var gl = null, inst = null;
    try {
      gl = this.canvas.getContext('webgl', { alpha: true, antialias: true, depth: false, stencil: false, preserveDrawingBuffer: true });
      if (gl) inst = gl.getExtension('ANGLE_instanced_arrays');
    } catch (e) { gl = null; }
    if (!gl || !inst) { this.init2D(gl); return; }
    try {
      function compile(type, src) {
        var sh = gl.createShader(type);
        gl.shaderSource(sh, src); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        return sh;
      }
      var prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      function bind(data, usage) {
        var buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, data, usage);
        return buf;
      }
      function attr(name, size, stride, offset, rate) {
        var loc = gl.getAttribLocation(prog, name);
        if (loc < 0) return;
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
        inst.vertexAttribDivisorANGLE(loc, rate);
      }
      bind(GULL_TRIS, gl.STATIC_DRAW);
      attr('aWing', 3, 12, 0, 0);
      this.attrBuf = bind(this.attrs, gl.STATIC_DRAW);
      attr('aPos', 4, 32, 0, 1);
      attr('aState', 4, 32, 16, 1);
      this.driftBuf = bind(this.drift, gl.DYNAMIC_DRAW);
      attr('aDrift', 3, 12, 0, 1);
      this.gl = gl; this.inst = inst; this.prog = prog;
      this.uni = {
        screen: gl.getUniformLocation(prog, 'uScreen'),
        play: gl.getUniformLocation(prog, 'uPlay'),
        hand: gl.getUniformLocation(prog, 'uHand'),
        blast: gl.getUniformLocation(prog, 'uBlast'),
        entry: gl.getUniformLocation(prog, 'uEntry')
      };
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.mode = 'webgl';
    } catch (err) {
      console.warn('WebGL flock fallback:', err.message);
      this.init2D(gl);
    }
  };

  /* Canvas 2D 降级：单次 beginPath + 批量 moveTo/lineTo + 一次 fill */
  Flock.prototype.init2D = function (gl) {
    if (gl) {
      var copy = document.createElement('canvas');
      copy.id = this.canvas.id;
      copy.className = this.canvas.className;
      this.canvas.replaceWith(copy);
      this.canvas = copy;
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
    }
    this.ctx2d = this.canvas.getContext('2d');
    this.mode = '2d';
    this.tierCounts = [2500, 1800, 1200];
    this.tier = 0;
  };

  /* ---------- 滑流涡旋：三点平滑轨迹 + 沿切向滑走与侧向卷曲 ---------- */
  Flock.prototype.setMouse = function (x, y, vx, vy) {
    this.handX = x / this.w; this.handY = y / this.h;
    if (this._pulseLocked) return; // 脉冲期间只保留轻微视差，不写 trail / wind
    var now = performance.now();
    this._clearing = false; this._clearAt = -1;
    if (this.wind < 0.01) { this._rampStart = now; this._ramping = true; }
    var ramp = this._ramping ? Math.min(1, Math.max(0, (now - this._rampStart) / 120)) : 1;
    if (now - this.lastMove > 490 || this.wind < 0.035) {
      for (var i = 0; i < 3; i++) {
        this.trail[i][0] = x / this.w; this.trail[i][1] = y / this.h; this.trail[i][2] = 1;
      }
    }
    var speed = Math.hypot(vx || 0, vy || 0);
    this.trail[0][0] = x / this.w;
    this.trail[0][1] = y / this.h;
    this.trail[0][2] = 0.74 + 0.26 * Math.min(1, speed / 16);
    this.lastMove = now;
    // 0.12s 柔和进入，避免 wind 突然一跳
    this.wind = 0.99 * (ramp * ramp * (3 - 2 * ramp));
  };
  Flock.prototype.clearMouse = function () {
    if (this.wind > 0 || !this._clearing) {
      this._clearAt = performance.now();
      this._clearing = true;
    }
    this._ramping = false;
  };
  Flock.prototype.follow = function (dt) {
    var tr = this.trail;
    tr[0][0] = this.handX; tr[0][1] = this.handY;
    for (var i = 2; i >= 1; i--) {
      var a = 1 - Math.exp(-dt / (i === 1 ? 0.085 : 0.135));
      for (var j = 0; j < 3; j++) tr[i][j] += (tr[i - 1][j] - tr[i][j]) * a;
    }
    if (this._clearing) {
      // 离开鲸鱼后约 0.22s 指数衰减归零，鸟群平滑回聚成完整鲸形
      this.wind *= Math.exp(-dt / 0.055);
    } else if (this._ramping) {
      // 0.12s 柔和进入，即使鼠标停下也继续推进 ramp
      var ramp = Math.min(1, Math.max(0, (performance.now() - this._rampStart) / 120));
      this.wind = 0.99 * (ramp * ramp * (3 - 2 * ramp));
      if (ramp >= 1) this._ramping = false;
    } else if (performance.now() - this.lastMove > 500) {
      this.wind *= Math.exp(-dt / 0.42);
    }
    // 不在此清 stirring：由 slipstream 在 wind<0.01 时清零 drift 并标脏
    // 进入 ramp 期间 wind 从 0 起步，不可被归零条件打断
    if (!this._ramping && this.wind < 0.01) {
      this.wind = 0;
      this._clearing = false;
      this._ramping = false;
      this.handX = 0.5; this.handY = 0.42;
    }
  };
  Flock.prototype.slipstream = function (t) {
    var near = this.wind;
    var live = near > 0.004;
    if (!live) {
      if (!this.stirring) return false;
      this.stirring = false;
      this.drift.fill(0);
      this.dirtyDrift = true;
      return true;
    }
    var W = this.w, H = this.h, tr = this.trail;
    var ax = tr[0][0] * W, ay = tr[0][1] * H;
    var bx = tr[1][0] * W, by = tr[1][1] * H;
    var cx = tr[2][0] * W, cy = tr[2][1] * H;
    var width = Math.min(130, Math.max(55, this.scale * 105));
    var tx = ax - 0.62 * bx - 0.38 * cx, ty = ay - 0.62 * by - 0.38 * cy;
    var len = Math.hypot(tx, ty), speed = Math.min(1, len / width);
    if (len > width * 0.035) { this.fx = tx / len; this.fy = ty / len; }
    else if (!this.stirring) { this.fx = 0.966; this.fy = -0.259; }
    this.stirring = true;
    var gx = bx - cx, gy = by - cy, old = Math.hypot(gx, gy);
    var bend = old > width * 0.04 ? Math.max(-0.8, Math.min(0.8, (this.fx * gy - this.fy * gx) / old)) : 0;
    var left = Math.min(ax, bx, cx) - 1.2 * width, right = Math.max(ax, bx, cx) + 1.2 * width;
    var top = Math.min(ay, by, cy) - 1.2 * width, bottom = Math.max(ay, by, cy) + 1.2 * width;
    var drift = this.drift, proj = this.proj, a = this.attrs, n = this.num;
    drift.fill(0);
    var fx = this.fx, fy = this.fy;
    for (var i = 0; i < n; i++) {
      var p = i * 2;
      var u = proj[p], v = proj[p + 1];
      if (u < left || u > right || v < top || v > bottom) continue;
      var j = i * 8, k = a[j + 4];
      if (k > 1.5) continue;
      var z = a[j + 2], phase = a[j + 5], b = a[j + 6], seed = a[j + 7];
      var lag = Math.min(1, Math.max(0, 0.065 + 0.86 * seed * seed - 0.11 * z));
      var lo = 1 - lag, w0 = lo * lo, w1 = 2 * lag * lo, w2 = lag * lag;
      var dx = (u - w0 * ax - w1 * bx - w2 * cx) / width;
      var dy = (v - w0 * ay - w1 * by - w2 * cy) / width;
      var warp = bend * lag;
      var r1x = fx - warp * fy, r1y = fy + warp * fx;
      var along = dx * r1x + dy * r1y, across = dy * r1x - dx * r1y;
      if (Math.abs(along) > 0.82 || Math.abs(across) > 0.60) continue;
      var ripple = Math.sin(3.7 * along - 0.91 * t + z * 0.76);
      var side = across + 0.15 * ripple + 0.16 * z + 0.09 * Math.sin(phase + t * 0.68) - 0.09;
      var reach = along * (along < 0 ? 0.68 : 0.97) - 0.14 * z + 0.13 * ripple;
      var flank = side * (1.46 - 0.34 * b);
      var pressure = near * (0.47 + 0.53 * (w0 * tr[0][2] + w1 * tr[1][2] + w2 * tr[2][2]))
        * Math.exp(-3.8 * reach * reach - 3.8 * flank * flank);
      if (pressure < 0.006) continue;
      var split = side / (Math.abs(side) + 0.09);
      var drive = pressure * 1.3 * (0.63 + 0.31 * speed) * (0.47 + 0.9 * b) * (seed < 0.105 ? 0.19 : 1);
      var bank = drive * (split + 0.28 * ripple + 0.16 * Math.sin(6.1 * along + 3 * t + phase) - 0.14);
      var slip = drive * 1.3 * (0.22 + 0.49 * speed - 0.48 * side + 0.27 * Math.cos(t * 1.35 + along * 3.2 + phase) - 0.41 * lag);
      var d = i * 3;
      drift[d] = width * (r1x * slip - r1y * bank);
      drift[d + 1] = width * (r1y * slip + r1x * bank);
      drift[d + 2] = 0.75 * bank + 0.22 * drive * Math.sin(phase);
    }
    this.dirtyDrift = true;
    return true;
  };

  Flock.prototype.renderGL = function () {
    var gl = this.gl, inst = this.inst;
    var active = this.tierCount();
    if (this.dirtyDrift) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.driftBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.drift);
      this.dirtyDrift = false;
    }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(this.uni.screen, this.w, this.h, this.scale, this.h * 0.395);
    gl.uniform4f(this.uni.play, this.reduced ? 0 : this.time, this.scroll, this.hit, this.rot);
    gl.uniform4f(this.uni.hand, this.handX || 0.5, this.handY || 0.42, this.wind, this.ySquash);
    gl.uniform2f(this.uni.blast, this.blastX, this.blastY);
    gl.uniform1f(this.uni.entry, (this.reduced || this.instant) ? 1 : Math.min(1, this.time / 1.5));
    inst.drawArraysInstancedANGLE(gl.TRIANGLES, 0, GULL_TRIS.length / 3, active);
  };

  Flock.prototype.render2D = function () {
    var ctx = this.ctx2d, t = this.reduced ? 0 : this.time;
    var active = Math.min(this.num, this.tierCounts[this.tier]);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.fillStyle = '#0B0505';
    ctx.globalAlpha = Math.max(0, 1 - this.scroll * 1.05);
    ctx.beginPath();
    var a = this.attrs, d = this.drift, p = this.proj;
    var fold = Math.min(1, this.scroll);
    for (var i = 0; i < active; i++) {
      var j = i * 8, k = a[j + 4];
      if (k > 3.5) continue;
      var u = p[i * 2] + d[i * 3], v = p[i * 2 + 1] + d[i * 3 + 1];
      var burst = this.hit;
      if (burst > 0.001) {
        u += burst * (Math.cos(a[j + 5] + t) * this.w * 0.22 + (u - this.w * 0.5) * 0.52);
        v += burst * (Math.sin(a[j + 5] + t) * this.h * 0.22 - this.h * 0.16 + (v - this.h * 0.42) * 0.46);
      }
      if (fold > 0) {
        u += (this.w * (0.08 + 0.84 * a[j + 7]) - u) * fold;
        v += (this.h * (0.32 + 0.16 * Math.sin(a[j + 7] * 9)) - v) * fold;
      }
      var sz = a[j + 3] * Math.max(1.2, this.scale) * (1 - 0.88 * fold);
      var fl = Math.sin(t * (4.2 + 4.8 * a[j + 6]) + a[j + 5]) * sz;
      ctx.moveTo(u - sz * 0.86, v - fl - sz * 0.55);
      ctx.lineTo(u + sz * 0.42, v);
      ctx.lineTo(u - sz * 0.36, v + fl * 0.75 + sz * 0.55);
      ctx.lineTo(u - sz * 0.24, v + sz * 0.14);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
  };

  /* ---------- 对外接口（与主循环 / app.js 兼容） ---------- */
  Flock.prototype.step = function (dt) {
    this.time += dt;
    var p = (this.time - this.pulseStart) / this.pulseDuration;
    if (p >= 0 && p <= 1) {
      this.hit = Math.pow(Math.sin(Math.PI * Math.pow(1 - p, 0.62)), 2) * 0.76;
      return; // 脉冲独占动画：跳过 follow / slipstream
    }
    this.hit = 0;
    if (this._pulseLocked) {
      this._pulseLocked = false;
      for (var i = 0; i < 3; i++) {
        this.trail[i][0] = this.handX; this.trail[i][1] = this.handY; this.trail[i][2] = 0.74;
      }
      this.wind = 0; this.stirring = false; this.lastMove = -9999;
    }
    this.follow(dt);
    this.slipstream(this.time);
  };
  Flock.prototype.tick = function (dt) {
    this.step(dt);
    this.render();
    this._fps();
    this._perf();
  };
  Flock.prototype._perf = function () {
    if (!this.adaptive) return;
    if (!this._perfStart) { this._perfStart = performance.now(); this._frames = 0; return; }
    this._frames++;
    var el = performance.now() - this._perfStart;
    if (el >= 3000) {
      var fps = this._frames * 1000 / el;
      if (fps < 45 && this.tier < 2) { this.tier++; this.rebuild(); }
      this._perfStart = performance.now(); this._frames = 0;
    }
  };
  Flock.prototype._fps = function () {
    var now = performance.now();
    if (!this._fpsStart) { this._fpsStart = now; this._fpsFrames = 0; return; }
    this._fpsFrames++;
    var el = now - this._fpsStart;
    if (el >= 500) {
      this.fps = this._fpsFrames * 1000 / el;
      this._fpsStart = now; this._fpsFrames = 0;
    }
  };
  Flock.prototype.render = function () {
    if (this.mode === 'webgl') this.renderGL(); else this.render2D();
  };
  Flock.prototype.setScroll = function (p) { this.scroll = Math.max(0, Math.min(1.2, p)); };
  Flock.prototype.setPaused = function (v) { this.paused = !!v; };
  Flock.prototype.setVisible = function (v) { this.visible = !!v; };
  Flock.prototype.triggerPulse = function (nx, ny) {
    this.blastX = nx === undefined ? 0.5 : nx;
    this.blastY = ny === undefined ? 0.42 : ny;
    this.pulseStart = this.time;
    this.hit = 0.76;
    this.drift.fill(0);
    this.dirtyDrift = true;
    this.wind = 0;
    this.stirring = false;
    this._pulseLocked = true;
    if (this.reduced) this.render();
  };
  Flock.prototype.rumble = function () { this.triggerPulse(0.5, 0.42); };
  Flock.prototype.rebuild = function () {
    this.resize();
    this.build();
    if (this.mode === 'webgl') {
      var gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.attrBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.attrs, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.driftBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.drift, gl.DYNAMIC_DRAW);
    }
    this.dirtyDrift = true;
    if (this.reduced) this.render();
  };
  Flock.prototype.getFps = function () { return Math.round(this.fps); };
  Flock.prototype.getActive = function () { return this.mode === 'webgl' ? this.tierCount() : this.tierCounts[this.tier]; };

  window.Flock = Flock;
})();
