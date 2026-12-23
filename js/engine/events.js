/* Football Agent 2026 — Kriz Kartları, Karar Ağacı & İkili Kulüp Güven (Trust) Motoru */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});
  var _crisisSeq = 1;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* İKİLİ KULÜP GÜVEN PUANI (0..100) */
  function getClubTrust(state, clubId) {
    if (!state || !clubId) return 50;
    var club = state.clubs && state.clubs[clubId];
    if (club && club.ownedByUser) return 100;
    if (!state.clubTrust) state.clubTrust = {};
    if (typeof state.clubTrust[clubId] !== 'number') {
      state.clubTrust[clubId] = 50;
    }
    return clamp(Math.round(state.clubTrust[clubId]), 0, 100);
  }

  function adjustClubTrust(state, clubId, delta) {
    if (!state || !clubId || !delta) return 50;
    var club = state.clubs && state.clubs[clubId];
    if (club && club.ownedByUser) {
      state.clubTrust[clubId] = 100;
      return 100;
    }
    if (!state.clubTrust) state.clubTrust = {};
    var cur = getClubTrust(state, clubId);
    var next = clamp(Math.round(cur + delta), 0, 100);
    state.clubTrust[clubId] = next;
    return next;
  }

  function getTrustProfile(trust) {
    if (trust >= 80) {
      return { label: 'Stratejik Ortak', tone: 'emerald', patienceMod: 16, commMod: 3, desc: 'Pazarlık masasında çok yüksek sabır (+16) ve +%3 komisyon toleransı' };
    }
    if (trust >= 62) {
      return { label: 'Güçlü İlişki', tone: 'ice', patienceMod: 8, commMod: 1.5, desc: 'Olumlu kulüp ilişkisi (+8 sabır, +%1.5 komisyon toleransı)' };
    }
    if (trust >= 40) {
      return { label: 'Nötr İlişki', tone: 'muted', patienceMod: 0, commMod: 0, desc: 'Standart profesyonel pazarlık şartları' };
    }
    if (trust >= 22) {
      return { label: 'Mesafeli', tone: 'gold', patienceMod: -10, commMod: -1, desc: 'Düşük güven: Pazarlık sabrı -10, komisyon toleransı -%1' };
    }
    return { label: 'Gergin İlişki', tone: 'crimson', patienceMod: -18, commMod: -2, desc: 'Kriz geçmişi nedeniyle çok zorlu pazarlık (-18 sabır, -%2 komisyon)' };
  }

  function fillTemplate(text, playerName, clubName, managerName, agencyName) {
    return String(text || '')
      .replace(/\{player\}/g, playerName)
      .replace(/\{club\}/g, clubName)
      .replace(/\{manager\}/g, managerName || 'Menajer')
      .replace(/\{agency\}/g, agencyName || 'Ajans');
  }

  /* HAFTALIK KRİZ KARTI ÜRETİCİ (Tıklama yorgunluğu olmadan haftada max 1-2 yüksek etkili kart) */
  function generateWeeklyCrises(state, rng, forceOne) {
    if (!state.activeCrises) state.activeCrises = [];
    if (!state.crisisHistory) state.crisisHistory = [];

    /* Süresi geçen çözülmemiş eski krizleri (3 haftadan eski veya önceki sezondan kalan) temizle */
    state.activeCrises = state.activeCrises.filter(function (c) {
      return !c.resolved && c.season === state.season && (state.week - c.week) <= 3;
    });

    /* En fazla 2 aktif kriz kartı birikebilir */
    if (state.activeCrises.length >= 2) return [];

    var clients = state.agency.clientIds
      .map(function (id) { return state.players[id]; })
      .filter(function (p) { return p && p.clubId && state.clubs[p.clubId]; });
    if (!clients.length) return [];

    var toSpawn = 0;
    if (forceOne) {
      toSpawn = 1;
    } else if (state.activeCrises.length === 0) {
      if (rng.chance(0.76)) toSpawn = 1;
      if (clients.length >= 4 && rng.chance(0.18)) toSpawn = 2;
    } else if (state.activeCrises.length === 1 && rng.chance(0.32)) {
      toSpawn = 1;
    }

    var spawned = [];
    var recentIds = state.crisisHistory.slice(0, 10).map(function (h) { return h.eventId; })
      .concat(state.activeCrises.map(function (c) { return c.eventId; }));

    for (var s = 0; s < toSpawn; s++) {
      if (state.activeCrises.length >= 2) break;

      var player = rng.pick(clients);
      if (!player) break;
      var club = state.clubs[player.clubId];

      /* Oyuncunun durumuna göre bağlama duyarlı ağırlıklı olay seçimi */
      var pool = FA26.Data.EVENTS.filter(function (ev) {
        if (recentIds.indexOf(ev.id) !== -1) return false;
        if (ev.condition === 'benched' && player.roleStatus !== 'bench') return false;
        return true;
      });
      if (!pool.length) {
        pool = FA26.Data.EVENTS.filter(function (ev) { return ev.condition !== 'benched' || player.roleStatus === 'bench'; });
      }
      var remYrs = FA26.Economy.getRemainingContractYears(player, state);
      var weights = pool.map(function (ev) {
        var w = 1.0;
        if (player.injuryWeeks > 0 && ev.category === 'injury') w = 4.0;
        if (player.roleStatus === 'bench' && ev.condition === 'benched') w = 3.5;
        if (remYrs <= 1.0 && ev.category === 'contract') w = 2.6;
        return w;
      });
      var chosen = rng.weightedPick(pool, weights);
      if (!chosen) break;

      recentIds.push(chosen.id);
      var crisisObj = {
        id: 'cr_' + state.season + '_' + state.week + '_' + (_crisisSeq++),
        eventId: chosen.id,
        category: chosen.category,
        badge: chosen.badge,
        season: state.season,
        week: state.week,
        playerId: player.id,
        clubId: club.id,
        title: fillTemplate(chosen.title, player.name, club.name, state.agency.managerName, state.agency.name),
        narrative: fillTemplate(chosen.narrative, player.name, club.name, state.agency.managerName, state.agency.name),
        resolved: false
      };

      state.activeCrises.unshift(crisisObj);
      spawned.push(crisisObj);
    }

    return spawned;
  }

  /* KRİZ KARARINI ÇÖZÜMLE (Avukat Hasar Kalkanı + Sadakat/Mutluluk/Değer/İtibar/Kulüp Güveni) */
  function resolveCrisis(state, crisisId, choiceIdx) {
    var crisis = null;
    for (var i = 0; i < (state.activeCrises || []).length; i++) {
      if (state.activeCrises[i].id === crisisId) {
        crisis = state.activeCrises[i];
        break;
      }
    }
    if (!crisis || crisis.resolved) {
      return { ok: false, message: 'Bu kriz kartı zaten çözümlendi.' };
    }

    var evDef = null;
    for (var e = 0; e < FA26.Data.EVENTS.length; e++) {
      if (FA26.Data.EVENTS[e].id === crisis.eventId) {
        evDef = FA26.Data.EVENTS[e];
        break;
      }
    }
    if (!evDef || !evDef.choices[choiceIdx]) {
      return { ok: false, message: 'Geçersiz kriz kararı.' };
    }

    var choice = evDef.choices[choiceIdx];
    var legalLvl = (state.agency.upgrades && state.agency.upgrades.legal) || 1;
    var legalConf = FA26.Data.UPGRADES.legal.levels[clamp(legalLvl, 1, 5) - 1];

    if (choice.requiresLegal && legalLvl < choice.requiresLegal) {
      return {
        ok: false,
        message: 'Bu hukuki seçenek için Avukat & Hukuk Departmanı Seviye ' + choice.requiresLegal + ' gerekli!'
      };
    }

    var fx = choice.effects || {};
    var cashDelta = fx.cash || 0;
    if (cashDelta < 0 && state.agency.cash + cashDelta < 0) {
      return {
        ok: false,
        message: 'Bu karar için kasanda yeterli nakit yok (Gereken: ' + FA26.Economy.formatMoney(Math.abs(cashDelta)) + ').'
      };
    }

    var player = state.players[crisis.playerId];
    var club = crisis.clubId ? state.clubs[crisis.clubId] : null;
    var shield = legalConf ? (legalConf.crisisShield || 0) : 0;

    function softenNeg(val) {
      if (!val || val >= 0) return val || 0;
      return Math.round(val * (1 - shield));
    }

    var dLoyalty = softenNeg(fx.loyalty);
    var dHappiness = softenNeg(fx.happiness);
    var dForm = softenNeg(fx.form);
    var dTrust = softenNeg(fx.trust);
    var dRep = fx.rep < 0 ? Number((fx.rep * (1 - shield)).toFixed(1)) : (fx.rep || 0);
    var dValPct = fx.valuePct < 0 ? (fx.valuePct * (1 - shield)) : (fx.valuePct || 0);

    if (player) {
      player.loyalty = clamp(Math.round((player.loyalty != null ? player.loyalty : 70) + dLoyalty), 0, 100);
      player.happiness = clamp(Math.round((player.happiness != null ? player.happiness : player.morale) + dHappiness), 0, 100);
      player.morale = player.happiness;
      player.form = clamp(Math.round((player.form || 65) + dForm), 25, 99);
      if (dValPct) {
        player.marketBuzz = clamp(Number(((player.marketBuzz || 0) + dValPct).toFixed(3)), -0.25, 0.25);
      }
      player.value = FA26.Economy.calculateMarketValue(player, state);
    }

    if (club && dTrust) {
      adjustClubTrust(state, club.id, dTrust);
    }

    if (dRep) {
      state.agency.reputation = clamp(Number((state.agency.reputation + dRep).toFixed(1)), 1, 100);
    }

    if (cashDelta) {
      state.agency.cash = Math.round(state.agency.cash + cashDelta);
    }

    crisis.resolved = true;
    state.activeCrises = state.activeCrises.filter(function (c) { return c.id !== crisisId; });

    var playerName = player ? player.name : 'Oyuncu';
    var clubName = club ? club.name : 'Kulüp';
    var mgrName = (state.agency && state.agency.managerName) || 'Deniz Kaya';
    var agName = (state.agency && state.agency.name) || 'Ajans';
    var outcomeTxt = fillTemplate(choice.outcome, playerName, clubName, mgrName, agName);

    /* Etki özeti metni */
    var tags = [];
    if (dLoyalty) tags.push('Sadakat ' + (dLoyalty > 0 ? '+' : '') + dLoyalty);
    if (dHappiness) tags.push('Mutluluk ' + (dHappiness > 0 ? '+' : '') + dHappiness);
    if (dForm) tags.push('Form ' + (dForm > 0 ? '+' : '') + dForm);
    if (dTrust && club) tags.push(club.shortName + ' Güven ' + (dTrust > 0 ? '+' : '') + dTrust);
    if (dRep) tags.push('İtibar ' + (dRep > 0 ? '+' : '') + dRep);
    if (cashDelta) tags.push('Nakit ' + (cashDelta > 0 ? '+' : '') + FA26.Economy.formatMoney(cashDelta));
    if (dValPct) tags.push('Değer ' + (dValPct > 0 ? '+' : '') + Math.round(dValPct * 100) + '%');

    var summaryLine = tags.join(' · ');

    if (!state.crisisHistory) state.crisisHistory = [];
    state.crisisHistory.unshift({
      eventId: crisis.eventId,
      season: state.season,
      week: state.week,
      title: crisis.title,
      playerName: playerName,
      choiceLabel: choice.label,
      summary: summaryLine
    });
    if (state.crisisHistory.length > 25) state.crisisHistory.length = 25;

    if (FA26.Simulation && FA26.Simulation.pushNews) {
      FA26.Simulation.pushNews(
        state,
        'crisis',
        'Kriz Kararı (' + agName + '): ' + playerName + ' — ' + choice.label,
        mgrName + ' kararını verdi: ' + outcomeTxt + (summaryLine ? ' [' + summaryLine + ']' : ''),
        crisis.playerId,
        crisis.clubId
      );
    }

    return {
      ok: true,
      outcome: outcomeTxt,
      summary: summaryLine,
      shieldApplied: shield > 0 && (fx.trust < 0 || fx.rep < 0 || fx.loyalty < 0 || fx.happiness < 0)
    };
  }

  FA26.Events = {
    getClubTrust: getClubTrust,
    adjustClubTrust: adjustClubTrust,
    getTrustProfile: getTrustProfile,
    generateWeeklyCrises: generateWeeklyCrises,
    resolveCrisis: resolveCrisis
  };
})(window);
