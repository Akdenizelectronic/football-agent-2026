/* Football Agent 2026 — Canvas 2D Kulüp Hisse Fiyat & Finans Grafikleri */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});

  /* Kulüp %1 Hisse Fiyat Geçmişi Grafiği (Canvas 2D) */
  function renderStockChart(canvas, history, opts) {
    if (!canvas || !history || !history.length) return;
    opts = opts || {};

    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : { width: 520, height: 190 };
    var cssW = Math.max(240, rect.width || 520);
    var cssH = Math.max(140, rect.height || 190);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var W = canvas.width;
    var H = canvas.height;
    ctx.save();
    ctx.fillStyle = '#080e1c';
    ctx.fillRect(0, 0, W, H);

    var padL = Math.round(64 * dpr);
    var padR = Math.round(18 * dpr);
    var padT = Math.round(20 * dpr);
    var padB = Math.round(26 * dpr);
    var cW = W - padL - padR;
    var cH = H - padT - padB;

    var minP = history[0];
    var maxP = history[0];
    for (var i = 1; i < history.length; i++) {
      if (history[i] < minP) minP = history[i];
      if (history[i] > maxP) maxP = history[i];
    }
    if (opts.avgBuyPrice && opts.avgBuyPrice > 0) {
      if (opts.avgBuyPrice < minP) minP = opts.avgBuyPrice;
      if (opts.avgBuyPrice > maxP) maxP = opts.avgBuyPrice;
    }
    var range = Math.max(maxP - minP, maxP * 0.08, 5000);
    minP = Math.max(0, minP - range * 0.14);
    maxP = maxP + range * 0.14;
    var span = Math.max(1, maxP - minP);

    var firstP = history[0];
    var lastP = history[history.length - 1];
    var isUp = lastP >= firstP;
    var lineColor = isUp ? '#34d399' : '#f87171';
    var fillTop = isUp ? 'rgba(16, 185, 129, 0.28)' : 'rgba(239, 68, 68, 0.28)';
    var fillBot = isUp ? 'rgba(16, 185, 129, 0.01)' : 'rgba(239, 68, 68, 0.01)';

    /* Yatay fiyat ızgaraları ve etiketleri */
    var fontSize = Math.round(10.5 * dpr);
    ctx.font = '600 ' + fontSize + 'px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (var g = 0; g <= 3; g++) {
      var frac = g / 3;
      var gy = padT + frac * cH;
      var gVal = maxP - frac * span;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = Math.max(1, dpr * 0.8);
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(padL + cW, gy);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.fillText(FA26.Economy.formatMoney(gVal), padL - 8 * dpr, gy);
    }

    /* Ortalama alış maliyeti kesikli referans çizgisi */
    if (opts.avgBuyPrice && opts.avgBuyPrice > 0) {
      var avgY = padT + cH - ((opts.avgBuyPrice - minP) / span) * cH;
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
      ctx.lineWidth = 1.4 * dpr;
      ctx.setLineDash([5 * dpr, 4 * dpr]);
      ctx.beginPath();
      ctx.moveTo(padL, avgY);
      ctx.lineTo(padL + cW, avgY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#fbbf24';
      ctx.textAlign = 'left';
      ctx.fillText('Maliyet: ' + FA26.Economy.formatMoney(opts.avgBuyPrice), padL + 6 * dpr, Math.max(padT + 8 * dpr, avgY - 8 * dpr));
    }

    /* Koordinatları hesapla */
    var pts = [];
    var n = history.length;
    for (var k = 0; k < n; k++) {
      var x = padL + (n === 1 ? cW : (k / (n - 1)) * cW);
      var y = padT + cH - ((history[k] - minP) / span) * cH;
      pts.push({ x: x, y: y });
    }

    /* Alan dolgusu */
    var grad = ctx.createLinearGradient(0, padT, 0, padT + cH);
    grad.addColorStop(0, fillTop);
    grad.addColorStop(1, fillBot);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, padT + cH);
    for (var a = 0; a < pts.length; a++) ctx.lineTo(pts[a].x, pts[a].y);
    ctx.lineTo(pts[pts.length - 1].x, padT + cH);
    ctx.closePath();
    ctx.fill();

    /* Ana fiyat eğrisi */
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2.4 * dpr;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var b = 1; b < pts.length; b++) ctx.lineTo(pts[b].x, pts[b].y);
    ctx.stroke();

    /* Son fiyat noktası */
    var lastPt = pts[pts.length - 1];
    ctx.fillStyle = lineColor;
    ctx.beginPath();
    ctx.arc(lastPt.x, lastPt.y, 4.2 * dpr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6 * dpr;
    ctx.stroke();

    /* Alt zaman ekseni */
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'left';
    ctx.fillText('Son ' + n + ' Hafta', padL, H - 10 * dpr);
    ctx.textAlign = 'right';
    ctx.fillStyle = lineColor;
    var pctChg = firstP > 0 ? (((lastP - firstP) / firstP) * 100) : 0;
    ctx.fillText((pctChg >= 0 ? '+' : '') + pctChg.toFixed(1) + '% Dönem', padL + cW, H - 10 * dpr);

    ctx.restore();
  }

  FA26.Charts = {
    renderStockChart: renderStockChart
  };
})(window);
