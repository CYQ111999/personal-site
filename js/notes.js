/* 04 生活便签：纸张燃烧阅读、已读不回头、随机未读下一张、访客本地上传
 * 零外部依赖：内置纸样 + localStorage 访客便签 + sessionStorage 本次访问已读集合
 */
(function () {
  'use strict';
  var D = window.SITE_DATA;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var UPLOAD_KEY = 'life_notes_uploads_v1';
  var SEEN_KEY = 'life_notes_seen_v1';
  var BURN_MS = reduced ? 0 : 1350;
  var PTS = 128;
  var MARGIN = 34;

  var E = {};
  var ctx = null, dpr = 1, cw = 0, ch = 0;
  var uploads = [], seen = {}, current = null;
  var active = false, burning = false, raf = 0, t0 = 0;
  var embers = [], seed = 1.7;
  var toastFn = function (m) { if (window.App && window.App.toast) window.App.toast(m); };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hashId(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return (h % 1000) / 137 + 0.3;
  }
  function load() {
    try { uploads = JSON.parse(localStorage.getItem(UPLOAD_KEY) || '[]'); if (!Array.isArray(uploads)) uploads = []; }
    catch (e) { uploads = []; }
    try {
      var s = JSON.parse(sessionStorage.getItem(SEEN_KEY) || '[]');
      if (Array.isArray(s)) s.forEach(function (id) { seen[id] = true; });
    } catch (e) {}
  }
  function saveUploads() {
    try { localStorage.setItem(UPLOAD_KEY, JSON.stringify(uploads)); return true; }
    catch (e) { return false; }
  }
  function saveSeen() {
    try { sessionStorage.setItem(SEEN_KEY, JSON.stringify(Object.keys(seen))); } catch (e) {}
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
    embers.length = 0;
  }

  function showNote(note, fresh) {
    current = note;
    if (note) { seen[note.id] = true; seed = hashId(note.id); saveSeen(); }
    var all = pool();
    var read = all.filter(function (n) { return !!seen[n.id]; }).length;
    E.read.textContent = '已读 ' + read + ' / ' + all.length;
    E.sheet.classList.remove('is-ash', 'is-fresh');
    E.sheet.style.clipPath = '';
    E.sheet.style.filter = '';
    clearFire();
    if (!note) {
      E.date.textContent = '';
      E.title.textContent = '这一叠都读过了';
      E.body.innerHTML = '<p>火把每一页都带走了。想再翻一叠，就把纸重新码好。</p>';
      E.photo.hidden = true;
      E.tag.textContent = '灰烬';
      E.no.textContent = '';
      E.sheet.setAttribute('aria-label','这一叠都读过了，重新叠一叠后再看');
      E.reset.hidden = false;
      E.hint.textContent = '本次访问已无未读便签 · 重新叠纸后仍是随机顺序';
      E.sheet.classList.add('is-ash');
      return;
    }
    E.sheet.setAttribute('aria-label', '点击燃烧便签「' + (note.title || '无题') + '」，随机看下一张');
    E.reset.hidden = true;
    E.hint.textContent = '点一下纸卡点燃 · 读过的不会再出现 · 下一张随机 · 便签只存在本机浏览器';
    E.date.textContent = note.date || '随手记';
    E.title.textContent = note.title || '无题';
    E.body.innerHTML = '';
    String(note.body || '').split(/\n+/).forEach(function (line) {
      if (!line.trim()) return;
      var p = document.createElement('p');
      p.textContent = line;
      E.body.appendChild(p);
    });
    if (note.image) {
      E.img.src = note.image;
      E.img.alt = note.title || '便签配图';
      E.photo.classList.toggle('is-portrait', !!note.portrait);
      E.photo.hidden = false;
    } else E.photo.hidden = true;
    E.tag.textContent = note.tag || (note.uploaded ? '访客便签' : '生活便签');
    E.no.textContent = note.code || '';
    if (fresh && !reduced) { void E.sheet.offsetWidth; E.sheet.classList.add('is-fresh'); }
  }
  function pickAndShow(fresh) {
    var list = unseen();
    showNote(list.length ? pickRandom(list) : null, fresh);
  }

  /* ---------- 不规则烧纸轮廓 + 紫橙火舌 + 余烬灰屑 ---------- */
  function contourAt(p, t) {
    var wrap = E.wrap.getBoundingClientRect();
    var w = wrap.width, h = wrap.height, cx = w / 2, cy = h / 2;
    var pts = new Array(PTS);
    for (var i = 0; i < PTS; i++) {
      var a = i / PTS * Math.PI * 2;
      var ca = Math.cos(a), sa = Math.sin(a);
      var rx = Math.abs(ca) < 1e-4 ? 1e9 : (w / 2) / Math.abs(ca);
      var ry = Math.abs(sa) < 1e-4 ? 1e9 : (h / 2) / Math.abs(sa);
      var R = Math.min(rx, ry);
      var f = 0.86 + 0.14 * Math.sin(3 * a + seed) + 0.09 * Math.sin(7 * a + seed * 1.9)
        + 0.055 * Math.sin(13 * a - seed * 2.4) + 0.03 * Math.sin(21 * a + t * 8);
      var r = Math.max(0, R * (1 - p * 1.22 * clamp(f, 0.52, 1.16)));
      pts[i] = { x: cx + ca * r, y: cy + sa * r, a: a, r: r };
    }
    return pts;
  }
  function drawFrame(now) {
    raf = 0;
    if (!burning) return;
    var p = clamp((now - t0) / BURN_MS, 0, 1);
    var t = (now - t0) / 1000;
    var pts = contourAt(p, t);
    var clip = [];
    for (var i = 0; i < PTS; i++) {
      clip.push((pts[i].x / (cw - MARGIN * 2) * 100).toFixed(2) + '% ' +
        (pts[i].y / (ch - MARGIN * 2) * 100).toFixed(2) + '%');
    }
    E.sheet.style.clipPath = 'polygon(' + clip.join(',') + ')';
    E.sheet.style.filter = 'sepia(' + (p * 0.35).toFixed(2) + ') brightness(' + (1 - p * 0.28).toFixed(2) + ')';

    ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    ctx.translate(MARGIN, MARGIN);
    // 焦黑外缘与炽热橙红内线
    ctx.beginPath();
    for (var k = 0; k < PTS; k++) { if (k === 0) ctx.moveTo(pts[k].x, pts[k].y); else ctx.lineTo(pts[k].x, pts[k].y); }
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(38,20,14,' + (0.72 * Math.sin(Math.PI * clamp(p * 1.1, 0, 1))).toFixed(3) + ')';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.shadowColor = 'rgba(255,116,36,.85)';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = 'rgba(255,138,44,' + (0.92 * (1 - p * 0.35)).toFixed(3) + ')';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 紫橙火舌（参考烧纸边缘的蓝紫色火焰）
    var intensity = Math.sin(Math.PI * clamp(p * 1.06, 0, 1));
    if (intensity > 0.04) {
      ctx.globalCompositeOperation = 'lighter';
      for (var j = 0; j < PTS; j += 3) {
        var q = pts[j];
        if (q.r < 3) continue;
        var flick = 0.6 + 0.4 * Math.sin(t * 19 + j * 1.7 + seed);
        var len = (11 + 23 * flick) * intensity;
        var nx = Math.cos(q.a), ny = Math.sin(q.a);
        var tx = -ny, ty = nx;
        var wid = 5 + 4 * flick;
        var x0 = q.x, y0 = q.y;
        var x1 = x0 + nx * len + tx * Math.sin(j * 2.3 + t * 11) * 6;
        var y1 = y0 + ny * len + ty * Math.sin(j * 2.3 + t * 11) * 6;
        var g = ctx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, 'rgba(255,148,52,' + (0.62 * intensity).toFixed(3) + ')');
        g.addColorStop(0.42, 'rgba(190,92,255,' + (0.42 * intensity).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(124,76,240,0)');
        ctx.fillStyle = g;
        // 外层柔光紫晕
        ctx.beginPath();
        ctx.moveTo(x0 - tx * wid * 1.9, y0 - ty * wid * 1.9);
        ctx.quadraticCurveTo((x0 + x1) / 2 - tx * wid * 0.8, (y0 + y1) / 2 - ty * wid * 0.8, x1, y1);
        ctx.quadraticCurveTo((x0 + x1) / 2 + tx * wid * 0.8, (y0 + y1) / 2 + ty * wid * 0.8, x0 + tx * wid * 1.9, y0 + ty * wid * 1.9);
        ctx.closePath();
        ctx.fill();
        // 内层亮焰
        var g2 = ctx.createLinearGradient(x0, y0, x1 * 0.86 + x0 * 0.14, y1 * 0.86 + y0 * 0.14);
        g2.addColorStop(0, 'rgba(255,176,76,' + (0.72 * intensity).toFixed(3) + ')');
        g2.addColorStop(0.5, 'rgba(168,96,255,' + (0.36 * intensity).toFixed(3) + ')');
        g2.addColorStop(1, 'rgba(124,76,240,0)');
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.moveTo(x0 - tx * wid * 0.7, y0 - ty * wid * 0.7);
        ctx.quadraticCurveTo((x0 + x1) / 2 - tx * wid * 0.25, (y0 + y1) / 2 - ty * wid * 0.25, x0 + (x1 - x0) * 0.86, y0 + (y1 - y0) * 0.86);
        ctx.quadraticCurveTo((x0 + x1) / 2 + tx * wid * 0.25, (y0 + y1) / 2 + ty * wid * 0.25, x0 + tx * wid * 0.7, y0 + ty * wid * 0.7);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      // 生成余烬与灰屑
      for (var s = 0; s < 4; s++) {
        var idx = Math.floor(Math.random() * PTS), e = pts[idx];
        if (e.r < 2) continue;
        embers.push({
          x: e.x, y: e.y, vx: (Math.random() - 0.35) * 46, vy: -30 - Math.random() * 85,
          life: 0.55 + Math.random() * 0.75, age: 0, r: 0.9 + Math.random() * 2.0,
          ash: Math.random() < 0.32
        });
      }
    }
    for (var m = embers.length - 1; m >= 0; m--) {
      var em = embers[m];
      em.age += 0.016;
      if (em.age >= em.life) { embers.splice(m, 1); continue; }
      em.x += em.vx * 0.016; em.y += em.vy * 0.016;
      em.vx *= 0.985; em.vy *= 0.992;
      var a = 1 - em.age / em.life;
      ctx.fillStyle = em.ash ? 'rgba(58,52,48,' + (a * 0.42).toFixed(3) + ')'
        : 'rgba(255,' + Math.round(110 + 90 * a) + ',60,' + (a * 0.9).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(em.x, em.y, em.r * (0.5 + a * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (p >= 1) {
      burning = false;
      E.sheet.classList.remove('is-burning');
      E.sheet.style.clipPath = '';
      E.sheet.style.filter = '';
      clearFire();
      pickAndShow(true);
      return;
    }
    raf = requestAnimationFrame(drawFrame);
  }
  function cancelBurn() {
    burning = false;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    E.sheet.classList.remove('is-burning');
    E.sheet.style.clipPath = '';
    E.sheet.style.filter = '';
    clearFire();
  }
  function burn() {
    if (!active || burning || !current) return;
    if (reduced) { pickAndShow(false); return; }
    burning = true;
    E.sheet.classList.add('is-burning');
    t0 = performance.now();
    sizeCanvas();
    raf = requestAnimationFrame(drawFrame);
  }

  /* ---------- 访客上传：图片压缩后保存在 localStorage ---------- */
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
        done(c.toDataURL('image/jpeg', 0.76));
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
    var finish = function (dataUrl) {
      var d = new Date();
      var date = d.getFullYear() + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + ('0' + d.getDate()).slice(-2);
      var note = {
        id: 'u-' + Date.now() + '-' + Math.floor(Math.random() * 9999),
        title: title, date: '访客便签 · ' + date, tag: '访客',
        body: [body], image: dataUrl || '', uploaded: true, code: 'LOCAL / 本机'
      };
      uploads.push(note);
      if (!saveUploads()) { uploads.pop(); E.error.textContent = '本机存储空间不足，换张更小的图片试试'; E.error.hidden = false; return; }
      closeModal();
      toastFn('便签已夹进纸叠');
      burn();
    };
    if (file) compressImage(file, finish, function (msg) { E.error.textContent = msg; E.error.hidden = false; });
    else finish('');
  }

  function init() {
    E = {
      read: document.getElementById('notesRead'),
      wrap: document.getElementById('noteSheetWrap'),
      sheet: document.getElementById('noteSheet'),
      fire: document.getElementById('noteFire'),
      date: document.getElementById('noteDate'),
      title: document.getElementById('noteTitle'),
      body: document.getElementById('noteBody'),
      photo: document.getElementById('notePhoto'),
      img: document.getElementById('noteImg'),
      tag: document.getElementById('noteTag'),
      no: document.getElementById('noteNo'),
      add: document.getElementById('noteAdd'),
      reset: document.getElementById('noteReset'),
      hint: document.getElementById('notesHint'),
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
    E.sheet.addEventListener('click', function () {
      if (!E.sheet.classList.contains('is-ash')) burn();
    });
    E.sheet.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && !E.sheet.classList.contains('is-ash')) {
        e.preventDefault(); burn();
      }
    });
    E.add.addEventListener('click', openModal);
    E.reset.addEventListener('click', function () { seen = {}; saveSeen(); pickAndShow(true); });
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
    pickAndShow(false);
  }
  function leave() { active = false; cancelBurn(); }

  window.Notes = {
    init: init, enter: enter, leave: leave, burn: burn,
    openModal: openModal, closeModal: closeModal,
    state: function () {
      var all = pool();
      return { active: active, burning: burning, currentId: current ? current.id : null,
        total: all.length, readCount: all.filter(function (n) { return !!seen[n.id]; }).length,
        unseenCount: unseen().length, uploads: uploads.length, seenIds: Object.keys(seen) };
    },
    pool: pool
  };
})();
