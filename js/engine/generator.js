/* Football Agent 2026 — Prosedürel Oyuncu, Wonderkid & Kulüp Kadrosu Üreticisi */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});

  var SQUAD_TEMPLATE = [
    'GK', 'GK',
    'CB', 'CB', 'CB', 'LB', 'RB', 'LB',
    'CDM', 'CDM', 'CM', 'CM', 'CAM',
    'LW', 'RW', 'LW',
    'ST', 'ST'
  ];

  var SQUAD_TEMPLATE_TIER2 = [
    'GK', 'GK',
    'CB', 'CB', 'LB', 'RB',
    'CDM', 'CDM', 'CM', 'CM', 'CAM',
    'LW', 'RW',
    'ST', 'ST'
  ];

  var FOREIGN_COUNTRIES = [
    'BR', 'AR', 'PT', 'NL', 'BE', 'HR', 'RS', 'NO',
    'NG', 'SN', 'MA', 'UY', 'CO', 'JP', 'KR', 'US',
    'FR', 'ES', 'IT', 'DE', 'EN', 'TR'
  ];

  var FOREIGN_WEIGHTS = [
    12, 9, 8, 7, 6, 5, 5, 4,
    6, 5, 6, 5, 5, 4, 3, 4,
    8, 7, 6, 6, 5, 4
  ];

  var _playerSeq = 1;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function pickNationality(leagueCountry, foreignRatio, rng) {
    if (!rng.chance(foreignRatio)) {
      return leagueCountry;
    }
    var picked = rng.weightedPick(FOREIGN_COUNTRIES, FOREIGN_WEIGHTS);
    return picked || leagueCountry;
  }

  function generatePlayerName(country, rng) {
    var pool = FA26.Data.NAMES[country] || FA26.Data.NAMES.EN;
    var first = rng.pick(pool.first);
    var last = rng.pick(pool.last);
    return first + ' ' + last;
  }

  /* Mevkiye uygun 6 öznitelik (pac, sho, pas, dri, def, phy) üretimi */
  function generateAttributes(pos, ovr, rng) {
    var def = FA26.Data.POSITIONS[pos] || FA26.Data.POSITIONS.CM;
    var w = def.weights;
    var keys = ['pac', 'sho', 'pas', 'dri', 'def', 'phy'];
    var attrs = {};

    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var weight = w[k];
      var bias = (weight - 0.165) * 45; /* Ana öznitelikler yüksek, zayıf yönler düşük */
      var spread = rng.clampedGaussian(ovr + bias, 5.5, 28, 97);
      attrs[k] = spread;
    }

    /* Ağırlıklı ortalamayı hedef OVR'a kalibre et */
    var weightedSum = 0;
    for (var j = 0; j < keys.length; j++) {
      weightedSum += attrs[keys[j]] * w[keys[j]];
    }
    var diff = Math.round(ovr - weightedSum);
    for (var m = 0; m < keys.length; m++) {
      attrs[keys[m]] = clamp(attrs[keys[m]] + diff, 25, 99);
    }
    return attrs;
  }

  /* Gizli Karakter Özellikleri (0-2 arası, çelişmeyen kombinasyonlar) */
  function generateTraits(rng, pot) {
    var traits = [];
    if (rng.chance(pot >= 86 ? 0.22 : 0.11)) traits.push('big_match');
    if (rng.chance(0.18)) traits.push('hardworking');
    if (rng.chance(0.13)) traits.push('injury_prone');

    var loyaltyRoll = rng.next();
    if (loyaltyRoll < 0.15) traits.push('loyal');
    else if (loyaltyRoll < 0.30) traits.push('greedy');

    if (rng.chance(0.12)) traits.push('media_fragile');

    /* Maksimum 2 gizli özellik */
    if (traits.length > 2) {
      traits = rng.shuffle(traits).slice(0, 2);
    }
    return traits;
  }

  /* Keskin Çan Eğrisi Potansiyel Hesabı (90+ wonderkid oranı <%1.2) */
  function rollBellCurvePotential(age, baseOvr, clubRep, rng, forceWonderkid) {
    if (forceWonderkid) {
      return rng.int(90, 94);
    }
    /* Sıkı standart sapmalı normal dağılım */
    var meanPot = 64 + ((clubRep || 72) - 65) * 0.34;
    var rawPot = Math.round(rng.gaussian(meanPot, 5.8));

    /* 90+ değerlere ulaşmayı ekstra keskin sönümle ki wonderkid gerçekten çok nadir olsun */
    if (rawPot >= 89) {
      if (!rng.chance(0.14)) {
        rawPot = rng.int(83, 87);
      }
    }

    var minPot = age >= 26 ? baseOvr : Math.max(baseOvr, baseOvr + rng.int(0, 2));
    return clamp(Math.max(minPot, rawPot), 52, 95);
  }

  function createPlayer(opts, state, rng) {
    var id = opts.id || ('p_' + (_playerSeq++) + '_' + rng.int(100, 999));
    var country = opts.country || 'TR';
    var pos = opts.pos || rng.pick(FA26.Data.POSITION_LIST);
    var age = opts.age != null ? opts.age : rng.clampedGaussian(24, 4.2, 17, 35);
    var club = opts.club || null;
    var clubRep = club ? club.reputation : (opts.refRep || 70);

    var ovr;
    var pot;

    if (opts.ovr != null && opts.pot != null) {
      ovr = clamp(opts.ovr, 48, 96);
      pot = clamp(Math.max(ovr, opts.pot), 52, 97);
    } else if (opts.isYouth) {
      pot = rollBellCurvePotential(age, 56, clubRep, rng, opts.forceWonderkid);
      var growthLeft = Math.max(4, Math.round((24 - age) * rng.float(2.1, 3.3)));
      ovr = clamp(pot - growthLeft + rng.int(-3, 2), 54, Math.min(77, pot - 3));
    } else {
      /* Kulüp itibarına uygun gerçekçi kadro OVR dağılımı (dev kulüpler ortalama 83-87 OVR) */
      var targetMean = (clubRep - 4.2) - (opts.isStarterSlot ? 2.5 : 8.5);
      ovr = rng.clampedGaussian(targetMean, 3.8, 54, 90);
      if (age <= 20) ovr = clamp(ovr - rng.int(4, 9), 54, 79);
      else if (age >= 33) ovr = clamp(ovr - rng.int(1, 5), 55, 86);
      pot = rollBellCurvePotential(age, ovr, clubRep, rng, opts.forceWonderkid);
      if (age >= 27) pot = ovr;
      else if (age >= 24) pot = clamp(Math.min(pot, ovr + rng.int(0, 3)), ovr, 93);
    }

    var name = opts.name || generatePlayerName(country, rng);
    var attrs = generateAttributes(pos, ovr, rng);
    var traits = opts.traits || generateTraits(rng, pot);
    var season = (state && state.season) || 2026;

    var contractLen = club ? rng.int(1, 5) : 0;
    /* Bazı oyuncuların son yılı veya son 6 ayı olsun ki dinamik piyasa değeri hemen çalışsın */
    if (club && rng.chance(0.18)) contractLen = 0;

    var initHappy = rng.clampedGaussian(72, 10, 48, 92);
    var initLoyalty = rng.clampedGaussian(72, 10, 48, 92);
    if (traits.indexOf('loyal') !== -1) initLoyalty = clamp(initLoyalty + 12, 55, 98);
    if (traits.indexOf('greedy') !== -1) initLoyalty = clamp(initLoyalty - 10, 35, 88);

    var player = {
      id: id,
      name: name,
      country: country,
      age: age,
      pos: pos,
      ovr: ovr,
      pot: pot,
      attrs: attrs,
      form: rng.clampedGaussian(66, 9, 45, 88),
      morale: initHappy,
      happiness: initHappy,
      loyalty: initLoyalty,
      fitness: rng.int(86, 100),
      injuryWeeks: 0,
      clubId: club ? club.id : null,
      loanFromId: null,
      contractEndSeason: club ? season + contractLen : season,
      wage: 0,
      value: 0,
      releaseClause: 0,
      sellOnPct: 0,
      marketBuzz: 0,
      traits: traits,
      scoutLevel: opts.scoutLevel != null ? opts.scoutLevel : 0,
      portraitSeed: FA26.RNG.hashString(id + ':' + name),
      devProgress: 0,
      seasonOvrDelta: 0,
      roleStatus: opts.isStarterSlot ? 'starter' : 'bench',
      stats: {
        apps: 0,
        starts: 0,
        minutes: 0,
        goals: 0,
        assists: 0,
        ratingSum: 0,
        ratedMatches: 0
      }
    };

    player.wage = club ? FA26.Economy.calculateFairWage(player, club, state) : 0;
    player.value = FA26.Economy.calculateMarketValue(player, state);
    if (club && (ovr >= 74 || pot >= 84)) {
      player.releaseClause = FA26.Economy.roundMarketNumber(player.value * rng.float(1.55, 2.35));
    }
    return player;
  }

  /* Çift Devreli Round-Robin Fikstür Üretici (Circle Method) */
  function generateFixtures(clubIds, leagueId, rng) {
    var teams = rng.shuffle(clubIds);
    var n = teams.length;
    var half = n / 2;
    var firstLeg = [];
    var rotating = teams.slice(1);

    for (var round = 0; round < n - 1; round++) {
      var week = round + 1;
      var pair0Home = round % 2 === 0 ? teams[0] : rotating[0];
      var pair0Away = round % 2 === 0 ? rotating[0] : teams[0];
      firstLeg.push({
        id: leagueId + '_w' + week + '_0',
        leagueId: leagueId,
        week: week,
        homeId: pair0Home,
        awayId: pair0Away,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        homeXG: 0,
        awayXG: 0,
        summary: null
      });

      for (var i = 1; i < half; i++) {
        var tA = rotating[i];
        var tB = rotating[n - 1 - i];
        var swap = (round + i) % 2 === 1;
        firstLeg.push({
          id: leagueId + '_w' + week + '_' + i,
          leagueId: leagueId,
          week: week,
          homeId: swap ? tB : tA,
          awayId: swap ? tA : tB,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          homeXG: 0,
          awayXG: 0,
          summary: null
        });
      }

      /* Döndür */
      var last = rotating.pop();
      rotating.unshift(last);
    }

    var allFixtures = firstLeg.slice();
    var firstCount = n - 1;
    for (var f = 0; f < firstLeg.length; f++) {
      var m = firstLeg[f];
      var rWeek = m.week + firstCount;
      allFixtures.push({
        id: leagueId + '_w' + rWeek + '_' + (f % half),
        leagueId: leagueId,
        week: rWeek,
        homeId: m.awayId,
        awayId: m.homeId,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        homeXG: 0,
        awayXG: 0,
        summary: null
      });
    }

    return allFixtures;
  }

  /* Boş Lig Puan Durumu Tablosu */
  function createEmptyTable(clubIds) {
    var table = [];
    for (var i = 0; i < clubIds.length; i++) {
      table.push({
        clubId: clubIds[i],
        p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0,
        form: []
      });
    }
    return table;
  }

  /* Tek Bir Lig & Kulüplerini + Kadrolarını Oluştur (World Gen & v1->v2 Migration ortak) */
  function populateLeagueFromDef(state, lDef, rng) {
    var leagueObj = {
      id: lDef.id,
      tier: lDef.tier || 1,
      pairLeagueId: lDef.pairLeagueId || null,
      relegateCount: lDef.relegateCount || 0,
      promoteCount: lDef.promoteCount || 0,
      name: lDef.name,
      shortName: lDef.shortName,
      country: lDef.country,
      prestige: lDef.prestige,
      accent: lDef.accent,
      foreignRatio: lDef.foreignRatio,
      clubCount: lDef.clubs.length,
      clubIds: [],
      fixtures: [],
      table: []
    };

    var template = leagueObj.tier === 2 ? SQUAD_TEMPLATE_TIER2 : SQUAD_TEMPLATE;

    for (var c = 0; c < lDef.clubs.length; c++) {
      var row = lDef.clubs[c];
      var club = {
        id: row[0],
        leagueId: lDef.id,
        name: row[1],
        shortName: row[2],
        country: lDef.country,
        reputation: row[3],
        finances: row[4],
        stadiumCapacity: row[5],
        stadiumName: row[6],
        tactic: row[7],
        colors: row[8],
        crestSeed: FA26.RNG.hashString(row[0] + ':' + row[1]),
        transferBudget: 0,
        wageBudget: 0,
        ownedByUser: false,
        facilities: { stadium: 1, training: 1, academy: 1 },
        rosterIds: []
      };

      FA26.Economy.initClubFinances(club, leagueObj);
      state.clubs[club.id] = club;
      state.clubTrust[club.id] = 50;
      leagueObj.clubIds.push(club.id);

      for (var si = 0; si < template.length; si++) {
        var pos = template[si];
        var isStarterSlot = leagueObj.tier === 2
          ? (si === 0 || si === 2 || si === 3 || si === 4 || si === 5 || si === 6 || si === 8 || si === 9 || si === 11 || si === 12 || si === 13)
          : (si === 0 || si === 2 || si === 3 || si === 5 || si === 6 || si === 8 || si === 10 || si === 11 || si === 13 || si === 14 || si === 16);
        var isYoungBench = !isStarterSlot && rng.chance(0.46);
        var age = isYoungBench ? rng.int(17, 21) : rng.clampedGaussian(25.2, 4.0, 18, 35);
        var nat = pickNationality(leagueObj.country, leagueObj.foreignRatio, rng);

        var p = createPlayer({
          country: nat,
          pos: pos,
          age: age,
          club: club,
          isStarterSlot: isStarterSlot,
          isYouth: isYoungBench
        }, state, rng);

        state.players[p.id] = p;
        club.rosterIds.push(p.id);
      }
    }

    leagueObj.fixtures = generateFixtures(leagueObj.clubIds, leagueObj.id, rng);
    leagueObj.table = createEmptyTable(leagueObj.clubIds);
    state.leagues.push(leagueObj);
    return leagueObj;
  }

  function deriveShortFallback(name) {
    if (FA26.Graphics && FA26.Graphics.deriveAgencyShort) {
      return FA26.Graphics.deriveAgencyShort(name);
    }
    var clean = String(name || '').replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü\s]/g, ' ').trim();
    if (!clean) return 'APS';
    var parts = clean.split(/\s+/).filter(Boolean);
    var res = parts.length >= 2
      ? parts.slice(0, 3).map(function (w) { return w.charAt(0); }).join('')
      : parts[0].slice(0, 3);
    res = res.toLocaleUpperCase('tr-TR').slice(0, 3);
    return res.length >= 2 ? res : (res + 'FA').slice(0, 2);
  }

  function sanitizeShortFallback(raw, fallbackName) {
    var cleaned = String(raw || '')
      .replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü]/g, '')
      .toLocaleUpperCase('tr-TR')
      .slice(0, 3);
    return cleaned.length >= 2 ? cleaned : deriveShortFallback(fallbackName);
  }

  function resolveStartCountry(code) {
    var list = (FA26.Data && FA26.Data.START_COUNTRIES) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].code === code) return list[i];
    }
    return list[0] || {
      code: 'TR', name: 'Türkiye', leagueId: 'tr', leagueShort: 'Süper Lig',
      tier2DefaultStock: 'tr2_bursa',
      starterClubs: { mid: 'tr_goz', giant: 'tr_aslan', showcase: 'tr_firtina', foreignBuyer: 'de_scf' }
    };
  }

  function resolveAgencyColor(colorId) {
    var list = (FA26.Data && FA26.Data.AGENCY_THEMES) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === colorId) return list[i].id;
    }
    return 'emerald';
  }

  /* Tam Oyun Dünyası Kurulumu (12 Lig = 6 Ülke × 2 Kademe, 178 Kulüp, ~3.000 Oyuncu) */
  function generateWorld(options) {
    _playerSeq = 1;
    var seed = (options && options.seed) ? (options.seed >>> 0) : ((Date.now() ^ 0x5f3759df) >>> 0);
    var rng = FA26.RNG.create(seed);
    var agencyName = ((options && (options.agencyName || options.name) && String(options.agencyName || options.name).trim()) || 'Anatolia Pro Sports').slice(0, 40);
    var managerName = ((options && options.managerName && String(options.managerName).trim()) || 'Deniz Kaya').slice(0, 36);
    var agencyShort = sanitizeShortFallback(options && options.agencyShort, agencyName);
    var agencyColor = resolveAgencyColor(options && options.agencyColor);
    var startCountryConf = resolveStartCountry(options && options.startCountry);

    var state = {
      version: 2,
      seed: seed,
      rngState: rng.getState(),
      season: 2026,
      week: 1,
      agency: {
        name: agencyName,
        agencyName: agencyName,
        managerName: managerName,
        agencyShort: agencyShort,
        agencyColor: agencyColor,
        startCountry: startCountryConf.code,
        cash: 250000,
        reputation: 28,
        clientIds: [],
        scoutPoints: 4,
        upgrades: {
          office: 1,
          scouting: 1,
          legal: 1,
          finance: 1,
          media: 1,
          medical: 1
        },
        investments: {},
        ownedClubIds: [],
        financeHistory: [],
        totalCommissions: 0,
        completedTransfers: 0
      },
      clubTrust: {},
      stocks: {},
      activeCrises: [],
      crisisHistory: [],
      leagues: [],
      clubs: {},
      players: {},
      negotiations: [],
      transferLog: [],
      news: [],
      settings: {
        autoSave: true,
        defaultMatchSpeed: 2
      }
    };

    /* 1 & 2. 12 Ligi (1. Kademe + 2. Kademe), 178 Kulübü ve Kadroları Oluştur */
    for (var l = 0; l < FA26.Data.LEAGUES.length; l++) {
      populateLeagueFromDef(state, FA26.Data.LEAGUES[l], rng);
    }

    /* 3. Serbest Oyuncular ve Gözlemci Havuzu Gençleri (80 oyuncu; bedava süperstar açığı kapalı!) */
    var freeCount = 80;
    for (var fr = 0; fr < freeCount; fr++) {
      var isTalent = fr < 52;
      var forceWK = fr === 0; /* Serbest havuzda en fazla 1 ham 17 yaş wonderkid adayı (OVR 58-62) */
      var natCode = rng.weightedPick(FOREIGN_COUNTRIES, FOREIGN_WEIGHTS);
      var fAge = forceWK ? 17 : (isTalent ? rng.int(17, 20) : rng.int(22, 31));
      var fPos = rng.pick(FA26.Data.POSITION_LIST);

      var freeP = createPlayer({
        country: natCode,
        pos: fPos,
        age: fAge,
        club: null,
        refRep: 66,
        isYouth: isTalent,
        forceWonderkid: forceWK,
        scoutLevel: fr < 6 ? 1 : 0
      }, state, rng);

      /* Serbest havuzda bedavaya elit yıldız (OVR > 72) çıkmasını engelle */
      if (freeP.ovr > 72) {
        freeP.ovr = rng.int(65, 72);
        freeP.pot = Math.max(freeP.ovr, Math.min(freeP.pot, forceWK ? 91 : 78));
        freeP.attrs = generateAttributes(freeP.pos, freeP.ovr, rng);
        freeP.value = FA26.Economy.calculateMarketValue(freeP, state);
      }

      state.players[freeP.id] = freeP;
    }

    /* 4. Başlangıç Ajans Portföyü (3 Stratejik Temsil Edilen Oyuncu) */
    seedStarterClients(state, rng);

    /* 5. Hisse Borsası, Finansal Yatırımlar ve İlk Hafta Kriz Kartı */
    if (FA26.Investments) {
      FA26.Investments.initStockMarket(state, rng);
      FA26.Investments.ensureInvestmentsMap(state);
    }
    if (FA26.Events) {
      FA26.Events.generateWeeklyCrises(state, rng, true);
    }

    /* Başlangıç finans ve haber akışı */
    var fin0 = FA26.Economy.getAgencyWeeklyFinances(state);
    state.agency.financeHistory.push({
      season: state.season,
      week: 1,
      income: fin0.totalIncome,
      expense: fin0.totalExpense,
      net: fin0.net,
      cash: state.agency.cash
    });

    state.news.push({
      id: 'n_welcome',
      season: state.season,
      week: 1,
      category: 'general',
      title: agencyName + ' — ' + managerName + ' İle Yeni Sezon Başladı!',
      body: managerName + ' yönetimindeki ' + agencyName + ', ' + startCountryConf.name + ' merkezli operasyonla 2026/27 sezonuna giriş yaptı! 12 ligde yaz transfer dönemi açık; kriz kartlarını yönet, kulüplerle güven kur ve %51 hisseyle kendi kulübüne Başkan ol!',
      playerId: null,
      clubId: null,
      unread: true
    });

    state.rngState = rng.getState();
    return state;
  }

  function seedStarterClients(state, rng) {
    var startConf = resolveStartCountry(state.agency.startCountry);
    var startCode = startConf.code;
    var clubsMap = startConf.starterClubs || {};

    var homeLeague = null;
    for (var l = 0; l < state.leagues.length; l++) {
      if (state.leagues[l].id === startConf.leagueId) { homeLeague = state.leagues[l]; break; }
    }
    var fallbackMid = homeLeague && homeLeague.clubIds[5] ? state.clubs[homeLeague.clubIds[5]] : state.clubs['tr_goz'];
    var fallbackGiant = homeLeague && homeLeague.clubIds[0] ? state.clubs[homeLeague.clubIds[0]] : state.clubs['tr_aslan'];
    var fallbackShow = homeLeague && homeLeague.clubIds[3] ? state.clubs[homeLeague.clubIds[3]] : state.clubs['tr_firtina'];

    /* 1) Seçilen ülkenin 1. liginde parlayan 19 yaşında yerli ilk 11 oyuncusu (Gelişim örneği) */
    var c1Club = state.clubs[clubsMap.mid] || fallbackMid;
    var c1Name = startCode === 'TR' ? 'Emirhan Karahan' : generatePlayerName(startCode, rng);
    var client1 = createPlayer({
      name: c1Name,
      country: startCode,
      pos: 'CAM',
      age: 19,
      ovr: 72,
      pot: 86,
      club: c1Club,
      isStarterSlot: true,
      traits: ['hardworking', 'big_match'],
      scoutLevel: 2
    }, state, rng);
    client1.contractEndSeason = state.season + 1;
    client1.value = FA26.Economy.calculateMarketValue(client1, state);
    state.players[client1.id] = client1;
    c1Club.rosterIds.push(client1.id);

    /* 2) Seçilen ülkenin dev kulübünde yedek kalmış 20 yaşında yerli kanat (Basamak kulüp / transfer fırsatı!) */
    var c2Club = state.clubs[clubsMap.giant] || fallbackGiant;
    var c2Name = startCode === 'TR' ? 'Keremhan Yıldız' : generatePlayerName(startCode, rng);
    if (c2Name === c1Name) c2Name = generatePlayerName(startCode, rng);
    var client2 = createPlayer({
      name: c2Name,
      country: startCode,
      pos: 'RW',
      age: 20,
      ovr: 70,
      pot: 84,
      club: c2Club,
      isStarterSlot: false,
      traits: ['media_fragile'],
      scoutLevel: 2
    }, state, rng);
    client2.roleStatus = 'bench';
    client2.morale = 54;
    client2.happiness = 54;
    client2.loyalty = 68;
    client2.contractEndSeason = state.season + 2;
    client2.value = FA26.Economy.calculateMarketValue(client2, state);
    state.players[client2.id] = client2;
    c2Club.rosterIds.push(client2.id);

    /* 3) Seçilen ülkenin 1. liginde vitrinde olan 23 yaşında golcü (Son yıl sözleşme / pazarlık fırsatı) */
    var c3Club = state.clubs[clubsMap.showcase] || fallbackShow;
    var c3Nat = startCode === 'TR' ? 'BR' : (rng.chance(0.5) ? startCode : 'BR');
    var c3Name = startCode === 'TR' ? 'Lucas Ferreira' : generatePlayerName(c3Nat, rng);
    var client3 = createPlayer({
      name: c3Name,
      country: c3Nat,
      pos: 'ST',
      age: 23,
      ovr: 76,
      pot: 82,
      club: c3Club,
      isStarterSlot: true,
      traits: ['greedy'],
      scoutLevel: 2
    }, state, rng);
    client3.contractEndSeason = state.season; /* Son yıl: dinamik sözleşme indirimi ve pazarlık aciliyeti! */
    client3.value = FA26.Economy.calculateMarketValue(client3, state);
    state.players[client3.id] = client3;
    c3Club.rosterIds.push(client3.id);

    state.agency.clientIds.push(client1.id, client2.id, client3.id);

    /* İlk haftadan masada hazır 1 gelen transfer teklifi oluştur ki kullanıcı pazarlık masasını hemen deneyebilsin */
    var buyerClub = state.clubs[clubsMap.foreignBuyer] || state.clubs['de_scf'] || state.clubs['it_bol'];
    if (buyerClub && buyerClub.id !== c3Club.id) {
      var buyerLeague = null;
      for (var bl = 0; bl < state.leagues.length; bl++) {
        if (state.leagues[bl].id === buyerClub.leagueId) { buyerLeague = state.leagues[bl]; break; }
      }
      var buyerLgName = buyerLeague ? buyerLeague.shortName : 'Avrupa';
      var askFee = FA26.Economy.getAskingTransferFee(client3, state);
      var initFee = FA26.Economy.roundMarketNumber(askFee * 0.88);
      var initWage = FA26.Economy.calculateFairWage(client3, buyerClub, state);
      state.negotiations.push({
        id: 'neg_init_1',
        type: 'transfer',
        direction: 'incoming',
        playerId: client3.id,
        fromClubId: c3Club.id,
        toClubId: buyerClub.id,
        patience: 82,
        round: 1,
        status: 'open',
        expiresWeek: 4,
        terms: {
          fee: initFee,
          wage: initWage,
          commissionPct: 8,
          releaseClause: FA26.Economy.roundMarketNumber(askFee * 2.1),
          sellOnPct: 10,
          contractYears: 4
        },
        aiDemand: {
          maxFee: FA26.Economy.roundMarketNumber(askFee * 1.18),
          minSellerFee: FA26.Economy.roundMarketNumber(askFee * 0.85),
          maxWage: FA26.Economy.roundWage(initWage * 1.28),
          maxCommissionPct: 12,
          minReleaseClause: FA26.Economy.roundMarketNumber(askFee * 1.5),
          maxSellOnPct: 15
        },
        history: [
          {
            sender: 'club',
            text: buyerClub.name + ' Sportif Direktörü: "Sayın ' + state.agency.managerName + ', ' + client3.name + ' için resmi teklifimizi iletiyoruz. ' + buyerLgName + ' temposunda ilk 11\'de düşünüyoruz."',
            terms: { fee: initFee, wage: initWage, commissionPct: 8 }
          }
        ]
      });

      state.news.push({
        id: 'n_init_offer',
        season: state.season,
        week: 1,
        category: 'transfer',
        title: buyerClub.name + ', ' + client3.name + ' için ' + state.agency.name + ' masasına resmi teklif sundu!',
        body: 'Transfer & Pazarlık Masası\'ndan teklifi inceleyebilir, bonservis, maaş, komisyon ve sonraki satış payı maddelerini pazarlık edebilirsin.',
        playerId: client3.id,
        clubId: buyerClub.id,
        unread: true
      });
    }
  }

  /* Sezon Sonu Altyapı / Genç Yetenek Doğumu (Kulüp Akademi Seviyesi & Sponsorluk Destekli) */
  function generateYouthIntake(state, rng) {
    var createdWonderkids = [];
    var extraSponsorReveals = (state.agency.investments && state.agency.investments.academy_sponsor && state.agency.investments.academy_sponsor.currentValue >= 200000) ? 2 : 0;

    for (var l = 0; l < state.leagues.length; l++) {
      var lg = state.leagues[l];
      for (var c = 0; c < lg.clubIds.length; c++) {
        var club = state.clubs[lg.clubIds[c]];
        var targetCap = lg.tier === 2 ? 15 : 18;
        var maxRoster = lg.tier === 2 ? 18 : 21;
        var intakeCount = club.rosterIds.length < targetCap ? 2 : (club.rosterIds.length < maxRoster ? 1 : (club.ownedByUser ? 1 : 0));
        var acadLvl = (club.facilities && club.facilities.academy) || 1;
        var acadConf = FA26.Data.CLUB_FACILITIES ? FA26.Data.CLUB_FACILITIES.academy.levels[clamp(acadLvl, 1, 5) - 1] : { potBonus: 0, wkChance: 0 };

        for (var i = 0; i < intakeCount; i++) {
          var nat = pickNationality(lg.country, lg.foreignRatio * 0.55, rng);
          var pos = rng.pick(FA26.Data.POSITION_LIST);
          var age = rng.int(16, 18);
          var forceWK = club.ownedByUser && acadLvl >= 2 && rng.chance(acadConf.wkChance);

          var yPlayer = createPlayer({
            country: nat,
            pos: pos,
            age: age,
            club: club,
            refRep: club.reputation + (club.ownedByUser ? acadConf.potBonus : 0),
            isYouth: true,
            isStarterSlot: false,
            forceWonderkid: forceWK,
            scoutLevel: club.ownedByUser ? 2 : 0
          }, state, rng);

          if (club.ownedByUser && acadConf.potBonus > 0 && !forceWK) {
            yPlayer.pot = clamp(yPlayer.pot + Math.round(acadConf.potBonus * 0.55), yPlayer.ovr, 95);
          }

          if (!club.ownedByUser && extraSponsorReveals > 0 && yPlayer.pot >= 83) {
            yPlayer.scoutLevel = 2;
            extraSponsorReveals--;
          }

          state.players[yPlayer.id] = yPlayer;
          club.rosterIds.push(yPlayer.id);
          if (yPlayer.pot >= 90) {
            createdWonderkids.push(yPlayer);
          }
        }
      }
    }
    return createdWonderkids;
  }

  FA26.Generator = {
    generateWorld: generateWorld,
    populateLeagueFromDef: populateLeagueFromDef,
    createPlayer: createPlayer,
    generateFixtures: generateFixtures,
    createEmptyTable: createEmptyTable,
    generateYouthIntake: generateYouthIntake,
    generateAttributes: generateAttributes
  };
})(window);
