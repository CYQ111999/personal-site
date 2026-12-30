/* 04 生活便签：从点击处向外烧穿，清晰影像为主体，读完即焚、下一张随机、访客上传
 * 服务端共享便签（Store）优先；无后端时降级为本机 localStorage；已读集合只记在本次页面打开期间
 */
(function () {
  'use strict';
  var D = window.SITE_DATA;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var UPLOAD_KEY = 'life_notes_uploads_v1';
  var BURN_MS = reduced ? 0 : 2050;
  var CODA_MS = reduced ? 0 : 560;
  var PTS = 180;
  var MARGIN = 60;

  var E = {};
  var ctx = null, dpr = 1, cw = 0, ch = 0;
  var uploads = [], seen = {}, current = null;
  var active = false, burning = false, raf = 0, t0 = 0, resetTimer = 0;
  var embers = [], smokes = [], ashes = [], seed = 1.7, ignite = { x: 0, y: 0 };
  var toastFn = function (m) { if (window.App && window.App.toast) window.App.toast(m); };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hashId(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return (h % 1000) / 137 + 0.3;
  }
  function load() {
    if (window.Store && window.Store.mode() === 'server') {
      uploads = window.Store.state().guestNotes.slice();
      return;
    }
    try { uploads = JSON.parse(localStorage.getItem(UPLOAD_KEY) || '[]'); if (!Array.isArray(uploads)) uploads = []; }
    catch (e) { uploads = []; }
  }
  function saveUploads() {
    try { localStorage.setItem(UPLOAD_KEY, JSON.stringify(uploads)); return true; }
    catch (e) { return false; }
  }
  function syncPool() {
    if (!window.Store || window.Store.mode() !== 'server') return;
    uploads = window.Store.state().guestNotes.slice();
    if (E.read) {
      var all = pool();
      E.read.textContent = '已读 ' + all.filter(function (n) { return !!seen[n.id]; }).length + ' / ' + all.length;
    }
  }
  function pool() { return D.notes.concat(uploads); }
  function unseen() { return pool().filter(function (n) { return !seen[n.id]; }); }
  function pickRandom(list) {
    var r = (window.crypto && window.crypto.getRandomValues)
      ? window.crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 : Math.random();
    return list[Math.floor(r * list.length) % list.length];
  }

  function sizeCanvas() {
    var wrap = E.wrap.getBoundingClientRect();
    if (!wrap.width || !wrap.height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = wrap.width + MARGIN * 2;
    ch = wrap.height + MARGIN * 2;
    E.fire.width = Math.round(cw * dpr);
    E.fire.height = Math.round(ch * dpr);
    ctx = E.fire.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function clearFire() {
    if (ctx) ctx.clearRect(0, 0, cw, ch);
    embers.length = 0; smokes.length = 0; ashes.length = 0;
  }
  function setIgniteDot(x, y, show) {
    if (!E.ignite) return;
    E.ignite.style.opacity = show ? '1' : '0';
    if (x != null) {
      E.ignite.style.left = x.toFixed(1) + 'px';
      E.ignite.style.top = y.toFixed(1) + 'px';
    }
  }

  function showNote(note, fresh) {
    current = note;
    E.stage.classList.remove('is-empty');
    if (note) { seen[note.id] = true; seed = hashId(note.id); }
    var all = pool();
    var read = all.filter(function (n) { return !!seen[n.id]; }).length;
    E.read.textContent = '已读 ' + read + ' / ' + all.length;
    E.sheet.hidden = false;
    E.sheet.classList.remove('is-fresh');
    E.sheet.style.clipPath = '';
    if (E.clipPath) E.clipPath.setAttribute('d', '');
    setIgniteDot(null, null, false);
    clearFire();
    if (!note) {
      E.sheet.style.visibility = 'hidden';
      E.stage.classList.add('is-empty');
      E.sheet.setAttribute('aria-label', '生活便签');
      if (active) {
        clearTimeout(resetTimer);
        resetTimer = setTimeout(function () {
          resetTimer = 0;
          if (!active) return;
          seen = {};
          pickAndShow(true);
        }, 1600);
      }
      return;
    }
    clearTimeout(resetTimer);
    resetTimer = 0;
    E.sheet.style.visibility = '';
    E.sheet.setAttribute('aria-label', '便签「' + (note.title || '无题') + '」');
    E.date.textContent = note.date || '';
    E.title.textContent = note.title || '';
    E.body.innerHTML = '';
    String(note.body || '').split(/\n+/).forEach(function (line) {
      if (!line.trim()) return;
      var p = document.createElement('p');
      p.textContent = line;
      E.body.appendChild(p);
    });
    if (note.image) {
      E.img.src = note.image;
      E.img.alt = note.title || '';
      E.photo.classList.toggle('is-portrait', !!note.portrait);
      E.photo.hidden = false;
    } else E.photo.hidden = true;
    E.tag.textContent = note.tag || '';
    E.no.textContent = '';
    if (fresh && !reduced) { void E.sheet.offsetWidth; E.sheet.classList.add('is-fresh'); }
  }
  function pickAndShow(fresh) {
    var list = unseen();
    showNote(list.length ? pickRandom(list) : null, fresh);
  }

  /* ---------- 从点击点向外扩张的不规则烧穿前沿（星形简单多边形，不自交） ---------- */
  function contourAt(p, t) {
    var w = Math.max(1, E.sheet.offsetWidth), h = Math.max(1, E.sheet.offsetHeight);
    var ox = clamp(ignite.x, 0, w), oy = clamp(ignite.y, 0, h);
    var grow = p * (1 + 0.48 * p);
    var pts = new Array(PTS);
    for (var i = 0; i < PTS; i++) {
      var a = i / PTS * Math.PI * 2;
      var ca = Math.cos(a), sa = Math.sin(a);
      var tx = ca > 1e-4 ? (w - ox) / ca : (ca < -1e-4 ? -ox / ca : 1e9);
      var ty = sa > 1e-4 ? (h - oy) / sa : (sa < -1e-4 ? -oy / sa : 1e9);
      var edge = Math.max(0, Math.min(tx, ty));
      var f = 0.90 + 0.065 * Math.sin(5 * a + seed) + 0.05 * Math.sin(11 * a - seed * 1.3 + t * 3.0)
        + 0.032 * Math.sin(23 * a + t * 7.2) + 0.018 * Math.sin(37 * a - t * 10.5);
      // 严格留 1px 内缩，避免洞轮廓与外框共线导致 evenodd 填充退化
      var r = Math.max(0, Math.min(edge - 1, (7 + edge * grow) * clamp(f, 0.80, 1.12)));
      pts[i] = { x: ox + ca * r, y: oy + sa * r, a: a, ca: ca, sa: sa, r: r, edge: edge };
    }
    return { pts: pts, w: w, h: h, ox: ox, oy: oy };
  }
  function offsetPath(pts, dist) {
    ctx.beginPath();
    for (var i = 0; i < PTS; i++) {
      var q = pts[i];
      var x = q.x + q.ca * dist, y = q.y + q.sa * dist;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
  function flameAt(x, y, nx, ny, len, wid, t, phase, alpha) {
    var sway = Math.sin(t * 12 + phase) * 7;
    var tx = -ny, ty = nx;
    var ex = x + nx * 6 + sway, ey = y - len;
    var g = ctx.createLinearGradient(x, y, ex, ey);
    g.addColorStop(0, 'rgba(255,224,140,' + (0.92 * alpha).toFixed(3) + ')');
    g.addColorStop(0.28, 'rgba(255,142,42,' + (0.78 * alpha).toFixed(3) + ')');
    g.addColorStop(0.72, 'rgba(205,62,20,' + (0.42 * alpha).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(140,35,12,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - tx * wid, y - ty * wid);
    ctx.quadraticCurveTo(x - tx * wid * 0.5 + sway * 0.3, y - len * 0.48, ex, ey);
    ctx.quadraticCurveTo(x + tx * wid * 0.5 + sway * 0.3, y - len * 0.48, x + tx * wid, y + ty * wid);
    ctx.closePath();
    ctx.fill();
  }
  function spawnParticles(pts, intensity) {
    for (var k = 0; k < 3; k++) {
      var q = pts[Math.floor(Math.random() * PTS)];
      embers.push({
        x: q.x + q.ca * 3, y: q.y + q.sa * 3,
        vx: (Math.random() - 0.42) * 44 + q.ca * 12,
        vy: -42 - Math.random() * 96,
        life: 0.55 + Math.random() * 0.9, age: 0, r: 0.8 + Math.random() * 1.8
      });
    }
    if (embers.length > 140) embers.splice(0, embers.length - 140);
    if (Math.random() < 0.75) {
      var qa = pts[Math.floor(Math.random() * PTS)];
      ashes.push({
        x: qa.x + qa.ca * 5, y: qa.y + qa.sa * 5,
        vx: (Math.random() - 0.5) * 52, vy: -20 - Math.random() * 55,
        life: 0.9 + Math.random() * 1.2, age: 0,
        w: 2 + Math.random() * 5, h: 1 + Math.random() * 3,
        rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 7
      });
      if (ashes.length > 80) ashes.splice(0, ashes.length - 80);
    }
    if (Math.random() < 0.30) {
      var q2 = pts[Math.floor(Math.random() * PTS)];
      smokes.push({ x: q2.x + q2.ca * 8, y: q2.y + q2.sa * 8 - 10,
        vx: (Math.random() - 0.5) * 18, vy: -26 - Math.random() * 24,
        life: 1.2 + Math.random() * 0.9, age: 0, r: 14 + Math.random() * 20 });
      if (smokes.length > 26) smokes.splice(0, smokes.length - 26);
    }
  }
  function paintParticles(dt) {
    for (var i = smokes.length - 1; i >= 0; i--) {
      var sm = smokes[i];
      sm.age += dt;
      if (sm.age >= sm.life) { smokes.splice(i, 1); continue; }
      sm.x += sm.vx * dt; sm.y += sm.vy * dt;
      var a = (1 - sm.age / sm.life) * 0.13;
      var r = sm.r * (1 + sm.age * 0.9);
      var g = ctx.createRadialGradient(sm.x, sm.y, 0, sm.x, sm.y, r);
      g.addColorStop(0, 'rgba(92,84,76,' + a.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(92,84,76,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(sm.x, sm.y, r, 0, 6.283); ctx.fill();
    }
    for (var m = embers.length - 1; m >= 0; m--) {
      var em = embers[m];
      em.age += dt;
      if (em.age >= em.life) { embers.splice(m, 1); continue; }
      em.x += em.vx * dt; em.y += em.vy * dt;
      em.vx *= 0.985; em.vy *= 0.992;
      var ea = 1 - em.age / em.life;
      ctx.fillStyle = 'rgba(255,' + Math.round(120 + 110 * ea) + ',52,' + (ea * 0.92).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(em.x, em.y, em.r * (0.4 + ea * 0.6), 0, 6.283); ctx.fill();
    }
    for (var a2 = ashes.length - 1; a2 >= 0; a2--) {
      var ash = ashes[a2];
      ash.age += dt;
      if (ash.age >= ash.life) { ashes.splice(a2, 1); continue; }
      ash.vy += 74 * dt;
      ash.x += (ash.vx + Math.sin(ash.age * 6 + ash.rot) * 16) * dt;
      ash.y += ash.vy * dt;
      ash.rot += ash.spin * dt;
      var aa = (1 - ash.age / ash.life) * 0.62;
      ctx.save();
      ctx.translate(ash.x, ash.y); ctx.rotate(ash.rot);
      ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(ash.age * 8 + ash.rot))));
      ctx.fillStyle = 'rgba(46,40,36,' + aa.toFixed(3) + ')';
      ctx.fillRect(-ash.w / 2, -ash.h / 2, ash.w, ash.h);
      ctx.restore();
    }
  }
  function drawFrame(now) {
    raf = 0;
    if (!burning) return;
    var elapsed = now - t0;
    var p = clamp(elapsed / BURN_MS, 0, 1);
    var t = elapsed / 1000;
    var dt = 0.016;
    ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    ctx.translate(MARGIN, MARGIN);

    if (p < 0.965) {
      var C = contourAt(p, t), pts = C.pts;
      var d = 'M0 0H' + C.w + 'V' + C.h + 'H0Z';
      for (var i = 0; i < PTS; i++) d += (i ? 'L' : 'M') + pts[i].x.toFixed(1) + ' ' + pts[i].y.toFixed(1);
      E.clipPath.setAttribute('d', d + 'Z');

      var intensity = clamp(Math.sin(Math.PI * clamp(p * 1.06, 0, 1)), 0.12, 1);
      ctx.lineJoin = 'round';
      // 由外向内：热熏黄褐 → 焦褐 → 炭黑 → 炽热火口
      offsetPath(pts, 11); ctx.lineWidth = 28;
      ctx.strokeStyle = 'rgba(142,72,26,' + (0.18 * intensity).toFixed(3) + ')'; ctx.stroke();
      offsetPath(pts, 5); ctx.lineWidth = 14;
      ctx.strokeStyle = 'rgba(86,38,16,' + (0.46 * intensity).toFixed(3) + ')'; ctx.stroke();
      offsetPath(pts, 1); ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(26,12,9,' + (0.86 * intensity).toFixed(3) + ')'; ctx.stroke();
      ctx.shadowColor = 'rgba(255,104,26,.9)'; ctx.shadowBlur = 18;
      offsetPath(pts, -1); ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(255,148,44,' + (0.92 * intensity).toFixed(3) + ')'; ctx.stroke();
      ctx.shadowBlur = 0;

      // 向上摇曳的火舌：高低参差、疏密不均，带暖橙光晕
      ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = 'rgba(255,108,28,.48)'; ctx.shadowBlur = 20;
      for (var j = 0; j < PTS; j += 2) {
        if (Math.sin(j * 3.7 + seed) < -0.35) continue;
        var q = pts[j];
        var flick = 0.45 + 0.55 * Math.abs(Math.sin(t * 13 + j * 1.9 + seed));
        var vary = 0.55 + 0.75 * Math.abs(Math.sin(j * 2.3 + t * 6 + seed));
        flameAt(q.x, q.y, q.ca, q.sa, (26 + 40 * flick) * vary * intensity, 7 + 5 * flick, t, j * 1.3, 0.56 * intensity);
        flameAt(q.x, q.y, q.ca, q.sa, (12 + 22 * flick) * vary * intensity, 4 + 2.5 * flick, t + 0.12, j * 2.1, 0.72 * intensity);
      }
      ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = 'source-over';
      spawnParticles(pts, intensity);
    } else {
      E.sheet.style.clipPath = 'polygon(0% 0%,0% 0%,0% 0%,0% 0%)';
      if (elapsed >= BURN_MS + CODA_MS) {
        burning = false;
        E.sheet.style.clipPath = '';
        clearFire();
        ctx.restore();
        pickAndShow(true);
        return;
      }
    }
    paintParticles(dt);
    ctx.restore();
    raf = requestAnimationFrame(drawFrame);
  }
  function cancelBurn() {
    burning = false;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    E.sheet.style.clipPath = '';
    if (E.clipPath) E.clipPath.setAttribute('d', '');
    setIgniteDot(null, null, false);
    clearFire();
  }
  function burn(evt) {
    if (!active || burning || !current) return;
    if (reduced) { pickAndShow(false); return; }
    var rect = E.sheet.getBoundingClientRect();
    if (evt && typeof evt.clientX === 'number') {
      ignite.x = clamp(evt.clientX - rect.left, 0, rect.width);
      ignite.y = clamp(evt.clientY - rect.top, 0, rect.height);
    } else {
      ignite.x = rect.width / 2;
      ignite.y = rect.height / 2;
    }
    setIgniteDot(null, null, false);
    burning = true;
    E.sheet.style.clipPath = 'url(#burnClip)';
    t0 = performance.now();
    sizeCanvas();
    raf = requestAnimationFrame(drawFrame);
  }

  /* ---------- 访客上传 ---------- */
  function openModal() {
    E.modal.hidden = false;
    E.error.hidden = true;
    E.inputTitle.value = '';
    E.inputBody.value = '';
    E.inputFile.value = '';
    E.fileHint.textContent = '未选择图片';
    E.charCount.textContent = '0 / 240';
    E.inputBody.focus();
  }
  function closeModal() { E.modal.hidden = true; }
  function compressImage(file, done, fail) {
    if (file.size > 8 * 1024 * 1024) { fail('图片请小于 8 MB'); return; }
    var fr = new FileReader();
    fr.onerror = function () { fail('读取图片失败'); };
    fr.onload = function () {
      var img = new Image();
      img.onerror = function () { fail('图片格式无法解析'); };
      img.onload = function () {
        var max = 900, k = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * k));
        c.height = Math.max(1, Math.round(img.height * k));
        var g = c.getContext('2d');
        g.fillStyle = '#FFFDF8';
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        done(c.toDataURL('image/jpeg', 0.76), c.height > c.width * 1.15);
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }
  function submitForm(e) {
    e.preventDefault();
    var body = E.inputBody.value.trim();
    if (!body) { E.error.textContent = '写一句话再夹进纸叠吧'; E.error.hidden = false; return; }
    var title = E.inputTitle.value.trim() || '无题便签';
    var file = E.inputFile.files && E.inputFile.files[0];
    var fail = function (msg) { E.error.textContent = msg || '夹进纸叠失败，稍后再试'; E.error.hidden = false; };
    var finish = function (dataUrl, portrait) {
      if (window.Store && window.Store.mode() === 'server') {
        window.Store.addNote({ title: title, body: body, image: dataUrl || '', portrait: !!portrait })
          .then(function (note) {
            syncPool();
            if (note) seen[note.id] = true;
            closeModal();
            burn();
          }, fail);
        return;
      }
      var d = new Date();
      var date = d.getFullYear() + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + ('0' + d.getDate()).slice(-2);
      var note = {
        id: 'u-' + Date.now() + '-' + Math.floor(Math.random() * 9999),
        title: title, date: date, tag: '访客',
        body: body, image: dataUrl || '', portrait: !!portrait, uploaded: true
      };
      uploads.push(note);
      if (!saveUploads()) { uploads.pop(); fail('存储空间不足，换张更小的图片试试'); return; }
      closeModal();
      burn();
    };
    if (file) compressImage(file, finish, fail);
    else finish('', false);
  }

  function init() {
    E = {
      stage: document.getElementById('notesStage'),
      read: document.getElementById('notesRead'),
      wrap: document.getElementById('noteSheetWrap'),
      sheet: document.getElementById('noteSheet'),
      fire: document.getElementById('noteFire'),
      clipPath: document.getElementById('burnClipPath'),
      ignite: document.getElementById('noteIgnite'),
      date: document.getElementById('noteDate'),
      title: document.getElementById('noteTitle'),
      body: document.getElementById('noteBody'),
      photo: document.getElementById('notePhoto'),
      img: document.getElementById('noteImg'),
      tag: document.getElementById('noteTag'),
      no: document.getElementById('noteNo'),
      add: document.getElementById('noteAdd'),
      modal: document.getElementById('noteModal'),
      form: document.getElementById('noteForm'),
      inputTitle: document.getElementById('noteInputTitle'),
      inputBody: document.getElementById('noteInputBody'),
      inputFile: document.getElementById('noteInputFile'),
      fileHint: document.getElementById('noteFileHint'),
      charCount: document.getElementById('noteCharCount'),
      error: document.getElementById('noteError')
    };
    if (!E.sheet) return;
    load();
    if (window.Store && window.Store.onChange) window.Store.onChange(syncPool);
    E.sheet.addEventListener('click', function (e) { burn(e); });
    E.sheet.addEventListener('pointermove', function (e) {
      if (burning || E.sheet.style.visibility === 'hidden') { setIgniteDot(null, null, false); return; }
      var r = E.sheet.getBoundingClientRect();
      setIgniteDot(e.clientX - r.left, e.clientY - r.top, true);
    }, { passive: true });
    E.sheet.addEventListener('pointerleave', function () { setIgniteDot(null, null, false); });
    E.sheet.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); burn(); }
    });
    E.add.addEventListener('click', openModal);
    E.inputBody.addEventListener('input', function () { E.charCount.textContent = E.inputBody.value.length + ' / 240'; });
    E.inputFile.addEventListener('change', function () {
      var f = E.inputFile.files && E.inputFile.files[0];
      E.fileHint.textContent = f ? f.name + ' · ' + Math.round(f.size / 1024) + ' KB' : '未选择图片';
    });
    E.form.addEventListener('submit', submitForm);
    document.querySelectorAll('[data-close="note"]').forEach(function (b) { b.addEventListener('click', closeModal); });
    window.addEventListener('resize', function () { if (active) sizeCanvas(); });
  }
  function enter() {
    active = true;
    cancelBurn();
    sizeCanvas();
    var start = function () {
      if (!active) return;
      if (!unseen().length) seen = {};
      pickAndShow(false);
    };
    if (window.Store && window.Store.mode() === 'server') {
      window.Store.refresh().then(start);
    } else start();
  }
  function leave() { active = false; clearTimeout(resetTimer); resetTimer = 0; cancelBurn(); }

  window.Notes = {
    init: init, enter: enter, leave: leave, burn: burn,
    openModal: openModal, closeModal: closeModal,
    state: function () {
      var all = pool();
      return { active: active, burning: burning, currentId: current ? current.id : null,
        ignite: { x: Math.round(ignite.x), y: Math.round(ignite.y) },
        total: all.length, readCount: all.filter(function (n) { return !!seen[n.id]; }).length,
        unseenCount: unseen().length, uploads: uploads.length, seenIds: Object.keys(seen),
        empty: E.stage ? E.stage.classList.contains('is-empty') : false };
    },
    pool: pool
  };
})();
