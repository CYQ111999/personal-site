/* 02–05 章节内容生成、手绘描边、轨道、胶片与程序化画面 */
(function () {
  'use strict';
  var D = window.SITE_DATA;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function seeded(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  /* ---------- 02 手绘线稿 + 架构节点 ---------- */
  var sketchLines = [];
  var archProgress = 0;

  function initArchitecture() {
    var svg = document.getElementById('archSketch');
    var rnd = seeded(20261230);
    var lines = [];

    // 多条抖动椭圆/弧线组成铅笔手绘鲸形轮廓
    for (var i = 0; i < 64; i++) {
      var rx = 300 + (rnd() - 0.5) * 110;
      var ry = 138 + (rnd() - 0.5) * 62;
      var cx = 520 + (rnd() - 0.5) * 60;
      var cy = 265 + (rnd() - 0.5) * 45;
      var rot = (-14 + (rnd() - 0.5) * 18) * Math.PI / 180;
      var pts = [];
      var steps = 20;
      for (var a = 0; a <= steps; a++) {
        var th = (a / steps) * Math.PI * 2;
        var jitter = 1 + (rnd() - 0.5) * 0.08;
        var ex = Math.cos(th) * rx * jitter;
        var ey = Math.sin(th) * ry * jitter;
        var px = cx + ex * Math.cos(rot) - ey * Math.sin(rot);
        var py = cy + ex * Math.sin(rot) + ey * Math.cos(rot);
        pts.push((a === 0 ? 'M' : 'L') + px.toFixed(1) + ' ' + py.toFixed(1));
      }
      lines.push({ d: pts.join(' '), stroke: '#3B352E', width: 0.5 + rnd() * 0.7, opacity: 0.16 + rnd() * 0.26 });
    }
    // 尾鳍与胸鳍的反复描线
    for (var f = 0; f < 22; f++) {
      var j = (rnd() - 0.5) * 24;
      lines.push({
        d: 'M ' + (255 + j) + ' ' + (300 + j * 0.4) + ' C ' + (180 + j) + ' ' + (235 + j) + ' ' + (120 + j) + ' ' + (175 + j) + ' ' + (90 + j) + ' ' + (155 + j) +
           ' M ' + (255 + j) + ' ' + (300 + j * 0.4) + ' C ' + (185 + j) + ' ' + (355 - j) + ' ' + (135 + j) + ' ' + (405 - j) + ' ' + (105 + j) + ' ' + (430 - j),
        stroke: '#3B352E', width: 0.6 + rnd() * 0.6, opacity: 0.22 + rnd() * 0.28
      });
      lines.push({
        d: 'M ' + (510 + j) + ' ' + (370 + j * 0.3) + ' C ' + (455 + j) + ' ' + (420 + j) + ' ' + (420 + j) + ' ' + (460 + j) + ' ' + (395 + j) + ' ' + (485 + j),
        stroke: '#3B352E', width: 0.6 + rnd() * 0.5, opacity: 0.18 + rnd() * 0.24
      });
    }
    // 铅笔鲸形主轮廓（与红色关键链路呼应）
    var contour = [
      'M 255 300 C 360 195 560 165 790 205 C 845 215 860 260 800 305 C 650 380 450 375 255 300',
      'M 255 300 L 90 155 M 255 300 L 105 430',
      'M 510 370 C 455 420 420 460 395 485',
      'M 790 205 C 825 190 850 200 860 225'
    ];
    contour.forEach(function (d, ci) {
      for (var r = 0; r < 3; r++) {
        var j = (r - 1) * 6;
        lines.push({ d: d.replace(/(\d+)/g, function (m) { return String(Number(m) + (r - 1) * (ci % 2 ? 4 : 3)); }),
          stroke: '#2E2923', width: 0.9 + r * 0.15, opacity: 0.35 });
      }
    });

    // 构造辅助线与标尺
    for (var g = 0; g < 12; g++) {
      var gx = 120 + g * 68 + (rnd() - 0.5) * 20;
      lines.push({ d: 'M ' + gx + ' 90 L ' + (gx + (rnd() - 0.5) * 30) + ' 470', stroke: '#5A5248', width: 0.45, opacity: 0.12 });
    }

    lines.forEach(function (L) {
      var path = svgEl('path', {
        d: L.d, fill: 'none', stroke: L.stroke, 'stroke-width': L.width.toFixed(2),
        'stroke-opacity': L.opacity.toFixed(2), 'stroke-linecap': 'round'
      });
      svg.appendChild(path);
      var len = path.getTotalLength ? path.getTotalLength() : 600;
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = len;
      sketchLines.push({ el: path, len: len, order: sketchLines.length / (64 + 46 + 12), red: false });
    });

    // 红色关键链路（节点间连线）
    var pts = {};
    D.architecture.nodes.forEach(function (n) { pts[n.id] = [n.x * 10, n.y * 5.6]; });
    var links = [
      ['ws', 'grpc'], ['ws', 'kafka'], ['grpc', 'seq'], ['kafka', 'seq'],
      ['kafka', 'cache'], ['seq', 'store'], ['cache', 'k6'], ['store', 'k6']
    ];
    links.forEach(function (lk, idx) {
      var a = pts[lk[0]], b = pts[lk[1]];
      var mx = (a[0] + b[0]) / 2 + (idx % 2 ? 18 : -18);
      var my = (a[1] + b[1]) / 2 + (idx % 3 ? -14 : 16);
      var path = svgEl('path', {
        d: 'M ' + a[0] + ' ' + a[1] + ' Q ' + mx + ' ' + my + ' ' + b[0] + ' ' + b[1],
        fill: 'none', stroke: '#D90808', 'stroke-width': '1.4', 'stroke-opacity': '0.82', 'stroke-linecap': 'round'
      });
      svg.appendChild(path);
      var len = path.getTotalLength();
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = len;
      sketchLines.push({ el: path, len: len, order: 0.45 + idx / links.length * 0.4, red: true });
    });

    // 红色手绘鲸形重点折线（呼应参考图）
    var redOutline = svgEl('path', {
      d: 'M 255 300 L 90 155 M 255 300 L 105 430 M 255 300 C 360 195 560 165 790 205 C 845 215 860 260 800 305 C 650 380 450 375 255 300',
      fill: 'none', stroke: '#C42424', 'stroke-width': '1.5', 'stroke-opacity': '0.75', 'stroke-linecap': 'round'
    });
    svg.appendChild(redOutline);
    var rlen = redOutline.getTotalLength();
    redOutline.style.strokeDasharray = rlen;
    redOutline.style.strokeDashoffset = rlen;
    sketchLines.push({ el: redOutline, len: rlen, order: 0.55, red: true });

    setSketchProgress(archProgress);

    // 架构节点按钮
    var container = document.getElementById('archNodes');
    D.architecture.nodes.forEach(function (n) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'arch-node' + (n.red ? ' is-red' : '');
      btn.style.left = n.x + '%';
      btn.style.top = n.y + '%';
      btn.dataset.node = n.id;
      btn.innerHTML = '<span class="arch-node-label">' + n.label + '</span><span class="arch-node-metric">' + n.metric + '</span>';
      btn.addEventListener('click', function () { selectArchNode(n.id); });
      container.appendChild(btn);
    });
  }

  function selectArchNode(id) {
    var node = D.architecture.nodes.filter(function (n) { return n.id === id; })[0];
    if (!node) return;
    var box = document.getElementById('archDetail');
    box.innerHTML = '<p class="detail-eyebrow">' + node.layer + ' · ' + node.label + '</p>' +
      '<h3>' + node.metric + '</h3><p>' + node.summary + '</p>' +
      '<p class="arch-detail-stack">' + node.stack + '</p>';
    document.querySelectorAll('.arch-node').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.node === id);
    });
  }

  function setSketchProgress(p) {
    archProgress = Math.max(0, Math.min(1, p));
    sketchLines.forEach(function (L) {
      var local = Math.max(0, Math.min(1, (archProgress - L.order * 0.55) / 0.45));
      L.el.style.strokeDashoffset = (L.len * (1 - local)).toFixed(1);
    });
  }

  /* ---------- 03 流星夜轨道与 PR ---------- */
  var ORBIT_RADII = [130, 215, 300, 385];
  var prState = [];
  var prRaf = 0;
  var prVisible = false;
  var prPaused = false;
  var prReduced = false;

  function initNight() {
    var svg = document.getElementById('nightOrbits');
    ORBIT_RADII.forEach(function (r, i) {
      svg.appendChild(svgEl('circle', {
        cx: 500, cy: 500, r: r, fill: 'none',
        stroke: i % 2 ? 'rgba(160,198,255,0.20)' : 'rgba(160,198,255,0.32)',
        'stroke-width': i === 0 ? '1' : '0.8',
        'stroke-dasharray': i === 2 ? '4 8' : 'none'
      }));
    });
    for (var s = 0; s < 12; s++) {
      var a = (s / 12) * Math.PI * 2;
      svg.appendChild(svgEl('line', {
        x1: 500 + Math.cos(a) * 90, y1: 500 + Math.sin(a) * 90,
        x2: 500 + Math.cos(a) * 410, y2: 500 + Math.sin(a) * 410,
        stroke: 'rgba(160,198,255,0.10)', 'stroke-width': '0.7'
      }));
    }
    svg.appendChild(svgEl('circle', { cx: 500, cy: 500, r: 5, fill: '#FFB86B', opacity: '0.75' }));

    var container = document.getElementById('prNodes');
    D.prs.forEach(function (pr, i) {
      prState.push({ data: pr, angle: pr.angle, speed: pr.state === 'open' ? (i % 2 ? 3.2 : -2.4) : 0 });
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pr-node' + (pr.state === 'merged' ? ' is-merged' : '');
      btn.setAttribute('aria-label', pr.repo + ' #' + pr.num + (pr.state === 'merged' ? ' 已合并' : ' 开放中'));
      btn.innerHTML = '<span class="pr-tip">' + pr.repo.split('/')[1] + ' #' + pr.num + '</span>';
      btn.addEventListener('click', function () { selectPR(pr); });
      container.appendChild(btn);
    });
    positionPRs();
    ensurePRMotion();

    // 诗句
    var poem = document.getElementById('nightPoem');
    D.meteorPoem.forEach(function (line) {
      var span = document.createElement('span');
      span.style.display = 'block';
      span.textContent = line;
      poem.appendChild(span);
    });
    // 文本镜像列表
    var ul = document.getElementById('prListMirror');
    D.prs.forEach(function (pr) {
      var li = document.createElement('li');
      li.innerHTML = '<a href="' + pr.url + '" target="_blank" rel="noopener noreferrer">' + pr.repo + ' #' + pr.num + '</a> · ' +
        (pr.state === 'merged' ? '已合并' : '开放中') + ' — ' + pr.title;
      ul.appendChild(li);
    });
  }

  function positionPRs() {
    var nodes = document.querySelectorAll('.pr-node');
    prState.forEach(function (st, i) {
      var r = ORBIT_RADII[st.data.orbit];
      var a = st.angle * Math.PI / 180;
      var x = 500 + Math.cos(a) * r;
      var y = 500 + Math.sin(a) * r;
      nodes[i].style.left = (x / 10) + '%';
      nodes[i].style.top = (y / 10) + '%';
    });
  }

  var prTicks = 0;
  function tickPR() {
    if (!prVisible || prPaused || prReduced) { prRaf = 0; return; }
    prTicks++;
    prState.forEach(function (st) { if (st.speed) st.angle += st.speed * 0.016; });
    positionPRs();
    prRaf = requestAnimationFrame(tickPR);
  }
  function ensurePRMotion() {
    if (prReduced || prPaused) return;
    setTimeout(function () {
      if (prTicks === 0 && prVisible && !prReduced) {
        if (prRaf) { cancelAnimationFrame(prRaf); prRaf = 0; }
        setInterval(function () {
          if (!prVisible || prPaused || prReduced) return;
          prState.forEach(function (st) { if (st.speed) st.angle += st.speed * 0.016; });
          positionPRs();
        }, 40);
      }
    }, 250);
  }

  function selectPR(pr) {
    var box = document.getElementById('prDetail');
    box.innerHTML = '<button class="detail-close" type="button" id="prDetailClose" aria-label="关闭">×</button>' +
      '<span class="pr-badge ' + pr.state + '">' + pr.repo + ' #' + pr.num + ' · ' + (pr.state === 'merged' ? '已合并' : '开放中') + '</span>' +
      '<h3>' + pr.title + '</h3>' +
      '<p><b>根因：</b>' + pr.cause + '</p>' +
      '<p><b>补丁要点：</b>' + pr.patch + '</p>' +
      '<a href="' + pr.url + '" target="_blank" rel="noopener noreferrer">查看真实 PR ↗</a>';
    document.getElementById('prDetailClose').addEventListener('click', function () { resetPRDetail(); });
    document.querySelectorAll('.pr-node').forEach(function (b, i) {
      b.classList.toggle('is-active', prState[i].data === pr);
    });
  }
  function resetPRDetail() {
    document.getElementById('prDetail').innerHTML =
      '<button class="detail-close" type="button" id="prDetailClose" aria-label="关闭">×</button>' +
      '<p class="detail-eyebrow">点击轨道节点 · 查看上游 PR</p>' +
      '<h3>七次掷向夜空，三次被接住。</h3>' +
      '<p>用 AI 辅助读代码、定位根因、设计测试与审阅补丁；提交前逐项人工复核。</p>';
    document.getElementById('prDetailClose').addEventListener('click', resetPRDetail);
    document.querySelectorAll('.pr-node').forEach(function (b) { b.classList.remove('is-active'); });
  }

  /* ---------- 04 放映室：胶片帧与程序化画面 ---------- */
  var activeFilm = 0;
  var filmFrames = [];

  function drawFilmArt(canvas, art, seed) {
    var ctx = canvas.getContext('2d');
    var w = canvas.width, h = canvas.height;
    var rnd = seeded(seed);
    ctx.clearRect(0, 0, w, h);
    if (art === 'topology') {
      ctx.fillStyle = '#1A1210'; ctx.fillRect(0, 0, w, h);
      var nodes = [[.2,.3],[.5,.22],[.8,.35],[.35,.62],[.68,.68]];
      ctx.strokeStyle = 'rgba(255,150,90,.55)'; ctx.lineWidth = 1.4;
      nodes.forEach(function (n, i) {
        ctx.beginPath(); ctx.moveTo(n[0]*w, n[1]*h);
        var t = nodes[(i+1)%nodes.length]; ctx.lineTo(t[0]*w, t[1]*h); ctx.stroke();
      });
      nodes.forEach(function (n, i) {
        ctx.fillStyle = i % 2 ? '#E86A3A' : '#F2D6B8';
        ctx.beginPath(); ctx.arc(n[0]*w, n[1]*h, 6 + i, 0, 6.283); ctx.fill();
      });
      ctx.strokeStyle = 'rgba(255,220,180,.25)';
      for (var r = 0; r < 3; r++) { ctx.beginPath(); ctx.arc(w*.5,h*.5,30+r*28,0,6.283); ctx.stroke(); }
    } else if (art === 'code') {
      ctx.fillStyle = '#12191E'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(0, 0, w, 18);
      var colors = ['#E4B78B','#8FC7D6','#B5D99C','#D98A8A'];
      for (var l = 0; l < 13; l++) {
        var y = 28 + l * 12;
        ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(10, y, 12, 3);
        var x = 30;
        for (var s = 0; s < 3 + ((rnd()*3)|0); s++) {
          var len = 14 + rnd()*46;
          ctx.fillStyle = colors[(l+s)%colors.length];
          ctx.globalAlpha = .55 + rnd()*.35;
          ctx.fillRect(x, y, len, 3.5);
          x += len + 6;
        }
        ctx.globalAlpha = 1;
      }
    } else if (art === 'wave') {
      var g = ctx.createLinearGradient(0,0,0,h);
      g.addColorStop(0,'#1B2B47'); g.addColorStop(1,'#0A1424');
      ctx.fillStyle = g; ctx.fillRect(0,0,w,h);
      for (var wv = 0; wv < 4; wv++) {
        ctx.beginPath();
        for (var x = 0; x <= w; x += 4) {
          var y = h*.45 + Math.sin(x*.045 + wv*1.1)* (12+wv*6) + Math.cos(x*.02 - wv)*8;
          if (x===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
        }
        ctx.strokeStyle = ['#FFB86B','#8FC7D6','#DDE8FF','#667FA8'][wv];
        ctx.lineWidth = 1.5; ctx.stroke();
      }
      for (var b = 0; b < 9; b++) {
        ctx.fillStyle = 'rgba(255,184,107,.55)';
        ctx.fillRect(14 + b*16, h - 20 - rnd()*30, 8, 10 + rnd()*35);
      }
    } else if (art === 'terminal') {
      ctx.fillStyle = '#0A0F0C'; ctx.fillRect(0,0,w,h);
      ctx.fillStyle = 'rgba(120,220,150,.15)'; ctx.fillRect(0,0,w,16);
      ctx.font = '9px monospace'; ctx.fillStyle = '#8ED9A0';
      var lines = ['$ python main.py','[ok] offline deps','[ok] bank loaded','[ok] submit guard','$ playwright launch','waiting...','[done] 0 errors'];
      lines.forEach(function (t, i) {
        ctx.fillText(t, 10, 34 + i*15);
        if (i === 6) { ctx.fillStyle = '#8ED9A0'; ctx.fillRect(10 + ctx.measureText(t).width + 3, 34 + i*15 - 7, 4, 9); }
      });
    } else {
      ctx.fillStyle = '#151A1F'; ctx.fillRect(0,0,w,h);
      ctx.strokeStyle = 'rgba(140,190,220,.45)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(20, 40); ctx.lineTo(w-20, 40); ctx.stroke();
      ctx.fillStyle = '#2C4B60'; ctx.fillRect(16, 54, w*.62, 30);
      ctx.fillStyle = '#4B6C45'; ctx.fillRect(w*.32, 98, w*.62, 30);
      ctx.fillStyle = 'rgba(230,240,245,.75)';
      ctx.font = '9px monospace';
      ctx.fillText('TCP : 127.0.0.1', 22, 72);
      ctx.fillText('conn pool  ×  N', w*.35, 116);
      for (var d = 0; d < 5; d++) {
        ctx.beginPath(); ctx.arc(24 + d*26, 150, 3, 0, 6.283);
        ctx.fillStyle = d % 2 ? '#E4B78B' : '#8FC7D6'; ctx.fill();
      }
    }
    // 胶片颗粒感
    ctx.fillStyle = 'rgba(0,0,0,.12)';
    for (var n = 0; n < 40; n++) ctx.fillRect(rnd()*w, rnd()*h, 2, 2);
  }

  function initFilm() {
    var strip = document.getElementById('filmStrip');
    D.projects.forEach(function (project, i) {
      var frame = document.createElement('button');
      frame.type = 'button';
      frame.className = 'film-frame';
      frame.setAttribute('aria-label', '项目 ' + project.name);
      var inner = document.createElement('div');
      inner.className = 'film-inner';
      var cv = document.createElement('canvas');
      cv.width = 240; cv.height = 320;
      drawFilmArt(cv, project.art, 1000 + i * 77);
      inner.appendChild(cv);
      frame.appendChild(inner);
      var num = document.createElement('span');
      num.className = 'film-frame-num';
      num.textContent = '0' + (i + 1);
      frame.appendChild(num);
      frame.addEventListener('click', function () { setFilm(i); });
      strip.appendChild(frame);
      filmFrames.push(frame);
    });
    document.getElementById('filmPrev').addEventListener('click', function () { setFilm((activeFilm - 1 + D.projects.length) % D.projects.length); });
    document.getElementById('filmNext').addEventListener('click', function () { setFilm((activeFilm + 1) % D.projects.length); });
    setFilm(0);
  }

  function setFilm(i) {
    activeFilm = i;
    var p = D.projects[i];
    var mobile = window.innerWidth <= 700;
    var strip = document.getElementById('filmStrip');
    strip.style.transform = mobile
      ? 'translate(-50%,-50%) translateX(' + ((2 - i) * 104) + 'px)'
      : 'translate(-50%,-50%)';
    filmFrames.forEach(function (frame, k) {
      var off = k - i;
      var amp = mobile ? 16 : 46;
      var y = -amp * Math.sin(Math.min(1, Math.abs(off) / 2.6) * Math.PI / 2);
      var rot = off * (mobile ? -2.5 : -5);
      frame.style.transform = 'translateY(' + y.toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg)' + (k === i ? ' scale(1.14)' : '');
      frame.classList.toggle('is-active', k === i);
    });
    document.getElementById('filmIndex').textContent = '0' + (i + 1) + ' / 0' + D.projects.length;
    document.getElementById('filmDetail').innerHTML =
      '<h3>' + p.name + ' <small style="font-size:11px;opacity:.6;font-family:var(--mono)">★ ' + p.stars + '</small></h3>' +
      '<p class="film-tagline">' + p.tagline + '</p>' +
      '<p class="film-desc">' + p.description + '</p>' +
      '<div class="film-stack">' + p.stack + '</div>' +
      '<a class="film-link" href="' + p.url + '" target="_blank" rel="noopener noreferrer">打开 GitHub 仓库 ↗</a>';
  }

  /* ---------- 05 关于我 ---------- */
  function initAbout() {
    var ul = document.getElementById('awardList');
    D.awards.forEach(function (a) {
      var li = document.createElement('li');
      li.textContent = a.date + ' · ' + a.title + ' ' + a.level;
      ul.appendChild(li);
    });
  }

  window.Chapters = {
    init: function () {
      initArchitecture();
      initNight();
      initFilm();
      initAbout();
      document.getElementById('prDetailClose').addEventListener('click', resetPRDetail);
    },
    setSketchProgress: setSketchProgress,
    selectArchNode: selectArchNode,
    setNightVisibility: function (v) {
      prVisible = !!v;
      if (v && !prRaf && !prReduced) prRaf = requestAnimationFrame(tickPR);
    },
    setNightPaused: function (v) { prPaused = !!v; },
    setNightReduced: function (v) { prReduced = !!v; },
    setFilm: setFilm,
    getFilm: function () { return activeFilm; }
  };
})();
