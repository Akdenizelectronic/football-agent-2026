/* Football Agent 2026 — Dinamik Piyasa Değeri, Maaş ve Enflasyon Karşıtı Ekonomi Motoru */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* Kalan sözleşme yılı (0 = serbest veya sezon sonunda bitiyor) */
  function getRemainingContractYears(player, state) {
    if (!player.clubId) return 0;
    var seasonDiff = (player.contractEndSeason || state.season) - state.season;
    var seasonFrac = Math.max(0, (36 - (state.week || 1)) / 36);
    return Math.max(0, seasonDiff + seasonFrac);
  }

  /* Dinamik Piyasa Değeri (EUR)
   * OVR, POT, yaş, lig prestiji, form, son 6 ay/1 yıl sözleşme indirimi ve ajans PR desteği
   */
  function calculateMarketValue(player, state) {
    var ovr = clamp(player.ovr, 45, 99);
    var pot = clamp(player.pot, ovr, 99);
    var age = clamp(player.age, 16, 42);

    /* Üstel OVR taban eğrisi: 60->140B, 65->515B, 70->3.2M, 76->13.3M, 82->38M, 88->93M, 92->152M */
    var normalized = Math.max(0, (ovr - 55) / 40);
    var baseValue = 120000 + Math.pow(normalized, 4.35) * 165000000;

    /* Genç potansiyel çarpanı (wonderkid primi, dengeli ölçekli) */
    var upside = Math.max(0, pot - ovr);
    var potMult = 1.0;
    if (age <= 24 && upside > 0) {
      var youthFactor = clamp((25 - age) / 8, 0.15, 1.1);
      potMult += (upside / 18) * 0.58 * youthFactor;
      if (pot >= 90 && age <= 21) {
        potMult *= 1.26;
      } else if (pot >= 86 && age <= 21) {
        potMult *= 1.12;
      }
    }

    /* Yaş eğrisi */
    var ageMult = 1.0;
    if (age <= 19) ageMult = 1.10;
    else if (age <= 22) ageMult = 1.14;
    else if (age <= 26) ageMult = 1.08;
    else if (age <= 28) ageMult = 0.96;
    else if (age === 29) ageMult = 0.82;
    else if (age === 30) ageMult = 0.66;
    else if (age === 31) ageMult = 0.52;
    else if (age === 32) ageMult = 0.38;
    else if (age === 33) ageMult = 0.26;
    else if (age === 34) ageMult = 0.17;
    else ageMult = 0.09;

    /* Mevki piyasa çarpanı (hücumcular ve kaleciler arasındaki gerçekçi fark) */
    var posMult = 1.0;
    if (player.pos === 'ST' || player.pos === 'LW' || player.pos === 'RW') posMult = 1.08;
    else if (player.pos === 'CAM' || player.pos === 'CM') posMult = 1.04;
    else if (player.pos === 'GK') posMult = 0.82;

    /* Lig prestiji çarpanı */
    var leagueMult = 0.74;
    if (player.clubId && state && state.clubs && state.clubs[player.clubId]) {
      var club = state.clubs[player.clubId];
      var league = findLeague(state, club.leagueId);
      var prestige = league ? league.prestige : 75;
      leagueMult = 0.54 + (prestige / 100) * 0.60;
    }

    /* Form ve performans etkisi */
    var form = player.form != null ? player.form : 65;
    var formMult = 0.88 + (clamp(form, 25, 100) - 25) / 75 * 0.24;

    /* Kalan sözleşme süresi çarpanı — Son 6 ayda sert düşüş! */
    var contractMult = 1.0;
    if (state) {
      if (!player.clubId) {
        contractMult = 0.62; /* Serbest oyuncunun referans piyasa değeri */
      } else {
        var remYears = getRemainingContractYears(player, state);
        if (remYears <= 0.5) {
          contractMult = 0.32; /* Son 6 ay: bonservis çakılır */
        } else if (remYears <= 1.0) {
          contractMult = 0.56; /* Son yıl indirimi */
        } else if (remYears <= 2.0) {
          contractMult = 0.86;
        } else if (remYears >= 4.0) {
          contractMult = 1.06;
        }
      }
    }

    /* Ajans Medya & Marka Yönetimi bonusu */
    var mediaMult = 1.0;
    if (state && state.agency && state.agency.clientIds && state.agency.clientIds.indexOf(player.id) !== -1) {
      var mediaLvl = state.agency.upgrades.media || 1;
      var mediaInfo = FA26.Data.UPGRADES.media.levels[mediaLvl - 1];
      if (mediaInfo) mediaMult = mediaInfo.valueMult;
    }

    /* Kriz / Medya kaynaklı kalıcı piyasa algısı (marketBuzz: -%25 .. +%25) */
    var buzzMult = 1.0 + clamp(player.marketBuzz || 0, -0.25, 0.25);

    var raw = baseValue * potMult * ageMult * posMult * leagueMult * formMult * contractMult * mediaMult * buzzMult;
    return roundMarketNumber(clamp(raw, 75000, 185000000));
  }

  /* Gerçek bonservis istemi (serbestse 0, son 6 ayda çok düşük) */
  function getAskingTransferFee(player, state) {
    if (!player.clubId) return 0;
    var val = calculateMarketValue(player, state);
    var club = state.clubs[player.clubId];
    var remYears = getRemainingContractYears(player, state);
    var mult = 1.08;
    if (remYears <= 0.5) mult = 0.72;
    else if (remYears <= 1.0) mult = 0.90;
    else if (remYears >= 3.0) mult = 1.18;

    if (player.roleStatus === 'starter' && player.ovr >= 78) mult += 0.12;
    if (player.roleStatus === 'bench' && player.age <= 22) mult -= 0.12;
    if (club && club.reputation >= 90) mult += 0.08;

    var ask = roundMarketNumber(val * mult);
    if (player.releaseClause && player.releaseClause > 0 && ask > player.releaseClause) {
      ask = player.releaseClause;
    }
    return ask;
  }

  /* Gerçekçi haftalık maaş (EUR) */
  function calculateFairWage(player, club, state) {
    var ovr = clamp(player.ovr, 50, 99);
    var norm = Math.max(0, (ovr - 54) / 42);
    var base = 2200 + Math.pow(norm, 3.1) * 320000;

    /* Kulüp finansal gücü ve lig çarpanı */
    var finMult = 0.85;
    if (club) {
      finMult = 0.58 + (club.finances / 100) * 0.72;
      var league = state ? findLeague(state, club.leagueId) : null;
      if (league && league.id === 'en') finMult *= 1.18;
      else if (league && league.id === 'tr') finMult *= 0.86;
    }

    /* Yaş & gizli özellikler */
    var ageMult = player.age <= 19 ? 0.58 : player.age <= 21 ? 0.78 : player.age >= 33 ? 0.85 : 1.04;
    var traitMult = 1.0;
    if (player.traits) {
      if (player.traits.indexOf('greedy') !== -1) traitMult *= 1.22;
      if (player.traits.indexOf('loyal') !== -1) traitMult *= 0.93;
    }

    var wage = base * finMult * ageMult * traitMult;
    return roundWage(clamp(wage, 1500, 420000));
  }

  /* Lige özgü FFP transfer bütçesi tavanı ve tabanı */
  function getLeagueBudgetBounds(league) {
    if (!league) return { min: 500000, max: 35000000 };
    if (league.tier === 2) return { min: 500000, max: 6000000 };
    if (league.id === 'tr') return { min: 1000000, max: 35000000 };
    return { min: 5000000, max: 160000000 };
  }

  /* Gerçekçi Lig Kademesine Göre Hedef Kulüp Transfer Bütçesi */
  function computeTargetTransferBudget(club, league, finishBonus) {
    var fb = finishBonus != null ? finishBonus : 1.0;
    var bounds = getLeagueBudgetBounds(league);
    var cap = club.stadiumCapacity || 18000;
    var target = 0;

    if (league.tier === 2) {
      /* 2. Ligler: €500B – €6M bandı */
      var t2ScaleMap = { tr2: 0.56, fr2: 0.66, it2: 0.72, es2: 0.74, de2: 0.78, en2: 0.96 };
      var lgT2Scale = t2ScaleMap[league.id] || 0.68;
      var t2Norm = clamp((club.finances - 35) / 35, 0.04, 1.0);
      target = (620000 + Math.pow(t2Norm, 1.75) * 4850000 + (cap / 65000) * 700000) * lgT2Scale * fb;
    } else if (league.id === 'tr') {
      /* Türkiye Süper Ligi: Zirve €15M–€35M, orta sıra €4M–€12M, alt sıra €1M–€4M */
      var trNorm = clamp((club.finances - 44) / 40, 0.03, 1.0);
      target = (1050000 + Math.pow(trNorm, 2.3) * 29500000 + (cap / 55000) * 2900000) * fb;
    } else {
      /* 5 Büyük Lig: Devler €70M–€160M, orta sıra €15M–€45M, alt sıra €5M–€15M */
      var b5ScaleMap = { en: 1.12, es: 1.00, de: 0.98, it: 0.94, fr: 0.88 };
      var b5Scale = b5ScaleMap[league.id] || 0.95;
      var b5Norm = clamp((club.finances - 54) / 44, 0.03, 1.0);
      target = (4200000 + Math.pow(b5Norm, 2.75) * 140000000 + (cap / 80000) * 6500000) * b5Scale * fb;
    }

    return roundMarketNumber(clamp(target, bounds.min, bounds.max));
  }

  /* Kulüp başlangıç bütçeleri (2 kademeli lig & enflasyon karşıtı gelir temeli) */
  function initClubFinances(club, league) {
    var tierMult = league.tier === 2 ? 0.45 : (league.id === 'tr' ? 0.68 : 1.0);
    var prestigeFactor = (0.50 + (league.prestige / 100) * 0.95) * tierMult;
    var finNorm = Math.pow(club.finances / 100, 2.35);

    club.transferBudget = computeTargetTransferBudget(club, league, 1.0);
    club.wageBudget = roundWage(clamp((55000 + finNorm * 3200000) * prestigeFactor, 35000, 5000000));
  }

  /* Sezon sonu anti-enflasyon kulüp bütçesi & yayın geliri yenileme (düşme/yükselme uyumlu) */
  function refreshClubBudgetSeasonal(club, league, rank, totalClubs) {
    var bounds = getLeagueBudgetBounds(league);
    var finishBonus = Math.max(0.78, 1.18 - ((rank - 1) / Math.max(1, totalClubs - 1)) * 0.40);
    var targetTransfer = computeTargetTransferBudget(club, league, finishBonus);

    /* Yumuşak sönümleme: mevcut birikimin %38'i + yıllık hedef yayın/bilet gelirinin %62'si */
    var blended = (club.transferBudget || targetTransfer) * 0.38 + targetTransfer * 0.62;
    var ffpCap = Math.min(bounds.max, targetTransfer * 1.25);
    club.transferBudget = roundMarketNumber(clamp(blended, bounds.min, ffpCap));

    var tierMult = league.tier === 2 ? 0.45 : (league.id === 'tr' ? 0.68 : 1.0);
    var prestigeFactor = (0.50 + (league.prestige / 100) * 0.95) * tierMult;
    var finNorm = Math.pow(club.finances / 100, 2.35);
    var targetWage = clamp((55000 + finNorm * 3200000) * prestigeFactor * (0.92 + (finishBonus - 1) * 0.25), 35000, 5200000);
    club.wageBudget = roundWage(targetWage);
  }

  /* Ajans haftalık gelir (temsilcilik + marka + tahmini yatırım/temettü/başkanlık) ve sabit gider özeti */
  function getAgencyWeeklyFinances(state) {
    var agency = state.agency;
    var clientWageCut = 0;
    var mediaEndorsement = 0;
    var mediaLvl = agency.upgrades.media || 1;

    for (var i = 0; i < agency.clientIds.length; i++) {
      var p = state.players[agency.clientIds[i]];
      if (!p) continue;
      if (p.clubId && p.wage > 0) {
        clientWageCut += Math.round(p.wage * 0.05);
      }
      if (p.ovr >= 76) {
        mediaEndorsement += Math.round((p.ovr - 74) * 380 * mediaLvl);
      }
    }

    /* Tahmini haftalık yatırım kira/temettü geliri */
    var passiveInvestmentIncome = 0;
    var finLvl = clamp((agency.upgrades && agency.upgrades.finance) || 1, 1, 5);
    var finConf = FA26.Data.UPGRADES.finance ? FA26.Data.UPGRADES.finance.levels[finLvl - 1] : { returnBoost: 1 };
    if (agency.investments && FA26.Data.INVESTMENTS) {
      for (var v = 0; v < FA26.Data.INVESTMENTS.length; v++) {
        var invDef = FA26.Data.INVESTMENTS[v];
        var pos = agency.investments[invDef.id];
        if (pos && pos.currentValue > 0) {
          passiveInvestmentIncome += Math.round(pos.currentValue * invDef.weeklyYieldMean * finConf.returnBoost);
        }
      }
    }

    /* Tahmini hisse temettüsü + sahip olunan kulüp stadyum geliri */
    var stockDividends = 0;
    var clubOwnerIncome = 0;
    if (state.stocks) {
      var sKeys = Object.keys(state.stocks);
      for (var s = 0; s < sKeys.length; s++) {
        var st = state.stocks[sKeys[s]];
        if (st && st.sharesOwned > 0) {
          stockDividends += Math.round(st.sharesOwned * st.price * 0.0038);
        }
      }
    }
    if (agency.ownedClubIds && FA26.Data.CLUB_FACILITIES) {
      for (var oc = 0; oc < agency.ownedClubIds.length; oc++) {
        var oClub = state.clubs[agency.ownedClubIds[oc]];
        if (!oClub) continue;
        var stLvl = (oClub.facilities && oClub.facilities.stadium) || 1;
        var stConf = FA26.Data.CLUB_FACILITIES.stadium.levels[clamp(stLvl, 1, 5) - 1];
        var lgObj = findLeague(state, oClub.leagueId);
        var tierScale = lgObj && lgObj.tier === 2 ? 0.65 : 1.0;
        clubOwnerIncome += Math.round(stConf.weeklyRevenue * tierScale);
      }
    }

    var expenseBreakdown = {};
    var totalExpense = 0;
    var keys = Object.keys(FA26.Data.UPGRADES);
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k];
      var lvl = clamp((agency.upgrades && agency.upgrades[key]) || 1, 1, 5);
      var upkeep = FA26.Data.UPGRADES[key].levels[lvl - 1].weeklyUpkeep;
      expenseBreakdown[key] = upkeep;
      totalExpense += upkeep;
    }

    var totalIncome = clientWageCut + mediaEndorsement + passiveInvestmentIncome + stockDividends + clubOwnerIncome;
    return {
      clientWageCut: clientWageCut,
      mediaEndorsement: mediaEndorsement,
      passiveInvestmentIncome: passiveInvestmentIncome,
      stockDividends: stockDividends,
      clubOwnerIncome: clubOwnerIncome,
      totalIncome: totalIncome,
      expenseBreakdown: expenseBreakdown,
      totalExpense: totalExpense,
      net: totalIncome - totalExpense
    };
  }

  function findLeague(state, leagueId) {
    if (!state || !state.leagues) return null;
    for (var i = 0; i < state.leagues.length; i++) {
      if (state.leagues[i].id === leagueId) return state.leagues[i];
    }
    return null;
  }

  function roundMarketNumber(num) {
    if (num >= 20000000) return Math.round(num / 500000) * 500000;
    if (num >= 5000000) return Math.round(num / 250000) * 250000;
    if (num >= 1000000) return Math.round(num / 100000) * 100000;
    if (num >= 250000) return Math.round(num / 25000) * 25000;
    return Math.round(num / 10000) * 10000;
  }

  function roundWage(num) {
    if (num >= 50000) return Math.round(num / 1000) * 1000;
    if (num >= 10000) return Math.round(num / 500) * 500;
    return Math.round(num / 250) * 250;
  }

  /* Kısa Türkçe Euro biçimlendirme (€12,5M, €450B, €18.500) */
  function formatMoney(val) {
    var sign = val < 0 ? '-' : '';
    var abs = Math.abs(Math.round(val || 0));
    if (abs >= 1000000) {
      var m = abs / 1000000;
      var str = m >= 100 ? m.toFixed(0) : m >= 10 ? m.toFixed(1) : m.toFixed(2);
      return sign + '€' + str.replace('.', ',') + 'M';
    }
    if (abs >= 100000) {
      return sign + '€' + Math.round(abs / 1000) + 'B';
    }
    return sign + '€' + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatMoneyFull(val) {
    var sign = val < 0 ? '-' : '';
    var abs = Math.abs(Math.round(val || 0));
    return sign + '€' + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  FA26.Economy = {
    getRemainingContractYears: getRemainingContractYears,
    calculateMarketValue: calculateMarketValue,
    getAskingTransferFee: getAskingTransferFee,
    calculateFairWage: calculateFairWage,
    initClubFinances: initClubFinances,
    refreshClubBudgetSeasonal: refreshClubBudgetSeasonal,
    getLeagueBudgetBounds: getLeagueBudgetBounds,
    computeTargetTransferBudget: computeTargetTransferBudget,
    getAgencyWeeklyFinances: getAgencyWeeklyFinances,
    roundMarketNumber: roundMarketNumber,
    roundWage: roundWage,
    formatMoney: formatMoney,
    formatMoneyFull: formatMoneyFull
  };
})(window);
