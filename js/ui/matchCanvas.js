/* Football Agent 2026 — HTML5 Canvas 2D Kuşbakışı Saha, Maç Radarı & Canlı xG Momentum Grafiği */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function hexToRgb(hex) {
    var c = String(hex || '#1e293b').replace('#', '');
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    return [
      parseInt(c.substr(0, 2), 16) || 0,
      parseInt(c.substr(2, 2), 16) || 0,
      parseInt(c.substr(4, 2), 16) || 0
    ];
  }

  function colorDistance(hexA, hexB) {
    var a = hexToRgb(hexA);
    var b = hexToRgb(hexB);
    return Math.sqrt(
      Math.pow(a[0] - b[0], 2) +
      Math.pow(a[1] - b[1], 2) +
      Math.pow(a[2] - b[2], 2)
    );
  }

  function hexToRgba(hex, alpha) {
    var rgb = hexToRgb(hex);
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + alpha + ')';
  }

  /* Yüksek Kontrastlı Saha & xG Takım Rengi Çözümleyici */
  function resolveMatchColors(homeClub, awayClub) {
    var grassHex = '#115236';
    var hCands = (homeClub.colors || ['#34d399', '#ffffff', '#fbbf24']).concat(['#34d399', '#f59e0b']);
    var aCands = (awayClub.colors || ['#38bdf8', '#ffffff', '#f43f5e']).concat(['#38bdf8', '#f8fafc', '#c084fc']);

    var homeFill = hCands[0];
    /* Ev sahibi çimle veya çok koyu renkle karışıyorsa alternatif parlak rengini seç */
    if (colorDistance(homeFill, grassHex) < 95 || colorDistance(homeFill, '#080e1c') < 70) {
      for (var i = 1; i < hCands.length; i++) {
        if (colorDistance(hCands[i], grassHex) >= 115 && colorDistance(hCands[i], '#080e1c') >= 85) {
          homeFill = hCands[i];
          break;
        }
      }
    }

    var awayFill = aCands[0];
    /* Deplasman, ev sahibiyle VEYA çimle/koyu zeminle çakışıyorsa en yüksek kontrastlı rengi seç */
    var needsSwap = colorDistance(awayFill, homeFill) < 145 ||
                    colorDistance(awayFill, grassHex) < 95 ||
                    colorDistance(awayFill, '#080e1c') < 70;
    if (needsSwap) {
      var bestAway = '#38bdf8';
      var bestScore = -1;
      for (var j = 0; j < aCands.length; j++) {
        var cand = aCands[j];
        var dHome = colorDistance(cand, homeFill);
        var dGrass = colorDistance(cand, grassHex);
        var dDark = colorDistance(cand, '#080e1c');
        var score = Math.min(dHome, 240) + Math.min(dGrass, 160) * 0.5 + Math.min(dDark, 160) * 0.5;
        if (dHome >= 145 && score > bestScore) {
          bestScore = score;
          bestAway = cand;
        }
      }
      awayFill = bestAway;
    }

    var homeStroke = (homeClub.colors && homeClub.colors[1] && colorDistance(homeClub.colors[1], homeFill) > 90)
      ? homeClub.colors[1]
      : (FA26.Graphics.contrastColor(homeFill));
    var awayStroke = (awayClub.colors && awayClub.colors[1] && colorDistance(awayClub.colors[1], awayFill) > 90)
      ? awayClub.colors[1]
      : (FA26.Graphics.contrastColor(awayFill));

    return {
      homeFill: homeFill,
      homeStroke: homeStroke,
      awayFill: awayFill,
      awayStroke: awayStroke
    };
  }

  function createMatchRenderer() {
    var pitchCanvas = null;
    var xgCanvas = null;
    var pCtx = null;
    var xCtx = null;

    var rafId = null;
    var lastTs = 0;
    var playing = false;
    var speed = 2; /* 1x = 0.9 dakika/saniye, 2x = 1.8 dk/sn, 4x = 3.6 dk/sn, 8x = 7.2 dk/sn */

    var data = null; /* { fixture, result, state, homeClub, awayClub, homeCoords, awayCoords, clientIds } */
    var currentMin = 0;
    var processedEventIdx = 0;
    var liveHomeGoals = 0;
    var liveAwayGoals = 0;
    var liveHomeShots = 0;
    var liveAwayShots = 0;
    var liveHomeShotsOn = 0;
    var liveAwayShotsOn = 0;
    var liveHomeXG = 0;
    var liveAwayXG = 0;

    /* Top ve Oyuncu Aktörleri */
    var ball = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, z: 0, trail: [] };
    var homePlayers = [];
    var awayPlayers = [];
    var goalFlash = { timer: 0, text: '', color: '#10b981', scorer: '' };
    var onUpdateCb = null;
    var onEventCb = null;
    var onFinishCb = null;
    var finishedNotified = false;

    function attach(pCanvasEl, xgCanvasEl) {
      pitchCanvas = pCanvasEl;
      xgCanvas = xgCanvasEl;
      pCtx = pitchCanvas ? pitchCanvas.getContext('2d') : null;
      xCtx = xgCanvas ? xgCanvas.getContext('2d') : null;
      resize();
    }

    function resize() {
      var dpr = Math.min(global.devicePixelRatio || 1, 2);
      if (pitchCanvas && pitchCanvas.parentElement) {
        var rect = pitchCanvas.parentElement.getBoundingClientRect();
        if (rect.width > 10 && rect.height > 10) {
          pitchCanvas.width = Math.round(rect.width * dpr);
          pitchCanvas.height = Math.round(rect.height * dpr);
        }
      }
      if (xgCanvas && xgCanvas.parentElement) {
        var xRect = xgCanvas.parentElement.getBoundingClientRect();
        if (xRect.width > 10 && xRect.height > 10) {
          xgCanvas.width = Math.round(xRect.width * dpr);
          xgCanvas.height = Math.round(xRect.height * dpr);
        }
      }
      renderFrame();
    }

    function loadMatch(fixture, result, state, callbacks) {
      stopLoop();
      callbacks = callbacks || {};
      onUpdateCb = callbacks.onUpdate || null;
      onEventCb = callbacks.onEvent || null;
      onFinishCb = callbacks.onFinish || null;

      var homeClub = state.clubs[fixture.homeId];
      var awayClub = state.clubs[fixture.awayId];
      var homeTac = FA26.Data.TACTICS[homeClub.tactic] || FA26.Data.TACTICS['4-2-3-1'];
      var awayTac = FA26.Data.TACTICS[awayClub.tactic] || FA26.Data.TACTICS['4-2-3-1'];

      var palette = resolveMatchColors(homeClub, awayClub);

      data = {
        fixture: fixture,
        result: result,
        state: state,
        homeClub: homeClub,
        awayClub: awayClub,
        homeColor: palette.homeFill,
        homeStroke: palette.homeStroke,
        awayColor: palette.awayFill,
        awayStroke: palette.awayStroke,
        clientSet: {}
      };

      for (var c = 0; c < state.agency.clientIds.length; c++) {
        data.clientSet[state.agency.clientIds[c]] = true;
      }

      currentMin = 0;
      processedEventIdx = 0;
      liveHomeGoals = 0;
      liveAwayGoals = 0;
      liveHomeShots = 0;
      liveAwayShots = 0;
      liveHomeShotsOn = 0;
      liveAwayShotsOn = 0;
      liveHomeXG = 0;
      liveAwayXG = 0;
      finishedNotified = false;
      goalFlash.timer = 0;
      ball = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, z: 0, trail: [] };

      /* 22 Aktörü Taktik Dizilişlerine Yerleştir */
      homePlayers = [];
      awayPlayers = [];
      var hStarters = result.homeLineup.filter(function (p) { return p.isStarter; }).slice(0, 11);
      var aStarters = result.awayLineup.filter(function (p) { return p.isStarter; }).slice(0, 11);

      for (var i = 0; i < 11; i++) {
        var hc = homeTac.coords[i] || [0.4, 0.5];
        var hp = hStarters[i] || { id: 'h_' + i, name: 'Ev ' + (i + 1) };
        homePlayers.push({
          id: hp.id,
          num: i + 1,
          bx: hc[0],
          by: hc[1],
          x: hc[0],
          y: hc[1],
          isGK: i === 0,
          isClient: !!data.clientSet[hp.id]
        });

        var ac = awayTac.coords[i] || [0.4, 0.5];
        var ap = aStarters[i] || { id: 'a_' + i, name: 'Dep ' + (i + 1) };
        awayPlayers.push({
          id: ap.id,
          num: i + 1,
          bx: 1 - ac[0],
          by: 1 - ac[1],
          x: 1 - ac[0],
          y: 1 - ac[1],
          isGK: i === 0,
          isClient: !!data.clientSet[ap.id]
        });
      }

      resize();
      renderFrame();
      notifyTick();
    }

    function play() {
      if (!data) return;
      if (currentMin >= 90) return;
      playing = true;
      lastTs = performance.now();
      notifyTick();
      if (!rafId) {
        rafId = requestAnimationFrame(loop);
      }
    }

    function pause() {
      playing = false;
      stopLoop();
      notifyTick();
    }

    function setSpeed(mult) {
      speed = mult || 2;
    }

    function finishInstant() {
      if (!data) return;
      playing = false;
      stopLoop();
      while (processedEventIdx < data.result.events.length) {
        triggerEvent(data.result.events[processedEventIdx], true);
        processedEventIdx++;
      }
      currentMin = 90;
      liveHomeGoals = data.result.homeGoals;
      liveAwayGoals = data.result.awayGoals;
      liveHomeShots = data.result.homeShots;
      liveAwayShots = data.result.awayShots;
      liveHomeShotsOn = data.result.homeShotsOn;
      liveAwayShotsOn = data.result.awayShotsOn;
      liveHomeXG = data.result.homeXG;
      liveAwayXG = data.result.awayXG;
      goalFlash.timer = 0;
      renderFrame();
      notifyTick();
      if (!finishedNotified) {
        finishedNotified = true;
        if (onFinishCb) onFinishCb(data.result);
      }
    }

    function stopLoop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function destroy() {
      playing = false;
      stopLoop();
      pitchCanvas = null;
      xgCanvas = null;
      pCtx = null;
      xCtx = null;
      data = null;
      homePlayers = [];
      awayPlayers = [];
      onUpdateCb = null;
      onEventCb = null;
      onFinishCb = null;
    }

    function loop(ts) {
      rafId = null;
      var dt = Math.min(0.06, Math.max(0.004, (ts - lastTs) / 1000));
      lastTs = ts;

      if (playing && data) {
        var minsPerSec = 1.15 * speed;
        currentMin = Math.min(90, currentMin + dt * minsPerSec);

        /* Dakikası gelen olayları işle */
        while (processedEventIdx < data.result.events.length &&
               data.result.events[processedEventIdx].min <= currentMin) {
          triggerEvent(data.result.events[processedEventIdx], false);
          processedEventIdx++;
        }

        /* Canlı xG'yi zaman çizelgesinden güncelle */
        var tlIdx = Math.min(data.result.xgTimeline.length - 1, Math.max(0, Math.floor(currentMin) - 1));
        var tl = data.result.xgTimeline[tlIdx];
        if (tl) {
          liveHomeXG = tl.homeXG;
          liveAwayXG = tl.awayXG;
        }

        updatePhysics(dt, tl ? tl.momentum : 0);
        renderFrame();
        notifyTick();

        if (currentMin >= 90) {
          playing = false;
          if (!finishedNotified) {
            finishedNotified = true;
            if (onFinishCb) onFinishCb(data.result);
          }
          return;
        }
      }

      if (playing) {
        rafId = requestAnimationFrame(loop);
      }
    }

    function triggerEvent(evt, silent) {
      if (evt.type === 'goal') {
        if (evt.side === 'home') { liveHomeGoals++; liveHomeShots++; liveHomeShotsOn++; }
        else { liveAwayGoals++; liveAwayShots++; liveAwayShotsOn++; }
        if (!silent) {
          var goalX = evt.side === 'home' ? 0.985 : 0.015;
          ball.x = evt.x != null ? evt.x : (evt.side === 'home' ? 0.86 : 0.14);
          ball.y = evt.y != null ? evt.y : 0.5;
          ball.tx = goalX;
          ball.ty = 0.5 + (Math.random() - 0.5) * 0.08;
          ball.z = 1.0;
          var scorerPl = data.state.players[evt.playerId];
          goalFlash = {
            timer: 2.3,
            text: 'GOL! ' + (evt.side === 'home' ? data.homeClub.shortName : data.awayClub.shortName),
            scorer: (scorerPl ? scorerPl.name : '') + ' (' + evt.min + '\')',
            color: evt.side === 'home' ? data.homeColor : data.awayColor
          };
        }
      } else if (evt.type === 'save') {
        if (evt.side === 'home') { liveHomeShots++; liveHomeShotsOn++; }
        else { liveAwayShots++; liveAwayShotsOn++; }
        if (!silent) {
          ball.tx = evt.side === 'home' ? 0.94 : 0.06;
          ball.ty = clamp(evt.y || 0.5, 0.35, 0.65);
          ball.z = 0.7;
        }
      } else if (evt.type === 'shot') {
        if (evt.side === 'home') liveHomeShots++;
        else liveAwayShots++;
        if (!silent) {
          ball.tx = evt.side === 'home' ? 0.96 : 0.04;
          ball.ty = evt.y < 0.5 ? 0.30 : 0.70;
          ball.z = 0.8;
        }
      }

      if (onEventCb) onEventCb(evt);
    }

    function updatePhysics(dt, momentum) {
      var tSec = currentMin * 2.1;

      if (goalFlash.timer > 0) {
        goalFlash.timer = Math.max(0, goalFlash.timer - dt);
      }

      /* Top hedefini momentum ve saha akışına göre belirle */
      if (goalFlash.timer <= 0 && Math.hypot(ball.tx - ball.x, ball.ty - ball.y) < 0.045) {
        var biasX = clamp(0.5 + momentum * 0.32 + Math.sin(tSec * 1.3) * 0.14, 0.11, 0.89);
        var biasY = clamp(0.5 + Math.cos(tSec * 0.95) * 0.34 + (Math.sin(tSec * 2.4) * 0.12), 0.10, 0.90);
        ball.tx = biasX;
        ball.ty = biasY;
        ball.z = 0.35;
      }

      var bSpeed = clamp(dt * (3.2 + speed * 0.55), 0.04, 0.45);
      ball.x = lerp(ball.x, ball.tx, bSpeed);
      ball.y = lerp(ball.y, ball.ty, bSpeed);
      ball.z = Math.max(0, ball.z - dt * 1.4);

      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 14) ball.trail.shift();

      /* 22 Oyuncuyu Taktiksel Bloklar Halinde Kaydır */
      var shiftX = (ball.x - 0.5) * 0.34;
      var shiftY = (ball.y - 0.5) * 0.16;

      for (var i = 0; i < homePlayers.length; i++) {
        var hp = homePlayers[i];
        var hTargetX = hp.isGK
          ? clamp(hp.bx + (ball.x - 0.5) * 0.04, 0.04, 0.11)
          : clamp(hp.bx + shiftX + Math.sin(tSec + i * 1.7) * 0.028, 0.10, 0.93);
        var hTargetY = hp.isGK
          ? clamp(0.5 + (ball.y - 0.5) * 0.18, 0.38, 0.62)
          : clamp(hp.by + shiftY + Math.cos(tSec * 0.8 + i * 2.1) * 0.032, 0.07, 0.93);

        /* Topa en yakın oyuncu biraz pres yapsın */
        if (!hp.isGK && Math.hypot(ball.x - hp.x, ball.y - hp.y) < 0.16) {
          hTargetX = lerp(hTargetX, ball.x, 0.48);
          hTargetY = lerp(hTargetY, ball.y, 0.48);
        }
        hp.x = lerp(hp.x, hTargetX, clamp(dt * 4.5, 0.05, 0.32));
        hp.y = lerp(hp.y, hTargetY, clamp(dt * 4.5, 0.05, 0.32));
      }

      for (var j = 0; j < awayPlayers.length; j++) {
        var ap = awayPlayers[j];
        var aTargetX = ap.isGK
          ? clamp(ap.bx + (ball.x - 0.5) * 0.04, 0.89, 0.96)
          : clamp(ap.bx + shiftX + Math.cos(tSec + j * 1.9) * 0.028, 0.07, 0.90);
        var aTargetY = ap.isGK
          ? clamp(0.5 + (ball.y - 0.5) * 0.18, 0.38, 0.62)
          : clamp(ap.by + shiftY + Math.sin(tSec * 0.85 + j * 2.3) * 0.032, 0.07, 0.93);

        if (!ap.isGK && Math.hypot(ball.x - ap.x, ball.y - ap.y) < 0.16) {
          aTargetX = lerp(aTargetX, ball.x, 0.48);
          aTargetY = lerp(aTargetY, ball.y, 0.48);
        }
        ap.x = lerp(ap.x, aTargetX, clamp(dt * 4.5, 0.05, 0.32));
        ap.y = lerp(ap.y, aTargetY, clamp(dt * 4.5, 0.05, 0.32));
      }

      /* Üst üste binen oyuncu noktalarını hafifçe ayır (Separation Physics) */
      separateActors(homePlayers, awayPlayers);
    }

    function separateActors(hList, aList) {
      var all = hList.concat(aList);
      var minDist = 0.044;
      for (var pass = 0; pass < 2; pass++) {
        for (var i = 0; i < all.length; i++) {
          for (var j = i + 1; j < all.length; j++) {
            var p1 = all[i];
            var p2 = all[j];
            var dx = p2.x - p1.x;
            var dy = p2.y - p1.y;
            var dist = Math.hypot(dx, dy);
            if (dist < minDist) {
              var nx = dist > 0.0001 ? dx / dist : (i % 2 === 0 ? 1 : -1);
              var ny = dist > 0.0001 ? dy / dist : 0.4;
              var push = (minDist - dist) * 0.48;
              if (!p1.isGK) {
                p1.x = clamp(p1.x - nx * push, 0.05, 0.95);
                p1.y = clamp(p1.y - ny * push, 0.06, 0.94);
              }
              if (!p2.isGK) {
                p2.x = clamp(p2.x + nx * push, 0.05, 0.95);
                p2.y = clamp(p2.y + ny * push, 0.06, 0.94);
              }
            }
          }
        }
      }
    }

    function notifyTick() {
      if (!onUpdateCb || !data) return;
      onUpdateCb({
        min: Math.floor(currentMin),
        homeGoals: liveHomeGoals,
        awayGoals: liveAwayGoals,
        homeXG: Number(liveHomeXG.toFixed(2)),
        awayXG: Number(liveAwayXG.toFixed(2)),
        homeShots: liveHomeShots,
        awayShots: liveAwayShots,
        homeShotsOn: liveHomeShotsOn,
        awayShotsOn: liveAwayShotsOn,
        homePossession: data.result.homePossession,
        awayPossession: data.result.awayPossession,
        playing: playing
      });
    }

    /* ANA RENDER FONKSİYONU (SAHA + xG GRAFİĞİ) */
    function renderFrame() {
      drawPitch();
      drawXGChart();
    }

    function drawPitch() {
      if (!pCtx || !pitchCanvas) return;
      var W = pitchCanvas.width;
      var H = pitchCanvas.height;
      if (W < 20 || H < 20) return;

      var ctx = pCtx;
      ctx.save();

      /* Dış tribün koyu çevre */
      ctx.fillStyle = '#071411';
      ctx.fillRect(0, 0, W, H);

      var padX = W * 0.045;
      var padY = H * 0.065;
      var fW = W - padX * 2;
      var fH = H - padY * 2;

      /* Çim Biçim Şeritleri (12 şerit) */
      var stripes = 12;
      var sw = fW / stripes;
      for (var s = 0; s < stripes; s++) {
        ctx.fillStyle = s % 2 === 0 ? '#0f4c31' : '#13593a';
        ctx.fillRect(padX + s * sw, padY, sw + 0.8, fH);
      }

      /* Stadyum Projektör Işıkları (4 köşeden radyal parıltı) */
      var corners = [
        [padX, padY],
        [padX + fW, padY],
        [padX, padY + fH],
        [padX + fW, padY + fH]
      ];
      for (var c = 0; c < corners.length; c++) {
        var grad = ctx.createRadialGradient(corners[c][0], corners[c][1], 0, corners[c][0], corners[c][1], fW * 0.45);
        grad.addColorStop(0, 'rgba(210, 255, 240, 0.13)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(padX, padY, fW, fH);
      }

      /* Saha Çizgileri */
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.72)';
      ctx.lineWidth = Math.max(1.5, W * 0.0022);

      /* Dış sınır */
      ctx.strokeRect(padX, padY, fW, fH);

      /* Orta çizgi ve orta yuvarlak */
      ctx.beginPath();
      ctx.moveTo(padX + fW * 0.5, padY);
      ctx.lineTo(padX + fW * 0.5, padY + fH);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(padX + fW * 0.5, padY + fH * 0.5, fH * 0.145, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
      ctx.beginPath();
      ctx.arc(padX + fW * 0.5, padY + fH * 0.5, Math.max(2.5, W * 0.004), 0, Math.PI * 2);
      ctx.fill();

      /* Sol & Sağ Ceza Sahaları */
      var boxW = fW * 0.155;
      var boxH = fH * 0.54;
      var sixW = fW * 0.055;
      var sixH = fH * 0.25;
      var goalW = padX * 0.42;
      var goalH = fH * 0.14;

      /* Sol ceza sahası */
      ctx.strokeRect(padX, padY + (fH - boxH) * 0.5, boxW, boxH);
      ctx.strokeRect(padX, padY + (fH - sixH) * 0.5, sixW, sixH);
      ctx.beginPath();
      ctx.arc(padX + fW * 0.105, padY + fH * 0.5, fH * 0.12, -0.66, 0.66);
      ctx.stroke();

      /* Sağ ceza sahası */
      ctx.strokeRect(padX + fW - boxW, padY + (fH - boxH) * 0.5, boxW, boxH);
      ctx.strokeRect(padX + fW - sixW, padY + (fH - sixH) * 0.5, sixW, sixH);
      ctx.beginPath();
      ctx.arc(padX + fW - fW * 0.105, padY + fH * 0.5, fH * 0.12, Math.PI - 0.66, Math.PI + 0.66);
      ctx.stroke();

      /* Kaleler ve Fileler */
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(padX - goalW, padY + (fH - goalH) * 0.5, goalW, goalH);
      ctx.strokeRect(padX - goalW, padY + (fH - goalH) * 0.5, goalW, goalH);
      ctx.fillRect(padX + fW, padY + (fH - goalH) * 0.5, goalW, goalH);
      ctx.strokeRect(padX + fW, padY + (fH - goalH) * 0.5, goalW, goalH);

      if (!data) {
        ctx.restore();
        return;
      }

      /* Top İzi (Motion Trail) */
      if (ball.trail.length > 2) {
        for (var tr = 1; tr < ball.trail.length; tr++) {
          var p0 = ball.trail[tr - 1];
          var p1 = ball.trail[tr];
          var alpha = (tr / ball.trail.length) * 0.42;
          ctx.strokeStyle = 'rgba(255, 255, 255, ' + alpha.toFixed(2) + ')';
          ctx.lineWidth = Math.max(1.5, (tr / ball.trail.length) * W * 0.005);
          ctx.beginPath();
          ctx.moveTo(padX + p0.x * fW, padY + p0.y * fH);
          ctx.lineTo(padX + p1.x * fW, padY + p1.y * fH);
          ctx.stroke();
        }
      }

      /* Oyuncuları Çiz */
      var pRadius = clamp(W * 0.0155, 7.5, 14);
      drawTeamDots(ctx, homePlayers, data.homeColor, data.homeStroke, padX, padY, fW, fH, pRadius);
      drawTeamDots(ctx, awayPlayers, data.awayColor, data.awayStroke, padX, padY, fW, fH, pRadius);

      /* Top ve Gölgesi */
      var bx = padX + ball.x * fW;
      var by = padY + ball.y * fH;
      var bRad = clamp(W * 0.0082, 4, 8) * (1 + ball.z * 0.35);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(bx + 2, by + 3 + ball.z * 6, bRad, bRad * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bx, by - ball.z * 5, bRad, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      /* GOL! Yayın Banner Efekti */
      if (goalFlash.timer > 0) {
        var intensity = Math.min(1, goalFlash.timer * 0.8);
        ctx.fillStyle = 'rgba(2, 6, 23, ' + (intensity * 0.62).toFixed(2) + ')';
        ctx.fillRect(padX, padY + fH * 0.35, fW, fH * 0.30);

        ctx.fillStyle = goalFlash.color;
        ctx.fillRect(padX, padY + fH * 0.35, fW, 4);
        ctx.fillRect(padX, padY + fH * 0.65 - 4, fW, 4);

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 ' + Math.round(W * 0.048) + 'px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(goalFlash.text, W * 0.5, padY + fH * 0.47);

        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 ' + Math.round(W * 0.022) + 'px system-ui, sans-serif';
        ctx.fillText(goalFlash.scorer, W * 0.5, padY + fH * 0.57);
      }

      /* Hafif Kenar Vinyeti */
      var vig = ctx.createRadialGradient(W * 0.5, H * 0.5, fW * 0.35, W * 0.5, H * 0.5, W * 0.7);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(2,6,23,0.34)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      ctx.restore();
    }

    function drawTeamDots(ctx, list, fillCol, strokeCol, padX, padY, fW, fH, r) {
      var textCol = FA26.Graphics.contrastColor(fillCol);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 ' + Math.round(r * 0.95) + 'px system-ui, sans-serif';

      for (var i = 0; i < list.length; i++) {
        var pl = list[i];
        var px = padX + pl.x * fW;
        var py = padY + pl.y * fH;

        /* Ajans oyuncusuna altın parlak halka! */
        if (pl.isClient) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(px, py, r + 4.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        /* Gölge */
        ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
        ctx.beginPath();
        ctx.ellipse(px + 1.5, py + r * 0.65, r * 0.9, r * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();

        /* Oyuncu dairesi */
        ctx.fillStyle = pl.isGK ? '#f59e0b' : fillCol;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = pl.isGK ? '#0f172a' : strokeCol;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = pl.isGK ? '#0f172a' : textCol;
        ctx.fillText(String(pl.num), px, py + 0.5);
      }
    }

    /* CANLI xG MOMENTUM & BASKI GRAFİĞİ (Canvas 2D) */
    function drawXGChart() {
      if (!xCtx || !xgCanvas) return;
      var W = xgCanvas.width;
      var H = xgCanvas.height;
      if (W < 20 || H < 20) return;

      var ctx = xCtx;
      ctx.save();
      ctx.fillStyle = '#080e1c';
      ctx.fillRect(0, 0, W, H);

      var padL = 36;
      var padR = 16;
      var padT = 18;
      var padB = 24;
      var cW = W - padL - padR;
      var cH = H - padT - padB;
      var midY = padT + cH * 0.5;

      /* Yatay merkez ve zaman ızgaraları */
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, midY);
      ctx.lineTo(padL + cW, midY);
      ctx.stroke();

      var marks = [0, 15, 30, 45, 60, 75, 90];
      ctx.fillStyle = '#64748b';
      ctx.font = '600 ' + Math.max(10, Math.round(H * 0.075)) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center';
      for (var m = 0; m < marks.length; m++) {
        var mx = padL + (marks[m] / 90) * cW;
        ctx.strokeStyle = marks[m] === 45 ? 'rgba(148, 163, 184, 0.28)' : 'rgba(148, 163, 184, 0.08)';
        ctx.beginPath();
        ctx.moveTo(mx, padT);
        ctx.lineTo(mx, padT + cH);
        ctx.stroke();
        ctx.fillText(marks[m] + "'", mx, H - 7);
      }

      if (!data || !data.result.xgTimeline.length) {
        ctx.restore();
        return;
      }

      var tl = data.result.xgTimeline;
      var maxMin = Math.max(1, Math.min(90, Math.floor(currentMin)));
      var maxXG = Math.max(2.2, data.result.homeXG + 0.4, data.result.awayXG + 0.4);

      /* 1. Çift Yönlü Maç Baskısı / Momentum Barları (2D Saha Takım Renkleriyle Birebir Eşit!) */
      var hCol = data.homeColor;
      var aCol = data.awayColor;
      var barW = Math.max(1.5, cW / 90 - 1);
      for (var i = 0; i < maxMin; i++) {
        var pt = tl[i];
        if (!pt) continue;
        var bx = padL + (i / 90) * cW;
        var bh = Math.abs(pt.momentum) * (cH * 0.42);
        if (pt.momentum >= 0) {
          ctx.fillStyle = hexToRgba(hCol, 0.34);
          ctx.fillRect(bx, midY - bh, barW, bh);
        } else {
          ctx.fillStyle = hexToRgba(aCol, 0.34);
          ctx.fillRect(bx, midY, barW, bh);
        }
      }

      /* 2. Kümülatif xG Eğrileri (2D Saha ile Eşit Yüksek Kontrastlı Renkler) */
      drawXGLine(ctx, tl, maxMin, maxXG, 'homeXG', hCol, padL, padT, cW, cH);
      drawXGLine(ctx, tl, maxMin, maxXG, 'awayXG', aCol, padL, padT, cW, cH);

      /* 3. Gol İşaretçileri */
      for (var e = 0; e < data.result.events.length; e++) {
        var ev = data.result.events[e];
        if (ev.type === 'goal' && ev.min <= currentMin) {
          var gx = padL + (ev.min / 90) * cW;
          var gPt = tl[Math.min(tl.length - 1, Math.max(0, ev.min - 1))];
          var gVal = ev.side === 'home' ? gPt.homeXG : gPt.awayXG;
          var gy = padT + cH - (gVal / maxXG) * cH;
          ctx.fillStyle = ev.side === 'home' ? hCol : aCol;
          ctx.beginPath();
          ctx.arc(gx, gy, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }

      /* Sol Eksen Etiketleri */
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'right';
      ctx.fillText(maxXG.toFixed(1), padL - 6, padT + 8);
      ctx.fillText((maxXG * 0.5).toFixed(1), padL - 6, midY + 4);
      ctx.fillText('0.0', padL - 6, padT + cH);

      /* Üst Lejant */
      ctx.textAlign = 'left';
      ctx.fillStyle = hCol;
      ctx.fillText('● ' + data.homeClub.shortName + ' xG: ' + liveHomeXG.toFixed(2), padL + 4, 12);
      ctx.fillStyle = aCol;
      ctx.fillText('● ' + data.awayClub.shortName + ' xG: ' + liveAwayXG.toFixed(2), padL + 138, 12);

      ctx.restore();
    }

    function drawXGLine(ctx, tl, maxMin, maxXG, key, color, padL, padT, cW, cH) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(padL, padT + cH);
      for (var i = 0; i < maxMin; i++) {
        var pt = tl[i];
        var px = padL + ((i + 1) / 90) * cW;
        var py = padT + cH - (pt[key] / maxXG) * cH;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    return {
      attach: attach,
      resize: resize,
      loadMatch: loadMatch,
      play: play,
      pause: pause,
      setSpeed: setSpeed,
      finishInstant: finishInstant,
      destroy: destroy,
      isPlaying: function () { return playing; },
      getCurrentMin: function () { return Math.floor(currentMin); },
      getTeamColors: function () {
        return data
          ? { home: data.homeColor, away: data.awayColor }
          : { home: '#34d399', away: '#38bdf8' };
      }
    };
  }

  FA26.MatchCanvas = {
    create: createMatchRenderer
  };
})(window);
