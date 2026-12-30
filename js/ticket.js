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

  window.Ticket = { drawScene: drawScene };
})();
