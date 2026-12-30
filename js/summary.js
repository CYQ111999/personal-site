/* 05 网页总结：第几位客人 / 停留时长 / 便签数 / 留小花 / 打卡图片
 * 服务端共享记录（Store）优先；无后端时降级为本机计数；打卡图为本地 Canvas 生成。
 */
(function () {
  'use strict';
  var D = window.SITE_DATA;
  var VISITOR_KEY = 'whale_visitor_no_v1';
  var VISIT_KEY = 'whale_visit_seen_v1';
  var FLOWER_KEY = 'whale_flowers_v1';
  var FLOWER_VISIT_KEY = 'whale_flower_visit_v1';
  var E = {}, visitorNo = 1, flowers = 0, dwellMs = 0, lastTick = 0, active = false;

  function num(key, fallback) {
    try { var v = parseInt(localStorage.getItem(key) || '', 10); return isFinite(v) && v >= 0 ? v : fallback; }
    catch (e) { return fallback; }
  }
  function store(key, val) { try { localStorage.setItem(key, String(val)); } catch (e) {} }
  function seenSession(key) { try { return !!sessionStorage.getItem(key); } catch (e) { return false; } }
  function markSession(key) { try { sessionStorage.setItem(key, '1'); } catch (e) {} }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtTime(ms) {
    var s = Math.floor(ms / 1000);
    return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
  }
  function dateStr() {
    var d = new Date();
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
  }
  function notesCount() {
    return window.Notes ? window.Notes.state().uploads : 0;
  }
  function toast(m) { if (window.App && window.App.toast) window.App.toast(m); }

  function serverMode() { return !!(window.Store && window.Store.mode() === 'server'); }
  function refresh() {
    if (serverMode()) {
      var st = window.Store.state();
      visitorNo = st.visitors || 1;
      flowers = st.flowers || 0;
    }
    if (E.visitor) E.visitor.textContent = String(visitorNo);
    if (E.time) E.time.textContent = fmtTime(dwellMs);
    if (E.notes) E.notes.textContent = String(notesCount());
    if (E.flowerCount) E.flowerCount.textContent = flowers + ' 朵小花';
    var left = serverMode() ? !window.Store.state().liked : !seenSession(FLOWER_VISIT_KEY);
    if (E.flowerBtn) {
      E.flowerBtn.disabled = !left;
      E.flowerBtnText.textContent = left ? '留下一朵小花' : '已留下小花';
    }
    if (E.likeQ) E.likeQ.textContent = (left ? '喜欢这一趟偶然之鲸吗？' : '谢谢你，把这朵花留在了这里。');
    renderGarden(false);
  }
  function flowerSvg(size, hue) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 40 40');
    svg.setAttribute('class', 'garden-flower');
    svg.style.width = size + 'px'; svg.style.height = size + 'px';
    svg.style.color = hue;
    var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('fill', 'currentColor');
    for (var i = 0; i < 8; i++) {
      var e = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      e.setAttribute('cx', '20'); e.setAttribute('cy', '10'); e.setAttribute('rx', '4.2'); e.setAttribute('ry', '7.6');
      e.setAttribute('transform', 'rotate(' + (i * 45) + ' 20 20)');
      g.appendChild(e);
    }
    svg.appendChild(g);
    var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', '20'); c.setAttribute('cy', '20'); c.setAttribute('r', '4.8');
    c.setAttribute('fill', '#F4D3AD');
    svg.appendChild(c);
    return svg;
  }
  function renderGarden(bloomNew) {
    if (!E.garden) return;
    var hues = ['#F0B7A8', '#E8A2A0', '#F2CFA4', '#D9B7D6', '#EFC0C1', '#E7B489', '#F4D6C4', '#D8A9A2'];
    var total = Math.min(flowers, 12);
    E.garden.innerHTML = '';
    for (var i = 0; i < total; i++) {
      var f = flowerSvg(i % 3 === 0 ? 34 : 27, hues[i % hues.length]);
      f.style.setProperty('--i', String(i));
      if (bloomNew && i === total - 1) f.classList.add('is-bloom');
      E.garden.appendChild(f);
    }
    if (flowers > total) {
      var more = document.createElement('span');
      more.className = 'garden-more';
      more.textContent = '+' + (flowers - total);
      E.garden.appendChild(more);
    }
  }
  function plantFlower() {
    if (serverMode()) {
      if (window.Store.state().liked) return;
      window.Store.plantFlower().then(function () {
        markSession(FLOWER_VISIT_KEY);
        refresh();
        renderGarden(true);
        toast('小花已留在这一页');
      }, function (err) { toast(err && err.message ? err.message : '留言失败，稍后再试'); });
      return;
    }
    if (seenSession(FLOWER_VISIT_KEY)) return;
    flowers += 1;
    store(FLOWER_KEY, flowers);
    markSession(FLOWER_VISIT_KEY);
    refresh();
    renderGarden(true);
    toast('小花已留在这一页');
  }

  /* ---------- 打卡图（1200x680 纯本地 PNG） ---------- */
  function drawFlower(ctx, x, y, r, color) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = color;
    for (var i = 0; i < 8; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 4);
      ctx.beginPath(); ctx.ellipse(0, -r * 0.72, r * 0.25, r * 0.48, 0, 0, 6.283); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#F4D3AD';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, 6.283); ctx.fill();
    ctx.restore();
  }
  function drawBarcode(ctx, x, y, w, h) {
    var s = 130130, cx = x;
    var rnd = function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    while (cx < x + w - 2) {
      var bw = 1.4 + rnd() * 3.2;
      ctx.fillStyle = '#2A2521'; ctx.fillRect(cx, y, bw, h);
      cx += bw + 1.5 + rnd() * 3;
    }
  }
  function drawCheckin(cv) {
    var W = cv.width, H = cv.height, ctx = cv.getContext('2d');
    ctx.fillStyle = '#F3EFE6'; ctx.fillRect(0, 0, W, H);
    // 纸纹颗粒
    var s = 20261230, rnd = function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    ctx.fillStyle = 'rgba(60,50,40,.045)';
    for (var g = 0; g < 900; g++) ctx.fillRect(rnd() * W, rnd() * H, 1.5, 1.5);
    // 左侧黑胶票面
    ctx.fillStyle = '#111010'; ctx.fillRect(34, 34, 566, 612);
    ctx.strokeStyle = '#2E2A27'; ctx.lineWidth = 2; ctx.strokeRect(34, 34, 566, 612);
    ctx.fillStyle = '#F2EDE5';
    ctx.font = '30px "ZCOOL XiaoWei","Songti SC",serif';
    var chars = '偶然之鲸'.split('');
    chars.forEach(function (c, i) { ctx.fillText(c, 58, 104 + i * 42); });
    ctx.save(); ctx.translate(96, 520); ctx.rotate(-Math.PI / 2);
    ctx.font = '12px Georgia,serif'; ctx.globalAlpha = .55; ctx.fillText('A WHALE BY CHANCE', 0, 0); ctx.restore();
    ctx.strokeStyle = '#322E2B'; ctx.beginPath(); ctx.moveTo(126, 34); ctx.lineTo(126, 646); ctx.stroke();
    var sx = 150, sy = 78, sw = 420, sh = 236;
    ctx.save(); ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip();
    ctx.translate(sx, sy);
    if (window.Ticket && window.Ticket.drawScene) window.Ticket.drawScene(ctx, sw, sh, 20261230);
    ctx.restore();
    ctx.strokeStyle = '#4A2420'; ctx.strokeRect(sx, sy, sw, sh);
    ctx.fillStyle = 'rgba(255,235,225,.85)'; ctx.font = '13px "ZCOOL XiaoWei",serif';
    ctx.fillText('千万只飞鸟聚成一头鲸', sx + 12, sy + sh - 14);
    ctx.fillStyle = '#F2EDE5'; ctx.font = '21px "ZCOOL XiaoWei",serif';
    ctx.fillText('陈弈全 · 个人展馆', sx, 386);
    ctx.fillStyle = 'rgba(242,237,229,.58)'; ctx.font = '13px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('把并发的消息与连接，组织成能承受压力的系统。', sx, 418);
    ctx.strokeStyle = '#3A3532'; ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(sx, 466); ctx.lineTo(sx + sw, 466); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(242,237,229,.48)'; ctx.font = '11px monospace';
    ctx.fillText('VISITOR RECEIPT · ' + dateStr(), sx, 500);
    ctx.fillStyle = '#E4B78B'; ctx.font = '15px "ZCOOL XiaoWei",serif';
    ctx.fillText('第 ' + visitorNo + ' 位客人', sx, 536);
    if (flowers > 0) drawFlower(ctx, sx + sw - 28, 530, 16, '#E8A2A0');

    // 右侧统计
    var rx = 646;
    ctx.fillStyle = '#6E6860'; ctx.font = '12px monospace';
    ctx.fillText('AFTER THE CREDITS / 观展回执', rx, 88);
    ctx.fillStyle = '#241F1B'; ctx.font = '36px "ZCOOL XiaoWei","Songti SC",serif';
    ctx.fillText('这一趟，留下了什么', rx, 142);
    ctx.strokeStyle = 'rgba(60,50,40,.22)'; ctx.beginPath(); ctx.moveTo(rx, 168); ctx.lineTo(1156, 168); ctx.stroke();
    var rows = [
      ['第几位客人', '第 ' + visitorNo + ' 位'],
      ['浏览时长', fmtTime(dwellMs)],
      ['留下便签', notesCount() + ' 张'],
      ['留下小花', flowers > 0 ? flowers + ' 朵 · 喜欢' : '还没有留下']
    ];
    rows.forEach(function (r, i) {
      var y = 222 + i * 88;
      ctx.fillStyle = '#867D72'; ctx.font = '12px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(r[0], rx, y);
      ctx.fillStyle = '#241F1B'; ctx.font = '27px "ZCOOL XiaoWei","Songti SC",serif';
      ctx.fillText(r[1], rx, y + 38);
      if (i < rows.length - 1) {
        ctx.strokeStyle = 'rgba(60,50,40,.12)'; ctx.beginPath(); ctx.moveTo(rx, y + 58); ctx.lineTo(1156, y + 58); ctx.stroke();
      }
    });
    if (flowers > 0) {
      for (var f = 0; f < Math.min(flowers, 4); f++) drawFlower(ctx, rx + 18 + f * 38, 594, 12, ['#E8A2A0', '#F2CFA4', '#D9B7D6', '#F0B7A8'][f]);
    }
    ctx.save(); ctx.translate(1082, 560); ctx.rotate(-.14);
    ctx.strokeStyle = '#B43A2E'; ctx.lineWidth = 2; ctx.strokeRect(-58, -24, 116, 48);
    ctx.fillStyle = '#C44636'; ctx.font = '21px "ZCOOL XiaoWei",serif'; ctx.fillText('已打卡', -34, 7);
    ctx.restore();
    drawBarcode(ctx, rx, 548, 236, 32);
    ctx.fillStyle = '#7A7268'; ctx.font = '11px monospace';
    ctx.fillText('AC-2026-0130 · CYQ111999 · ' + dateStr(), rx, 618);
    return cv.toDataURL('image/png');
  }
  function openCheckin() {
    refresh();
    var cv = E.preview;
    drawCheckin(cv);
    E.modal.hidden = false;
  }
  function saveCheckin() {
    try {
      var url = drawCheckin(E.preview);
      var a = document.createElement('a');
      a.download = '偶然之鲸-观展打卡-' + dateStr() + '.png';
      a.href = url;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      toast('打卡图已生成');
    } catch (err) { toast('生成失败：' + err.message); }
  }

  function init() {
    E = {
      visitor: document.getElementById('sumVisitor'),
      time: document.getElementById('sumTime'),
      notes: document.getElementById('sumNotes'),
      flowerCount: document.getElementById('flowerCount'),
      flowerBtn: document.getElementById('flowerBtn'),
      flowerBtnText: document.getElementById('flowerBtnText'),
      likeQ: document.getElementById('likeQuestion'),
      garden: document.getElementById('flowerGarden'),
      checkinBtn: document.getElementById('checkinBtn'),
      modal: document.getElementById('checkinModal'),
      preview: document.getElementById('checkinPreview'),
      save: document.getElementById('checkinSave')
    };
    if (!E.visitor) return;
    visitorNo = num(VISITOR_KEY, 0);
    if (!seenSession(VISIT_KEY)) {
      visitorNo += 1;
      store(VISITOR_KEY, visitorNo);
      markSession(VISIT_KEY);
    }
    if (visitorNo < 1) visitorNo = 1;
    flowers = num(FLOWER_KEY, 0);
    lastTick = Date.now();
    setInterval(function () {
      var now = Date.now();
      if (!document.hidden) dwellMs += Math.min(2000, now - lastTick);
      lastTick = now;
      if (active && E.time) E.time.textContent = fmtTime(dwellMs);
    }, 1000);
    if (window.Store && window.Store.onChange) window.Store.onChange(refresh);
    E.flowerBtn.addEventListener('click', plantFlower);
    E.checkinBtn.addEventListener('click', openCheckin);
    E.save.addEventListener('click', saveCheckin);
    document.querySelectorAll('[data-close="checkin"]').forEach(function (b) {
      b.addEventListener('click', function () { E.modal.hidden = true; });
    });
    refresh();
  }
  function enter() {
    active = true;
    if (serverMode()) window.Store.refresh().then(refresh);
    else refresh();
  }
  function leave() { active = false; }

  window.Summary = {
    init: init, enter: enter, leave: leave,
    refresh: refresh, drawCheckin: drawCheckin,
    state: function () {
      return { visitor: visitorNo, flowers: flowers, dwellMs: dwellMs,
        notes: notesCount(), mode: serverMode() ? 'server' : 'local',
        likedThisVisit: serverMode() ? !!window.Store.state().liked : seenSession(FLOWER_VISIT_KEY) };
    }
  };
})();
