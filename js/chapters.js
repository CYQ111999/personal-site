/* 02 放映室（10 个原创 GitHub 项目）与 04 关于我：胶片帧、项目索引与程序化画面 */
(function () {
  'use strict';
  var D = window.SITE_DATA;
  var activeFilm = 0;
  var filmFrames = [], railItems = [];

  function seeded(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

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
    } else if (art === 'shield') {
      ctx.fillStyle = '#17131E'; ctx.fillRect(0,0,w,h);
      ctx.strokeStyle = 'rgba(230,190,140,.62)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(w*.5, 46); ctx.lineTo(w*.82, 72); ctx.lineTo(w*.76, h*.66);
      ctx.quadraticCurveTo(w*.5, h*.84, w*.24, h*.66); ctx.lineTo(w*.18, 72); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,184,107,.22)'; ctx.fill();
      for (var q = 0; q < 4; q++) {
        ctx.fillStyle = '#E4B78B'; ctx.fillRect(w*.32, 108 + q*24, (q===3?.42:.56)*w, 3);
      }
    } else if (art === 'exam') {
      ctx.fillStyle = '#121820'; ctx.fillRect(0,0,w,h);
      ctx.fillStyle = 'rgba(238,232,220,.88)'; ctx.fillRect(28, 42, w-56, h-84);
      ctx.strokeStyle = 'rgba(40,45,52,.4)'; ctx.lineWidth = 1;
      for (var e = 0; e < 7; e++) {
        ctx.beginPath(); ctx.moveTo(42, 64 + e*22); ctx.lineTo(w-44, 64 + e*22); ctx.stroke();
        ctx.fillStyle = e === 2 ? '#C98A4B' : 'rgba(40,45,52,.45)';
        ctx.fillRect(42, 70 + e*22, (e%3===0?.45:.62)*(w-90), 4);
      }
    } else if (art === 'focus') {
      var fg = ctx.createRadialGradient(w*.5,h*.45,10,w*.5,h*.45,h*.62);
      fg.addColorStop(0,'#3A4C52'); fg.addColorStop(1,'#0D171A');
      ctx.fillStyle = fg; ctx.fillRect(0,0,w,h);
      ctx.strokeStyle = 'rgba(180,235,230,.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(w*.5, h*.42, 44, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.arc(w*.5, h*.42, 24, 0, 6.283); ctx.stroke();
      ctx.fillStyle = '#8FC7D6';
      for (var t = 0; t < 12; t++) {
        var a = t * Math.PI / 6;
        ctx.fillRect(w*.5 + Math.cos(a)*56 - 2, h*.42 + Math.sin(a)*56 - 2, 4, 4);
      }
    } else if (art === 'lock') {
      ctx.fillStyle = '#14191D'; ctx.fillRect(0,0,w,h);
      ctx.strokeStyle = 'rgba(150,200,225,.55)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(24, 32, w-48, h-64);
      ctx.fillStyle = 'rgba(255,184,107,.18)'; ctx.fillRect(w-38, 32, 14, h-64);
      ctx.strokeStyle = '#FFB86B'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(w*.46, h*.46, 20, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#E4B78B'; ctx.fillRect(w*.46-25, h*.46, 50, 42);
      ctx.fillStyle = '#14191D'; ctx.fillRect(w*.46-3, h*.46+12, 6, 16);
    } else if (art === 'agent') {
      ctx.fillStyle = '#191213'; ctx.fillRect(0,0,w,h);
      ctx.strokeStyle = 'rgba(255,184,107,.5)'; ctx.lineWidth = 1.2;
      for (var n = 0; n < 6; n++) {
        ctx.beginPath(); ctx.arc(w*.5, h*.42, 18 + n*18, 0, 6.283); ctx.stroke();
      }
      ctx.fillStyle = '#FFB86B';
      for (var p = 0; p < 8; p++) {
        var ang = p * Math.PI / 4;
        ctx.fillRect(w*.5 + Math.cos(ang)*86 - 3, h*.42 + Math.sin(ang)*86 - 3, 6, 6);
      }
      ctx.font = '9px monospace'; ctx.fillStyle = 'rgba(240,225,205,.7)';
      ctx.fillText('auto · learn · ship', 22, h - 28);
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
    ctx.fillStyle = 'rgba(0,0,0,.12)';
    for (var k = 0; k < 40; k++) ctx.fillRect(rnd()*w, rnd()*h, 2, 2);
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function initFilm() {
    var strip = document.getElementById('filmStrip');
    var rail = document.getElementById('filmIndexRail');
    D.projects.forEach(function (project, i) {
      var frame = document.createElement('button');
      frame.type = 'button';
      frame.className = 'film-frame';
      frame.setAttribute('aria-label', '项目 ' + project.name + '，' + project.stars + ' stars');
      var inner = document.createElement('div');
      inner.className = 'film-inner';
      var cv = document.createElement('canvas');
      cv.width = 240; cv.height = 320;
      drawFilmArt(cv, project.art, 1000 + i * 77);
      inner.appendChild(cv);
      frame.appendChild(inner);
      var num = document.createElement('span');
      num.className = 'film-frame-num';
      num.textContent = pad2(i + 1);
      frame.appendChild(num);
      frame.addEventListener('click', function () { setFilm(i); });
      strip.appendChild(frame);
      filmFrames.push(frame);

      if (rail) {
        var ri = document.createElement('button');
        ri.type = 'button';
        ri.className = 'fi-item';
        ri.setAttribute('aria-label', '查看项目 ' + project.name);
        ri.innerHTML = '<span class="fi-num">' + pad2(i + 1) + '</span>' +
          '<span class="fi-name">' + project.name + '</span>' +
          '<span class="fi-star">★ ' + project.stars + '</span>';
        ri.addEventListener('click', function () { setFilm(i); });
        rail.appendChild(ri);
        railItems.push(ri);
      }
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
    // 10 帧胶片卷：按当前帧平移，使选中帧始终居中可见
    var vw = window.innerWidth;
    var frameW = mobile ? 96 : (vw <= 1024 ? 126 : 156);
    var totalW = D.projects.length * frameW;
    var visibleW = Math.min(vw * (mobile ? .96 : .96), vw <= 1024 ? 980 : 1160);
    var baseLeft = (vw - totalW) / 2;
    var want = vw * .46 - (baseLeft + i * frameW + frameW / 2);
    var minDx = visibleW - totalW - baseLeft;
    var maxDx = -baseLeft;
    var shift = Math.max(minDx, Math.min(maxDx, want));
    strip.style.transform = 'translate(-50%,-50%) translateX(' + shift.toFixed(1) + 'px)';
    filmFrames.forEach(function (frame, k) {
      var off = k - i;
      var amp = mobile ? 16 : 46;
      var y = -amp * Math.sin(Math.min(1, Math.abs(off) / 2.6) * Math.PI / 2);
      var rot = off * (mobile ? -2.5 : -5);
      frame.style.transform = 'translateY(' + y.toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg)' + (k === i ? ' scale(1.12)' : '');
      frame.classList.toggle('is-active', k === i);
    });
    railItems.forEach(function (item, k) {
      item.classList.toggle('is-active', k === i);
      if (k === i && mobile) item.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    });
    document.getElementById('filmIndex').textContent = pad2(i + 1) + ' / ' + pad2(D.projects.length);
    document.getElementById('filmDetail').innerHTML =
      '<h3>' + p.name + ' <small>★ ' + p.stars + '</small></h3>' +
      '<p class="film-meta">' + p.year + ' · ' + (p.lang || '') + ' · CYQ111999/' + p.name + '</p>' +
      '<p class="film-tagline">' + p.tagline + '</p>' +
      '<p class="film-desc">' + p.description + '</p>' +
      '<div class="film-stack">' + p.stack + '</div>' +
      '<a class="film-link" href="' + p.url + '" target="_blank" rel="noopener noreferrer">打开 GitHub 仓库 ↗</a>';
  }

  /* ---------- 04 关于我 ---------- */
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
      initFilm();
      initAbout();
    },
    setFilm: setFilm,
    getFilm: function () { return activeFilm; }
  };
})();
