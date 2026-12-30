/* 涌浪 Canvas 与流星夜星空 Canvas */
(function () {
  'use strict';

  function WaveCanvas(canvas, opts) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mode = opts.mode || 'red'; // red | teal
    this.isMobile = !!opts.isMobile;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2);
    this.reduced = !!opts.reduced;
    this.master = !!opts.master;
    this.t = 0;
    this.paused = false;
    this.visible = true;
    this.raf = 0;
    this.resize();
    if (this.reduced) this.render();
    else if (!this.master) this.start();
  }

  WaveCanvas.prototype.resize = function () {
    this.w = this.canvas.clientWidth || window.innerWidth;
    this.h = this.canvas.clientHeight || window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  };

  // v14 海面柔和暖橙反光带（4 条，alpha ≤ .20），横移幅度 ×1.4，明暗起伏可见；不画精细浪花
  var HERO_REFLECT = [
    { base: 0.748, h: 10, ampX: 59,  speed: 0.55, a: 0.20, w: 0.46 },
    { base: 0.790, h: 8,  ampX: 81,  speed: 0.46, a: 0.16, w: 0.38 },
    { base: 0.838, h: 7,  ampX: 101, speed: 0.38, a: 0.13, w: 0.30 },
    { base: 0.892, h: 6,  ampX: 120, speed: 0.31, a: 0.10, w: 0.24 }
  ];
  var TEAL_LAYERS = [
    { base: 0.74, amp: 9, freq: 0.006, speed: 0.4, fill: 'rgba(24,62,70,0.55)', foam: 'rgba(170,215,215,0.10)' },
    { base: 0.80, amp: 12, freq: 0.0045, speed: 0.6, fill: 'rgba(16,46,53,0.68)', foam: 'rgba(160,210,210,0.08)' },
    { base: 0.87, amp: 14, freq: 0.0055, speed: 0.82, fill: 'rgba(9,30,36,0.82)', foam: 'rgba(150,200,200,0.06)' }
  ];

  function waveY(L, x, y0, t, li) {
    return y0
      + Math.sin(x * L.freq + t * L.speed + li * 1.3) * L.amp
      + Math.sin(x * L.freq * 2.3 - t * L.speed * 1.4 + li) * L.amp * 0.34
      + Math.cos(x * L.freq * 0.45 + t * 0.3 + li * 2) * L.amp * 0.42
      + Math.sin(x * L.freq * 5.1 + t * L.speed * 2.2 + li * 3) * L.amp * 0.12;
  }

  WaveCanvas.prototype.renderHeroFoam = function () {
    var ctx = this.ctx, w = this.w, h = this.h, t = this.t;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (var li = 0; li < HERO_REFLECT.length; li++) {
      var L = HERO_REFLECT[li];
      var cx = w * 0.5 + Math.sin(t * L.speed + li * 1.7) * L.ampX;
      var half = w * L.w * 0.5;
      var y = h * L.base + Math.sin(t * L.speed * 0.7 + li) * 1.5;
      var alpha = L.a * (0.64 + 0.36 * Math.sin(t * L.speed * 1.3 + li * 2.1));
      ctx.save();
      ctx.translate(cx, y);
      ctx.scale(1, L.h / (half * 2));
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, half);
      g.addColorStop(0, 'rgba(255,186,112,' + alpha.toFixed(3) + ')');
      g.addColorStop(0.55, 'rgba(255,158,84,' + (alpha * 0.45).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255,140,70,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, half, 0, 6.283); ctx.fill();
      ctx.restore();
    }
  };

  WaveCanvas.prototype.render = function () {
    if (this.mode === 'red') { this.renderHeroFoam(); return; }
    var ctx = this.ctx, w = this.w, h = this.h, t = this.t;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var layers = TEAL_LAYERS;
    for (var li = 0; li < layers.length; li++) {
      var L = layers[li];
      var y0 = h * L.base;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (var x = 0; x <= w + 12; x += 12) {
        var y = waveY(L, x, y0, t, li);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = L.fill;
      ctx.fill();
      // 浪尖反光细线
      ctx.beginPath();
      for (var x2 = 0; x2 <= w + 12; x2 += 12) {
        var y2 = waveY(L, x2, y0, t, li);
        if (x2 === 0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2);
      }
      ctx.strokeStyle = L.foam;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  };

  WaveCanvas.prototype.tick = function (dt) {
    this.t += dt;
    this.render();
  };
  WaveCanvas.prototype.start = function () {
    var self = this;
    if (this.master || this.raf || this.timer || this.reduced) return;
    this.raf = requestAnimationFrame(function loop() {
      self.raf = 0;
      if (self.paused || !self.visible) return;
      self.t += 0.016;
      self.render();
      self.raf = requestAnimationFrame(loop);
    });
    var seen = this.t;
    this.watchdog = setTimeout(function () {
      if (self.t !== seen || self.paused || !self.visible) return;
      if (self.raf) { cancelAnimationFrame(self.raf); self.raf = 0; }
      self.timer = setInterval(function () {
        if (self.paused || !self.visible) return;
        self.t += 0.032; self.render();
      }, 40);
    }, 150);
  };
  WaveCanvas.prototype.stop = function () {
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
    if (this.timer) { clearInterval(this.timer); this.timer = 0; }
    if (this.watchdog) { clearTimeout(this.watchdog); this.watchdog = 0; }
  };
  WaveCanvas.prototype.setPaused = function (v) { this.paused = !!v; if (v) this.stop(); else if (this.visible && !this.reduced) this.start(); };
  WaveCanvas.prototype.setVisible = function (v) { this.visible = !!v; if (!v) this.stop(); else if (!this.paused && !this.reduced) this.start(); };

  // 流星夜星空
  function NightSky(canvas, opts) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.isMobile = !!opts.isMobile;
    this.reduced = !!opts.reduced;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2);
    this.t = 0;
    this.paused = false;
    this.visible = true;
    this.raf = 0;
    this.meteors = [];
    this.resize();
    if (this.reduced) this.render();
    else this.start();
  }
  NightSky.prototype.resize = function () {
    this.w = this.canvas.clientWidth || window.innerWidth;
    this.h = this.canvas.clientHeight || window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    var count = this.isMobile ? 90 : 180;
    this.stars = [];
    for (var i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random() * this.w, y: Math.random() * this.h * 0.8,
        r: 0.4 + Math.random() * 1.3, phase: Math.random() * 6.28,
        a: 0.25 + Math.random() * 0.65
      });
    }
    this.meteors = [];
    if (this.reduced) {
      this.meteors = [
        { x: this.w * 0.72, y: this.h * 0.14, vx: 7, vy: 4, life: 1.5 },
        { x: this.w * 0.26, y: this.h * 0.20, vx: 6, vy: 3.5, life: 1.5 }
      ];
    }
  };
  NightSky.prototype.render = function () {
    var ctx = this.ctx, t = this.t;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    for (var i = 0; i < this.stars.length; i++) {
      var s = this.stars[i];
      ctx.globalAlpha = s.a * (0.65 + 0.35 * Math.sin(t * 1.4 + s.phase));
      ctx.fillStyle = '#E8F1FF';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (var m = 0; m < this.meteors.length; m++) {
      var mt = this.meteors[m];
      var g = ctx.createLinearGradient(mt.x, mt.y, mt.x - mt.vx * 14, mt.y - mt.vy * 14);
      g.addColorStop(0, 'rgba(255,230,190,0.9)');
      g.addColorStop(1, 'rgba(160,200,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(mt.x, mt.y); ctx.lineTo(mt.x - mt.vx * 14, mt.y - mt.vy * 14); ctx.stroke();
      mt.x += mt.vx; mt.y += mt.vy; mt.life -= 0.016;
    }
    this.meteors = this.meteors.filter(function (m) { return m.life > 0; });
    if (!this.reduced && Math.random() < 0.004 && this.meteors.length < 3) {
      var ang = Math.PI * (0.18 + Math.random() * 0.22);
      this.meteors.push({ x: Math.random() * this.w, y: Math.random() * this.h * 0.35, vx: Math.cos(ang) * 8, vy: Math.sin(ang) * 8, life: 1.5 });
    }
  };
  NightSky.prototype.start = function () {
    var self = this;
    if (this.raf || this.timer || this.reduced) return;
    this.raf = requestAnimationFrame(function loop() {
      self.raf = 0;
      if (self.paused || !self.visible) return;
      self.t += 0.016;
      self.render();
      self.raf = requestAnimationFrame(loop);
    });
    var seen = this.t;
    this.watchdog = setTimeout(function () {
      if (self.t !== seen || self.paused || !self.visible) return;
      if (self.raf) { cancelAnimationFrame(self.raf); self.raf = 0; }
      self.timer = setInterval(function () {
        if (self.paused || !self.visible) return;
        self.t += 0.04; self.render();
      }, 50);
    }, 150);
  };
  NightSky.prototype.stop = function () {
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
    if (this.timer) { clearInterval(this.timer); this.timer = 0; }
    if (this.watchdog) { clearTimeout(this.watchdog); this.watchdog = 0; }
  };
  NightSky.prototype.setPaused = function (v) { this.paused = !!v; if (v) this.stop(); else if (this.visible && !this.reduced) this.start(); };
  NightSky.prototype.setVisible = function (v) { this.visible = !!v; if (!v) this.stop(); else if (!this.paused && !this.reduced) this.start(); };

  window.WaveCanvas = WaveCanvas;
  window.NightSky = NightSky;
})();
