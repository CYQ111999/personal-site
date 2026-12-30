/* 纪念票：缩略画面绘制与纯本地 PNG 生成 */
(function () {
  'use strict';
  var D = window.SITE_DATA;

  function drawScene(ctx, w, h, seed) {
    var s = seed || 1;
    var rnd = function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#8E0202'); sky.addColorStop(.5, '#D90808');
    sky.addColorStop(.82, '#FF3A0A'); sky.addColorStop(1, '#FF6B1A');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    // 云纹
    ctx.fillStyle = 'rgba(90,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(w*.14, h*.22, w*.26, h*.14, 0, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.ellipse(w*.88, h*.18, w*.22, h*.12, 0, 0, 6.283); ctx.fill();

    // 鲸鱼剪影（鸟群点阵）
    ctx.save();
    ctx.translate(w * .52, h * .42);
    ctx.rotate(-12 * Math.PI / 180);
    var sc = Math.min(w * .78 / 1084, h * .64 / 509);
    ctx.scale(sc * 1.15, sc * 0.85);
    var whale = new Path2D();
    whale.moveTo(430,-95);
    whale.bezierCurveTo(470,-80,485,-40,478,0);
    whale.bezierCurveTo(470,45,430,75,360,86);
    whale.bezierCurveTo(230,105,60,92,-110,52);
    whale.bezierCurveTo(-165,38,-200,22,-220,10);
    whale.bezierCurveTo(-275,-18,-330,-95,-395,-140);
    whale.bezierCurveTo(-410,-148,-420,-135,-405,-115);
    whale.bezierCurveTo(-375,-70,-340,-25,-292,2);
    whale.bezierCurveTo(-330,18,-380,80,-415,140);
    whale.bezierCurveTo(-425,158,-405,165,-390,150);
    whale.bezierCurveTo(-330,105,-275,48,-220,24);
    whale.bezierCurveTo(-150,0,-40,-32,90,-60);
    whale.bezierCurveTo(220,-88,350,-108,430,-95);
    whale.closePath();
    whale.moveTo(95,72);
    whale.bezierCurveTo(40,125,-15,190,-60,212);
    whale.bezierCurveTo(-72,218,-78,205,-68,192);
    whale.bezierCurveTo(-35,145,10,100,55,72);
    whale.closePath();
    ctx.fillStyle = '#0B0505';
    ctx.fill(whale);
    ctx.restore();
    // 鸟群质感：在鲸鱼范围内叠加暗色小弧
    ctx.save();
    ctx.translate(w * .52, h * .42);
    ctx.rotate(-12 * Math.PI / 180);
    ctx.scale(sc * 1.15, sc * 0.85);
    ctx.fillStyle = 'rgba(255,60,20,.35)';
    for (var i = 0; i < 260; i++) {
      var x = -380 + rnd() * 840, y = -130 + rnd() * 320;
      ctx.fillRect(x, y, 3 + rnd()*4, 1.2);
    }
    ctx.restore();
    // 外围大鸟
    ctx.strokeStyle = '#0B0505'; ctx.lineWidth = Math.max(1, w/300);
    for (var e = 0; e < 9; e++) {
      var ex = w * (0.1 + rnd() * .82), ey = h * (0.1 + rnd() * .55);
      var sz = w * (0.012 + rnd() * 0.014);
      ctx.beginPath();
      ctx.moveTo(ex - sz, ey - sz*.3);
      ctx.quadraticCurveTo(ex - sz*.4, ey - sz*.7, ex, ey);
      ctx.quadraticCurveTo(ex + sz*.4, ey - sz*.7, ex + sz, ey - sz*.3);
      ctx.stroke();
    }
    // 涌浪
    var layers = [['rgba(92,8,6,.85)',.77],['rgba(54,5,5,.9)',.83],['rgba(20,2,2,.96)',.9]];
    layers.forEach(function (L, li) {
      ctx.beginPath(); ctx.moveTo(0, h);
      for (var x = 0; x <= w + 8; x += 8) {
        var y = h * L[1] + Math.sin(x * .014 + li * 1.4) * (h * .022) + Math.cos(x * .03 - li) * (h * .008);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h); ctx.closePath();
      ctx.fillStyle = L[0]; ctx.fill();
    });
    // 中央礁石与背影
    ctx.fillStyle = '#080202';
    ctx.beginPath();
    ctx.moveTo(w*.36,h); ctx.quadraticCurveTo(w*.46,h*.88,w*.5,h*.86);
    ctx.quadraticCurveTo(w*.54,h*.88,w*.64,h); ctx.closePath(); ctx.fill();
    var fx = w*.5, fy = h*.86;
    ctx.beginPath(); ctx.arc(fx, fy - h*.075, Math.max(2, h*.018), 0, 6.283); ctx.fill();
    ctx.fillRect(fx - h*.018, fy - h*.055, h*.036, h*.065);
    ctx.fillRect(fx - h*.014, fy + h*.008, h*.01, h*.02);
    ctx.fillRect(fx + h*.004, fy + h*.008, h*.01, h*.02);
  }

  function drawBarcode(ctx, x, y, w, h) {
    var s = 424242;
    var rnd = function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    var cx = x;
    while (cx < x + w - 2) {
      var bw = 1.4 + rnd() * 3.4;
      ctx.fillStyle = '#EAE4DA';
      ctx.fillRect(cx, y, bw, h);
      cx += bw + 1.5 + rnd() * 3;
    }
  }

  function initTicket() {
    var thumb = document.getElementById('ticketThumb');
    var tctx = thumb.getContext('2d');
    drawScene(tctx, thumb.width, thumb.height, 20261230);
    document.getElementById('ticketSave').addEventListener('click', saveTicket);
  }

  function saveTicket() {
    try { return saveTicketInner(); }
    catch (err) {
      if (window.App && window.App.toast) window.App.toast('生成失败：' + err.message);
      else alert('生成失败：' + err.message);
    }
  }
  function saveTicketInner() {
    var W = 1200, H = 680;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#F5F2EA'; ctx.fillRect(0, 0, W, H);
    // 黑色票根
    ctx.fillStyle = '#0E0D0D'; ctx.fillRect(34, 34, W - 68, 540);
    ctx.strokeStyle = '#2B2826'; ctx.lineWidth = 2; ctx.strokeRect(34, 34, W - 68, 540);
    // 左侧竖排标题
    ctx.fillStyle = '#F2EDE5';
    ctx.font = '44px "Songti SC","STSong",serif';
    var chars = '偶然之鲸'.split('');
    chars.forEach(function (c, i) { ctx.fillText(c, 62, 120 + i * 58); });
    ctx.save(); ctx.translate(102, 440); ctx.rotate(-Math.PI/2);
    ctx.font = '13px Georgia,serif'; ctx.globalAlpha = .6; ctx.fillText('A WHALE BY CHANCE', 0, 0); ctx.restore();
    ctx.strokeStyle = '#33302D'; ctx.beginPath(); ctx.moveTo(132, 34); ctx.lineTo(132, 574); ctx.stroke();

    // 中央缩略画面
    var sx = 158, sy = 76, sw = 650, sh = 366;
    ctx.save(); ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip();
    ctx.translate(sx, sy); drawScene(ctx, sw, sh, 20261230);
    ctx.restore();
    ctx.strokeStyle = '#4A2320'; ctx.strokeRect(sx, sy, sw, sh);
    ctx.fillStyle = 'rgba(255,235,225,.85)'; ctx.font = '15px "Songti SC",serif';
    ctx.fillText('千万只飞鸟聚成一头鲸', sx + 14, sy + sh - 16);
    ctx.fillStyle = '#F2EDE5'; ctx.font = '22px "Songti SC",serif';
    ctx.fillText('陈弈全 · 个人展馆', sx, 490);
    ctx.fillStyle = 'rgba(242,237,229,.6)'; ctx.font = '14px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('由无数并发的消息与连接，汇聚成能够承受压力的系统。', sx, 522);
    ctx.fillStyle = 'rgba(242,237,229,.4)'; ctx.font = '12px monospace';
    ctx.fillText('Go 后端 · 分布式系统 · Web API · AI 辅助工程 · 开源协作', sx, 548);

    // 右侧信息栏
    var rx = 840;
    ctx.strokeStyle = '#3A3532'; ctx.setLineDash([5,5]);
    ctx.beginPath(); ctx.moveTo(rx - 20, 34); ctx.lineTo(rx - 20, 574); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#F2EDE5';
    var rows = [
      ['馆藏编号', D.about.ticketNumber],
      ['日期', D.about.ticketDate],
      ['馆藏', '10 仓库 · 28 stars'],
      ['上游 PR', '7 个 · 3 已合并']
    ];
    rows.forEach(function (r, i) {
      var ry = 86 + i * 68;
      ctx.fillStyle = 'rgba(242,237,229,.5)'; ctx.font = '12px monospace'; ctx.fillText(r[0], rx, ry);
      ctx.fillStyle = '#F2EDE5'; ctx.font = '18px monospace'; ctx.fillText(r[1], rx, ry + 24);
    });
    ctx.save(); ctx.translate(1090, 320); ctx.rotate(-.16);
    ctx.strokeStyle = '#C42424'; ctx.lineWidth = 2; ctx.strokeRect(-54, -22, 108, 44);
    ctx.fillStyle = '#E14B3A'; ctx.font = '20px "Songti SC",serif'; ctx.fillText('已入馆', -34, 7);
    ctx.restore();
    drawBarcode(ctx, rx, 446, 250, 56);
    ctx.fillStyle = 'rgba(242,237,229,.6)'; ctx.font = '11px monospace';
    ctx.fillText('AC-2026-0130 · CYQ111999', rx, 520);

    // 底部说明
    ctx.fillStyle = '#6E6860'; ctx.font = '13px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('票面数据均来自公开可核实信息 · 纯本地生成', 36, 628);
    ctx.fillStyle = '#171412'; ctx.font = '15px "Songti SC",serif';
    ctx.fillText('保存票根', W - 150, 628);

    try {
      var url = cv.toDataURL('image/png');
      var link = document.createElement('a');
      link.download = '偶然之鲸-纪念票-陈弈全.png';
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      if (window.App && window.App.toast) window.App.toast('纪念票已生成（纯本地 PNG）');
    } catch (err) {
      if (window.App && window.App.toast) window.App.toast('生成失败：' + err.message);
    }
  }

  window.Ticket = { init: initTicket, save: saveTicket };
})();
