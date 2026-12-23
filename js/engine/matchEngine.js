/* Football Agent 2026 — xG, Taktik, Form, Yorgunluk & Ev Sahibi Tabanlı Maç Motoru */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function posGroup(pos) {
    var def = FA26.Data.POSITIONS[pos];
    return def ? def.group : 'mid';
  }

  /* Kulübün taktiğine göre en iyi İlk 11 ve Yedek Kulübesini seç */
  function pickLineup(club, state) {
    var tactic = FA26.Data.TACTICS[club.tactic] || FA26.Data.TACTICS['4-2-3-1'];
    var slots = tactic.slots;
    var healthy = [];
    for (var i = 0; i < club.rosterIds.length; i++) {
      var p = state.players[club.rosterIds[i]];
      if (p && p.injuryWeeks <= 0) healthy.push(p);
    }
    /* Sakat çoksa tüm kadrodan tamamla */
    if (healthy.length < 11) {
      for (var r = 0; r < club.rosterIds.length; r++) {
        var rp = state.players[club.rosterIds[r]];
        if (rp && healthy.indexOf(rp) === -1) healthy.push(rp);
      }
    }

    var used = {};
    var starters = [];

    for (var s = 0; s < slots.length; s++) {
      var reqPos = slots[s];
      var reqGrp = posGroup(reqPos);
      var best = null;
      var bestScore = -9999;

      for (var j = 0; j < healthy.length; j++) {
        var cand = healthy[j];
        if (used[cand.id]) continue;

        var posBonus = 0;
        if (cand.pos === reqPos) posBonus = 14;
        else if (reqPos === 'GK') posBonus = -45;
        else if (cand.pos === 'GK') posBonus = -45;
        else if (posGroup(cand.pos) === reqGrp) posBonus = 7;
        else posBonus = -4;

        var score = cand.ovr + posBonus + (cand.form - 65) * 0.14 + (cand.fitness - 80) * 0.12 + (cand.morale - 65) * 0.05;
        if (score > bestScore) {
          bestScore = score;
          best = cand;
        }
      }

      if (best) {
        used[best.id] = true;
        starters.push(best);
      }
    }

    var bench = [];
    for (var b = 0; b < healthy.length; b++) {
      if (!used[healthy[b].id]) bench.push(healthy[b]);
    }
    bench.sort(function (a, b) { return b.ovr - a.ovr; });
    bench = bench.slice(0, 7);

    return {
      starters: starters,
      bench: bench,
      tactic: tactic
    };
  }

  /* Takım Hücum, Orta Saha, Savunma Güçlerini Hesapla */
  function computeTeamRatings(club, lineup, isHome, isBigMatch, state) {
    var attSum = 0, attCnt = 0;
    var midSum = 0, midCnt = 0;
    var defSum = 0, defCnt = 0;
    var gkOvr = 68;

    for (var i = 0; i < lineup.starters.length; i++) {
      var p = lineup.starters[i];
      var grp = posGroup(p.pos);

      /* Form, mutluluk, sadakat, yorgunluk ve gizli özellik modifiyerleri */
      var happy = p.happiness != null ? p.happiness : p.morale;
      var loy = p.loyalty != null ? p.loyalty : 70;
      var eff = p.ovr;
      eff += (p.form - 65) * 0.14;
      eff += (happy - 65) * 0.085;
      eff += (loy - 65) * 0.03;
      if (p.fitness < 75) eff -= (75 - p.fitness) * 0.22;

      if (p.traits) {
        if (isBigMatch && p.traits.indexOf('big_match') !== -1) eff += 3.8;
        if (p.traits.indexOf('media_fragile') !== -1 && (happy < 52 || (!isHome && isBigMatch))) {
          var shield = 0;
          if (state.agency.clientIds.indexOf(p.id) !== -1) {
            shield = FA26.Data.UPGRADES.media.levels[(state.agency.upgrades.media || 1) - 1].moraleShield;
          }
          eff -= 3.2 * (1 - shield);
        }
      }

      if (grp === 'gk') {
        gkOvr = eff;
        defSum += eff * 1.15;
        defCnt += 1.15;
      } else if (grp === 'def') {
        defSum += eff;
        defCnt++;
      } else if (grp === 'mid') {
        midSum += eff;
        midCnt++;
      } else {
        attSum += eff;
        attCnt++;
      }
    }

    var tac = lineup.tactic;
    var facHomeBoost = 0;
    if (isHome && club.facilities && FA26.Data.CLUB_FACILITIES) {
      var stLvl = clamp(club.facilities.stadium || 1, 1, 5);
      facHomeBoost = FA26.Data.CLUB_FACILITIES.stadium.levels[stLvl - 1].homeBoost || 0;
    }
    var homeAdv = isHome ? (1.045 + clamp(club.stadiumCapacity / 90000, 0, 1) * 0.035 + facHomeBoost) : 1.0;

    return {
      att: (attCnt ? attSum / attCnt : 68) * tac.attMod * homeAdv,
      mid: (midCnt ? midSum / midCnt : 68) * tac.midMod * (isHome ? 1.02 : 1.0),
      def: (defCnt ? defSum / defCnt : 68) * tac.defMod * (isHome ? 1.025 : 1.0),
      gk: gkOvr,
      tempo: tac.tempo
    };
  }

  function pickShooter(activePlayers, rng) {
    var weights = [];
    for (var i = 0; i < activePlayers.length; i++) {
      var p = activePlayers[i];
      var w = 1;
      if (p.pos === 'ST') w = 32;
      else if (p.pos === 'LW' || p.pos === 'RW') w = 22;
      else if (p.pos === 'CAM') w = 19;
      else if (p.pos === 'CM') w = 11;
      else if (p.pos === 'CDM' || p.pos === 'LB' || p.pos === 'RB') w = 5;
      else if (p.pos === 'CB') w = 3.5;
      else w = 0.1;
      w *= (0.7 + (p.attrs.sho / 100) * 0.7);
      weights.push(w);
    }
    return rng.weightedPick(activePlayers, weights);
  }

  function pickAssister(activePlayers, shooterId, rng) {
    var cands = [];
    var weights = [];
    for (var i = 0; i < activePlayers.length; i++) {
      var p = activePlayers[i];
      if (p.id === shooterId || p.pos === 'GK') continue;
      cands.push(p);
      var w = 4;
      if (p.pos === 'CAM') w = 26;
      else if (p.pos === 'LW' || p.pos === 'RW') w = 24;
      else if (p.pos === 'CM') w = 20;
      else if (p.pos === 'LB' || p.pos === 'RB') w = 15;
      else if (p.pos === 'ST') w = 11;
      else if (p.pos === 'CDM') w = 10;
      w *= (0.65 + (p.attrs.pas / 100) * 0.75);
      weights.push(w);
    }
    if (!cands.length) return null;
    return rng.weightedPick(cands, weights);
  }

  /* 90 Dakikalık Maç Simülasyonu (xG, Momentum, Olaylar, Maç Puanları) */
  function simulateMatch(fixture, state, rng, detailed) {
    var homeClub = state.clubs[fixture.homeId];
    var awayClub = state.clubs[fixture.awayId];
    var homeLineup = pickLineup(homeClub, state);
    var awayLineup = pickLineup(awayClub, state);
    var isBigMatch = (homeClub.reputation >= 82 && awayClub.reputation >= 80) ||
                     Math.abs(homeClub.reputation - awayClub.reputation) <= 3 && homeClub.reputation >= 80;

    var homeRat = computeTeamRatings(homeClub, homeLineup, true, isBigMatch, state);
    var awayRat = computeTeamRatings(awayClub, awayLineup, false, isBigMatch, state);

    var midDiff = homeRat.mid - awayRat.mid;
    var baseHomePoss = clamp(50 + midDiff * 1.15 + rng.gaussian(0, 3.2), 34, 66);

    var homeActive = homeLineup.starters.slice();
    var awayActive = awayLineup.starters.slice();
    var homeBench = homeLineup.bench.slice();
    var awayBench = awayLineup.bench.slice();

    var playerRecords = {};
    function initRec(list, side, isStarter) {
      for (var i = 0; i < list.length; i++) {
        var pl = list[i];
        playerRecords[pl.id] = {
          id: pl.id,
          name: pl.name,
          pos: pl.pos,
          ovr: pl.ovr,
          side: side,
          isStarter: isStarter,
          subbedInMin: isStarter ? 0 : -1,
          subbedOutMin: -1,
          goals: 0,
          assists: 0,
          shots: 0,
          saves: 0,
          yellow: 0,
          red: 0,
          rating: 6.4
        };
      }
    }
    initRec(homeActive, 'home', true);
    initRec(awayActive, 'away', true);

    var homeGoals = 0, awayGoals = 0;
    var homeXG = 0, awayXG = 0;
    var homeShots = 0, awayShots = 0;
    var homeShotsOn = 0, awayShotsOn = 0;
    var homeRedPenalty = 0, awayRedPenalty = 0;
    var homeSubsUsed = 0, awaySubsUsed = 0;

    var events = [];
    var xgTimeline = [];
    var injuries = [];

    var avgTempo = (homeRat.tempo + awayRat.tempo) * 0.5;
    var homeChanceBase = clamp(0.115 + (homeRat.att - awayRat.def) * 0.0042, 0.045, 0.24) * avgTempo;
    var awayChanceBase = clamp(0.098 + (awayRat.att - homeRat.def) * 0.0042, 0.040, 0.22) * avgTempo;

    var wave = 0;
    for (var min = 1; min <= 90; min++) {
      /* Momentum dalgası */
      wave = clamp(wave * 0.72 + rng.gaussian((baseHomePoss - 50) * 0.025, 0.38), -1, 1);

      var hAttackProb = homeChanceBase * (1 - homeRedPenalty * 0.14) * (1 + wave * 0.22);
      var aAttackProb = awayChanceBase * (1 - awayRedPenalty * 0.14) * (1 - wave * 0.22);

      /* Dakika bazlı skor reaksiyonu: geride olan takım son 20 dk baskıyı artırır */
      if (min >= 70 && homeGoals < awayGoals) hAttackProb *= 1.18;
      if (min >= 70 && awayGoals < homeGoals) aAttackProb *= 1.18;

      var minuteEvent = null;

      /* Ev sahibi atağı */
      if (rng.chance(hAttackProb)) {
        minuteEvent = resolveAttack('home', min, homeClub, awayClub, homeActive, awayActive, homeRat, awayRat, playerRecords, rng);
        homeShots++;
        homeXG += minuteEvent.xg;
        if (minuteEvent.onTarget) homeShotsOn++;
        if (minuteEvent.isGoal) {
          homeGoals++;
          wave = Math.min(1, wave + 0.55);
        }
        if (detailed || minuteEvent.isGoal) events.push(minuteEvent);
      } else if (rng.chance(aAttackProb)) {
        minuteEvent = resolveAttack('away', min, awayClub, homeClub, awayActive, homeActive, awayRat, homeRat, playerRecords, rng);
        awayShots++;
        awayXG += minuteEvent.xg;
        if (minuteEvent.onTarget) awayShotsOn++;
        if (minuteEvent.isGoal) {
          awayGoals++;
          wave = Math.max(-1, wave - 0.55);
        }
        if (detailed || minuteEvent.isGoal) events.push(minuteEvent);
      }

      /* Kart kontrolü */
      if (!minuteEvent && rng.chance(0.036)) {
        var cardSide = rng.chance(0.47) ? 'home' : 'away';
        var pool = cardSide === 'home' ? homeActive : awayActive;
        var cardPl = rng.pick(pool);
        if (cardPl && cardPl.pos !== 'GK') {
          var rec = playerRecords[cardPl.id];
          var isRed = rec.yellow >= 1 && rng.chance(0.24);
          if (isRed) {
            rec.red = 1;
            rec.rating -= 1.3;
            if (cardSide === 'home') homeRedPenalty++;
            else awayRedPenalty++;
            events.push({
              min: min,
              type: 'card',
              card: 'red',
              side: cardSide,
              playerId: cardPl.id,
              x: rng.float(0.3, 0.7),
              y: rng.float(0.18, 0.82),
              text: cardPl.name + ' ikinci sarıdan KIRMIZI KART gördü! Takımı eksik kaldı.'
            });
          } else if (rec.yellow === 0) {
            rec.yellow = 1;
            rec.rating -= 0.25;
            if (detailed) {
              events.push({
                min: min,
                type: 'card',
                card: 'yellow',
                side: cardSide,
                playerId: cardPl.id,
                x: rng.float(0.25, 0.75),
                y: rng.float(0.15, 0.85),
                text: cardPl.name + ' sert müdahalesi sonrası sarı kartla cezalandırıldı.'
              });
            }
          }
        }
      }

      /* Oyuncu Değişiklikleri (62-80. dakikalar arası her takım en fazla 3 değişiklik) */
      if (min === 64 || min === 72 || min === 80) {
        if (homeSubsUsed < 3 && homeBench.length > 0 && rng.chance(0.75)) {
          var hSubEvt = makeSubstitution('home', min, homeActive, homeBench, playerRecords, rng);
          if (hSubEvt) {
            homeSubsUsed++;
            if (detailed) events.push(hSubEvt);
          }
        }
        if (awaySubsUsed < 3 && awayBench.length > 0 && rng.chance(0.75)) {
          var aSubEvt = makeSubstitution('away', min, awayActive, awayBench, playerRecords, rng);
          if (aSubEvt) {
            awaySubsUsed++;
            if (detailed) events.push(aSubEvt);
          }
        }
      }

      /* Nadir Maç İçi Sakatlık Kontrolü */
      if (rng.chance(0.0045)) {
        var injSide = rng.chance(0.5) ? 'home' : 'away';
        var injPool = injSide === 'home' ? homeActive : awayActive;
        var injPl = rng.pick(injPool);
        if (injPl) {
          var risk = 0.28;
          if (injPl.traits && injPl.traits.indexOf('injury_prone') !== -1) risk *= 2.1;
          if (injPl.fitness < 75) risk *= 1.6;
          if (state.agency.clientIds.indexOf(injPl.id) !== -1) {
            var medLvl = state.agency.upgrades.medical || 1;
            risk *= (1 - FA26.Data.UPGRADES.medical.levels[medLvl - 1].injuryReduce);
          }
          if (rng.chance(risk)) {
            var injWks = rng.weightedPick([1, 2, 3, 5, 8], [40, 30, 18, 9, 3]);
            injuries.push({ playerId: injPl.id, weeks: injWks });
            events.push({
              min: min,
              type: 'injury',
              side: injSide,
              playerId: injPl.id,
              x: rng.float(0.3, 0.7),
              y: rng.float(0.25, 0.75),
              text: injPl.name + ' sakatlanarak oyuna devam edemedi (' + injWks + ' hafta sahalardan uzak).'
            });
          }
        }
      }

      if (detailed) {
        xgTimeline.push({
          min: min,
          homeXG: Number(homeXG.toFixed(2)),
          awayXG: Number(awayXG.toFixed(2)),
          momentum: Number(wave.toFixed(2))
        });
      }
    }

    /* Final Maç Puanları ve Dakikalar */
    var homeLineupOut = [];
    var awayLineupOut = [];
    var homeWon = homeGoals > awayGoals;
    var awayWon = awayGoals > homeGoals;
    var homeClean = awayGoals === 0;
    var awayClean = homeGoals === 0;

    var recKeys = Object.keys(playerRecords);
    for (var k = 0; k < recKeys.length; k++) {
      var r = playerRecords[recKeys[k]];
      var mins = 0;
      if (r.isStarter) {
        mins = r.subbedOutMin > 0 ? r.subbedOutMin : 90;
      } else if (r.subbedInMin > 0) {
        mins = Math.max(5, 90 - r.subbedInMin);
      }
      r.minutes = mins;

      var teamWon = r.side === 'home' ? homeWon : awayWon;
      var teamLost = r.side === 'home' ? awayWon : homeWon;
      var cleanSheet = r.side === 'home' ? homeClean : awayClean;

      var rating = r.rating + rng.gaussian(0, 0.35);
      if (teamWon) rating += 0.45;
      else if (teamLost) rating -= 0.38;
      if (cleanSheet && (r.pos === 'GK' || posGroup(r.pos) === 'def')) rating += 0.55;
      rating += r.goals * 1.15 + r.assists * 0.72 + r.saves * 0.14;
      r.rating = Number(clamp(rating, 4.8, 9.9).toFixed(1));

      if (r.side === 'home') homeLineupOut.push(r);
      else awayLineupOut.push(r);
    }

    var finalHomePoss = Math.round(clamp(baseHomePoss + rng.gaussian(0, 2.0), 32, 68));
    return {
      fixtureId: fixture.id,
      leagueId: fixture.leagueId,
      week: fixture.week,
      homeId: fixture.homeId,
      awayId: fixture.awayId,
      homeGoals: homeGoals,
      awayGoals: awayGoals,
      homeXG: Number(homeXG.toFixed(2)),
      awayXG: Number(awayXG.toFixed(2)),
      homeShots: homeShots,
      awayShots: awayShots,
      homeShotsOn: homeShotsOn,
      awayShotsOn: awayShotsOn,
      homePossession: finalHomePoss,
      awayPossession: 100 - finalHomePoss,
      homeLineup: homeLineupOut,
      awayLineup: awayLineupOut,
      events: events,
      xgTimeline: xgTimeline,
      injuries: injuries
    };
  }

  function resolveAttack(side, min, attClub, defClub, attActive, defActive, attRat, defRat, records, rng) {
    var shooter = pickShooter(attActive, rng);
    var assister = rng.chance(0.74) ? pickAssister(attActive, shooter.id, rng) : null;
    var gk = defActive[0];
    for (var i = 0; i < defActive.length; i++) {
      if (defActive[i].pos === 'GK') { gk = defActive[i]; break; }
    }

    var qualityRoll = rng.next();
    var xg;
    var shotDesc;
    var xCoord;
    var yCoord = rng.float(0.24, 0.76);

    if (qualityRoll < 0.04) {
      xg = 0.76;
      shotDesc = 'penaltı noktasından';
      xCoord = side === 'home' ? 0.89 : 0.11;
      yCoord = 0.50;
      assister = null;
    } else if (qualityRoll < 0.22) {
      xg = rng.float(0.26, 0.52);
      shotDesc = 'ceza sahası içinden net bir vuruşla';
      xCoord = side === 'home' ? rng.float(0.84, 0.94) : rng.float(0.06, 0.16);
    } else if (qualityRoll < 0.62) {
      xg = rng.float(0.09, 0.24);
      shotDesc = 'ceza yayı civarından';
      xCoord = side === 'home' ? rng.float(0.75, 0.86) : rng.float(0.14, 0.25);
    } else {
      xg = rng.float(0.03, 0.09);
      shotDesc = 'uzak mesafeden sert bir şutla';
      xCoord = side === 'home' ? rng.float(0.67, 0.78) : rng.float(0.22, 0.33);
    }

    /* Bitiricilik vs Kaleci dengesi */
    var finishMod = 1 + ((shooter.attrs.sho - defRat.gk) * 0.0085);
    var goalProb = clamp(xg * finishMod, 0.02, 0.86);
    var isGoal = rng.chance(goalProb);
    var onTarget = isGoal || rng.chance(0.42);

    var sRec = records[shooter.id];
    if (sRec) sRec.shots++;

    if (isGoal) {
      if (sRec) sRec.goals++;
      if (assister && records[assister.id]) records[assister.id].assists++;
      var assistTxt = assister ? ' (Asist: ' + assister.name + ')' : '';
      return {
        min: min,
        type: 'goal',
        isGoal: true,
        onTarget: true,
        side: side,
        playerId: shooter.id,
        assistId: assister ? assister.id : null,
        xg: xg,
        x: xCoord,
        y: yCoord,
        text: 'GOL! ' + attClub.shortName + ' öne geçiyor! ' + shooter.name + ' ' + shotDesc + ' ağları havalandırdı!' + assistTxt
      };
    }

    if (onTarget) {
      if (gk && records[gk.id]) records[gk.id].saves++;
      return {
        min: min,
        type: 'save',
        isGoal: false,
        onTarget: true,
        side: side,
        playerId: shooter.id,
        xg: xg,
        x: xCoord,
        y: yCoord,
        text: shooter.name + ' ' + shotDesc + ' kaleyi yokladı, ' + (gk ? gk.name : 'kaleci') + ' nefis uzandı!'
      };
    }

    return {
      min: min,
      type: 'shot',
      isGoal: false,
      onTarget: false,
      side: side,
      playerId: shooter.id,
      xg: xg,
      x: xCoord,
      y: yCoord,
      text: shooter.name + ' ' + shotDesc + ' şansını denedi ancak top az farkla auta çıktı.'
    };
  }

  function makeSubstitution(side, min, active, bench, records, rng) {
    /* En yorgun veya düşük puanlı saha oyuncusunu çıkar (kaleci hariç) */
    var candidates = [];
    for (var i = 0; i < active.length; i++) {
      if (active[i].pos !== 'GK') candidates.push(i);
    }
    if (!candidates.length || !bench.length) return null;
    var outIdx = rng.pick(candidates);
    var outPl = active[outIdx];

    /* En uygun yedeği seç */
    var inIdx = 0;
    for (var b = 0; b < bench.length; b++) {
      if (bench[b].pos !== 'GK' && posGroup(bench[b].pos) === posGroup(outPl.pos)) {
        inIdx = b;
        break;
      }
    }
    if (bench[inIdx].pos === 'GK' && bench.length > 1) inIdx = 1;
    var inPl = bench.splice(inIdx, 1)[0];
    if (!inPl || inPl.pos === 'GK') return null;

    active[outIdx] = inPl;
    if (records[outPl.id]) records[outPl.id].subbedOutMin = min;
    records[inPl.id] = {
      id: inPl.id,
      name: inPl.name,
      pos: inPl.pos,
      ovr: inPl.ovr,
      side: side,
      isStarter: false,
      subbedInMin: min,
      subbedOutMin: -1,
      goals: 0,
      assists: 0,
      shots: 0,
      saves: 0,
      yellow: 0,
      red: 0,
      rating: 6.4
    };

    return {
      min: min,
      type: 'sub',
      side: side,
      playerId: inPl.id,
      x: 0.5,
      y: 0.96,
      text: 'Değişiklik: ' + inPl.name + ' oyuna girdi, ' + outPl.name + ' kenara geldi.'
    };
  }

  /* Maç Sonucunu Lig Tablosuna ve Oyuncu İstatistiklerine İşle */
  function applyMatchResult(fixture, result, state) {
    if (fixture.played) return;
    fixture.played = true;
    fixture.homeGoals = result.homeGoals;
    fixture.awayGoals = result.awayGoals;
    fixture.homeXG = result.homeXG;
    fixture.awayXG = result.awayXG;

    /* Kayıt boyutunu küçük tutmak için özet sakla */
    var goalEvents = [];
    for (var e = 0; e < result.events.length; e++) {
      if (result.events[e].type === 'goal') {
        goalEvents.push({
          min: result.events[e].min,
          side: result.events[e].side,
          playerId: result.events[e].playerId
        });
      }
    }
    fixture.summary = {
      homeShots: result.homeShots,
      awayShots: result.awayShots,
      homeShotsOn: result.homeShotsOn,
      awayShotsOn: result.awayShotsOn,
      homePossession: result.homePossession,
      awayPossession: result.awayPossession,
      goals: goalEvents
    };

    /* Puan Durumunu Güncelle */
    var league = null;
    for (var l = 0; l < state.leagues.length; l++) {
      if (state.leagues[l].id === fixture.leagueId) {
        league = state.leagues[l];
        break;
      }
    }

    if (league) {
      updateTableRow(league, fixture.homeId, result.homeGoals, result.awayGoals);
      updateTableRow(league, fixture.awayId, result.awayGoals, result.homeGoals);
      sortLeagueTable(league, state);
    }

    /* Oyuncu istatistikleri, form, yorgunluk ve oynama rolü */
    var playedMap = {};
    var allEntries = result.homeLineup.concat(result.awayLineup);
    for (var i = 0; i < allEntries.length; i++) {
      var rec = allEntries[i];
      var pl = state.players[rec.id];
      if (!pl) continue;
      playedMap[pl.id] = true;

      pl.stats.apps += 1;
      if (rec.isStarter) pl.stats.starts += 1;
      pl.stats.minutes += rec.minutes;
      pl.stats.goals += rec.goals;
      pl.stats.assists += rec.assists;
      pl.stats.ratingSum = Number((pl.stats.ratingSum + rec.rating).toFixed(2));
      pl.stats.ratedMatches += 1;

      /* Form & Mutluluk/Moral */
      var formDelta = Math.round((rec.rating - 6.6) * 4.5);
      pl.form = clamp(pl.form + formDelta, 30, 99);
      var newHappy = clamp((pl.happiness != null ? pl.happiness : pl.morale) + (rec.rating >= 7.2 ? 3 : rec.rating < 6.0 ? -3 : 1), 15, 99);
      pl.happiness = newHappy;
      pl.morale = newHappy;
      pl.fitness = clamp(pl.fitness - Math.round(rec.minutes * 0.14), 48, 100);
    }

    /* Her iki kulübün kadrosundaki tüm oyuncuların oynama rolünü (starter/rotation/bench) güncelle */
    var clubIds = [fixture.homeId, fixture.awayId];
    var teamPlayedGames = {};
    if (league) {
      for (var t = 0; t < league.table.length; t++) {
        teamPlayedGames[league.table[t].clubId] = league.table[t].p;
      }
    }

    for (var c = 0; c < clubIds.length; c++) {
      var club = state.clubs[clubIds[c]];
      var games = Math.max(1, teamPlayedGames[club.id] || 1);
      for (var r = 0; r < club.rosterIds.length; r++) {
        var pl2 = state.players[club.rosterIds[r]];
        if (!pl2) continue;
        if (!playedMap[pl2.id]) {
          pl2.fitness = clamp(pl2.fitness + 10, 50, 100);
        }
        var startRatio = pl2.stats.starts / games;
        var appRatio = pl2.stats.apps / games;
        if (startRatio >= 0.55) pl2.roleStatus = 'starter';
        else if (appRatio >= 0.30) pl2.roleStatus = 'rotation';
        else pl2.roleStatus = 'bench';
      }
    }

    /* Sakatlıkları işle */
    for (var inj = 0; inj < result.injuries.length; inj++) {
      var injInfo = result.injuries[inj];
      var iPl = state.players[injInfo.playerId];
      if (iPl) {
        iPl.injuryWeeks = Math.max(iPl.injuryWeeks, injInfo.weeks);
        iPl.morale = clamp(iPl.morale - 6, 20, 99);
      }
    }
  }

  function updateTableRow(league, clubId, gf, ga) {
    var row = null;
    for (var i = 0; i < league.table.length; i++) {
      if (league.table[i].clubId === clubId) { row = league.table[i]; break; }
    }
    if (!row) return;
    row.p += 1;
    row.gf += gf;
    row.ga += ga;
    if (gf > ga) {
      row.w += 1;
      row.pts += 3;
      row.form.push('W');
    } else if (gf === ga) {
      row.d += 1;
      row.pts += 1;
      row.form.push('D');
    } else {
      row.l += 1;
      row.form.push('L');
    }
    if (row.form.length > 5) row.form.shift();
  }

  function sortLeagueTable(league, state) {
    league.table.sort(function (a, b) {
      if (b.pts !== a.pts) return b.pts - a.pts;
      var gdA = a.gf - a.ga;
      var gdB = b.gf - b.ga;
      if (gdB !== gdA) return gdB - gdA;
      if (b.gf !== a.gf) return b.gf - a.gf;
      var cA = state.clubs[a.clubId];
      var cB = state.clubs[b.clubId];
      return (cB ? cB.reputation : 0) - (cA ? cA.reputation : 0);
    });
  }

  FA26.MatchEngine = {
    pickLineup: pickLineup,
    simulateMatch: simulateMatch,
    applyMatchResult: applyMatchResult,
    sortLeagueTable: sortLeagueTable
  };
})(window);
