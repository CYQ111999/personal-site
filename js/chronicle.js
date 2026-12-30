/* 03 馆藏编年：一页一成就，图文一一对应，随光移动的 WebGL 石膏浮雕
 * 侧光缓慢扫过影像，文字高光/接触影与浮雕同源；无章内导航栏，
 * 仅以滚轮 / ↑↓ / 轻点浮雕逐件浮现，绝不切章、不设跳转。
 */
(function () {
  'use strict';
  var D = window.SITE_DATA;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var N = D.chronicle ? D.chronicle.length : 0;
  var focus = 0, inChapter = false, revealT0 = 0;
  var pointerX = 0, wheelAcc = 0, wheelLock = 0, raf = 0, lastCss = 0;
  var E = {}, gl = null, prog = null, tex = null, buf = null, uni = {};
  var canvas2d = null, currentImg = null, lightAngle = -0.7;

  var VS = [
    'attribute vec2 aPos;',
    'varying vec2 vUv;',
    'void main(){ vUv = vec2(aPos.x*0.5+0.5, 0.5-aPos.y*0.5); gl_Position = vec4(aPos,0.0,1.0); }'
  ].join('\n');
  var FS = [
    'precision mediump float;',
    'varying vec2 vUv;',
    'uniform sampler2D uTex;',
    'uniform vec2 uTexel;',
    'uniform vec2 uLight;',
    'uniform float uReveal;',
    'float lum(vec3 c){ return dot(c, vec3(0.299,0.587,0.114)); }',
    'float h(vec2 uv){ return 1.0 - lum(texture2D(uTex, clamp(uv,0.0,1.0)).rgb); }',
    'void main(){',
    '  vec2 uv = vUv;',
    '  float l = h(uv - vec2(uTexel.x*1.6,0.0));',
    '  float r = h(uv + vec2(uTexel.x*1.6,0.0));',
    '  float d = h(uv - vec2(0.0,uTexel.y*1.6));',
    '  float u = h(uv + vec2(0.0,uTexel.y*1.6));',
    '  float c = h(uv);',
    '  vec3 n = normalize(vec3((l-r)*4.8, (d-u)*4.8, 1.0));',
    '  vec3 L = normalize(vec3(uLight.x*0.92, uLight.y*0.92, 0.66));',
    '  float diff = clamp(dot(n, L), 0.0, 1.0);',
    '  float spec = pow(clamp(dot(n, normalize(L + vec3(0.0,0.0,1.0))), 0.0, 1.0), 26.0);',
    '  float base = 0.79 - 0.08*c;',
    '  float tone = base * (0.58 + 0.58*diff) + spec*0.17;',
    '  float grain = fract(sin(dot(uv*vec2(620.0,430.0), vec2(12.9898,78.233))) * 43758.5453);',
    '  tone += (grain-0.5)*0.028;',
    '  float vig = 1.0 - 0.14*length((uv-0.5)*vec2(1.1,1.0));',
    '  vec3 col = vec3(tone*0.995, tone*0.982, tone*0.952)*vig;',
    '  col = mix(vec3(0.816,0.808,0.788), col, smoothstep(0.0,1.0,uReveal));',
    '  gl_FragColor = vec4(col,1.0);',
    '}'
  ].join('\n');

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dialogOpen() {
    return !document.getElementById('directory').hidden || !document.getElementById('cmdModal').hidden ||
      !document.getElementById('checkinModal').hidden || !document.getElementById('noteModal').hidden;
  }

  function initGL() {
    var cv = E.canvas;
    if (!cv) return;
    try { gl = cv.getContext('webgl', { alpha: false, antialias: true, preserveDrawingBuffer: true }); } catch (e) { gl = null; }
    if (!gl) { init2D(); return; }
    try {
      function compile(type, src) {
        var sh = gl.createShader(type);
        gl.shaderSource(sh, src); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        return sh;
      }
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      uni = {
        tex: gl.getUniformLocation(prog, 'uTex'),
        texel: gl.getUniformLocation(prog, 'uTexel'),
        light: gl.getUniformLocation(prog, 'uLight'),
        reveal: gl.getUniformLocation(prog, 'uReveal')
      };
      gl.uniform1i(uni.tex, 0);
    } catch (err) {
      console.warn('Relief WebGL fallback:', err.message);
      gl = null; init2D();
    }
  }
  function init2D() {
    var copy = E.canvas;
    canvas2d = copy.getContext('2d');
  }

  /* 图片按 contain 铺在石膏底上，不裁切；生成高度纹理 */
  function loadImage(src) {
    if (!src) { uploadTexture(null); return; }
    var img = new Image();
    img.onload = function () { if (currentImg === img) uploadTexture(img); };
    img.onerror = function () { uploadTexture(null); };
    currentImg = img;
    img.src = src;
  }
  function buildPlateCanvas(img) {
    var off = document.createElement('canvas');
    off.width = 512; off.height = 384;
    var g = off.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#D0CEC9'; g.fillRect(0, 0, off.width, off.height);
    if (img && img.naturalWidth) {
      var k = Math.min((off.width - 28) / img.naturalWidth, (off.height - 28) / img.naturalHeight);
      var w = img.naturalWidth * k, h = img.naturalHeight * k;
      g.drawImage(img, (off.width - w) / 2, (off.height - h) / 2, w, h);
    }
    return off;
  }
  function draw2DPlate() {
    if (!canvas2d || !E.canvas) return;
    canvas2d.clearRect(0, 0, E.canvas.width, E.canvas.height);
    canvas2d.drawImage(buildPlateCanvas(currentImg && currentImg.complete ? currentImg : null),
      0, 0, E.canvas.width, E.canvas.height);
  }
  function uploadTexture(img) {
    var off = buildPlateCanvas(img);
    if (gl) {
      try {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
        gl.uniform2f(uni.texel, 1 / off.width, 1 / off.height);
      } catch (err) {
        // file:// 下本地图片会污染画布，降级为 2D 石膏底 + 动态掠光
        gl = null;
        init2D();
        E.plate.classList.add('is-2d-relief');
        draw2DPlate();
      }
    }
    if (!gl) draw2DPlate();
  }
  function sizeCanvas() {
    if (!E.canvas) return;
    var r = E.plate.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    E.canvas.width = Math.max(1, Math.round((r.width || 520) * dpr));
    E.canvas.height = Math.max(1, Math.round((r.height || 390) * dpr));
    if (gl) gl.viewport(0, 0, E.canvas.width, E.canvas.height);
    else draw2DPlate();
  }

  function updateLight(t, force) {
    if (reduced) lightAngle = -0.7;
    else lightAngle = -0.7 + t * 0.30 + pointerX * 1.05;
    var lx = Math.cos(lightAngle), ly = Math.sin(lightAngle);
    if (!force && t - lastCss < 0.045) return;
    lastCss = t;
    E.ch3.style.setProperty('--lx', lx.toFixed(3));
    E.ch3.style.setProperty('--ly', (-ly).toFixed(3));
    if (E.lightL) E.lightL.style.opacity = clamp(-lx * 0.34, 0, 0.34).toFixed(3);
    if (E.lightR) E.lightR.style.opacity = clamp(lx * 0.34, 0, 0.34).toFixed(3);
  }
  function renderGL(t) {
    if (!gl || !uni.light) return;
    gl.viewport(0, 0, E.canvas.width, E.canvas.height);
    gl.uniform2f(uni.light, Math.cos(lightAngle) * 0.92, Math.sin(lightAngle) * 0.78 + 0.16);
    var p = reduced ? 1 : clamp((t - revealT0) / 1.05, 0, 1);
    gl.uniform1f(uni.reveal, p * p * (3 - 2 * p));
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  function loop(now) {
    raf = 0;
    var t = now / 1000;
    updateLight(t, false);
    renderGL(t);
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
    sizeCanvas();
    loadImage(item.image);
    E.stage.classList.remove('is-reveal');
    void E.stage.offsetWidth;
    E.stage.classList.add('is-reveal');
    revealT0 = performance.now() / 1000;
    if (gl) renderGL(revealT0);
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
    initGL();
    sizeCanvas();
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
