/* Football Agent 2026 — Kulüp Hisse Borsası, Finansal Yatırımlar & Kulüp Başkanlığı Motoru */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* Kulübün Gerçekçi Kurumsal Değerlemesi -> %1 Hisse Fiyatı (EUR)
   * 2. Lig kulübü ~€4M-€10M (%1 = €40B-€100B, %51 devralma ~€2.1M-€5.1M)
   * Orta sıra Süper Lig ~€14M-€32M (%51 ~€7.5M-€16M)
   * Avrupa Devi ~€110M-€260M (%51 ~€56M-€132M)
   */
  function calculateClubValuation(club, state) {
    var squadVal = 0;
    for (var i = 0; i < club.rosterIds.length; i++) {
      var p = state.players[club.rosterIds[i]];
      if (p) squadVal += (p.value || 0);
    }

    var league = findLeague(state, club.leagueId);
    var tierMult = (league && league.tier === 2) ? 0.52 : 1.0;
    var prestigeFactor = league ? (0.45 + (league.prestige / 100) * 0.72) : 0.85;

    var stadiumVal = (club.stadiumCapacity || 18000) * (league && league.tier === 2 ? 120 : 280);
    var brandVal = Math.pow(Math.max(0, (club.reputation - 52) / 45), 2.55) * 165000000 * tierMult;
    var facBonus = 0;
    if (club.facilities) {
      facBonus = ((club.facilities.stadium - 1) * 1800000) +
                 ((club.facilities.training - 1) * 1200000) +
                 ((club.facilities.academy - 1) * 1200000);
    }

    var totalVal = (squadVal * 0.36 + stadiumVal + brandVal + facBonus) * prestigeFactor;
    return clamp(Math.round(totalVal), 2800000, 320000000);
  }

  function calculateSharePrice(club, state) {
    var totalVal = calculateClubValuation(club, state);
    var share = Math.round(totalVal / 100);
    return Math.max(25000, Math.round(share / 500) * 500);
  }

  /* Dünya Oluşturma / Göç Sırasında Hisse Piyasasını Başlat */
  function initStockMarket(state, rng) {
    if (!state.stocks) state.stocks = {};
    var cKeys = Object.keys(state.clubs);
    for (var i = 0; i < cKeys.length; i++) {
      var cid = cKeys[i];
      var club = state.clubs[cid];
      if (!club.facilities) {
        club.facilities = { stadium: 1, training: 1, academy: 1 };
      }
      if (!state.stocks[cid]) {
        var basePrice = calculateSharePrice(club, state);
        /* Canvas 2D grafikte 1. haftadan itibaren temiz fiyat eğrisi görünmesi için 10 haftalık geçmiş */
        var hist = [];
        var pCur = Math.round(basePrice * (0.93 + rng.float(0, 0.14)));
        for (var h = 0; h < 9; h++) {
          hist.push(Math.max(20000, Math.round(pCur / 500) * 500));
          pCur = pCur * (1 + rng.gaussian(0.002, 0.022));
        }
        hist.push(basePrice);
        state.stocks[cid] = {
          price: basePrice,
          prevPrice: hist[hist.length - 2],
          sharesOwned: 0,
          avgBuyPrice: 0,
          history: hist
        };
      }
    }
  }

  /* HAFTALIK BORSA FİYAT GÜNCELLEMESİ + TEMETTÜ & KULÜP BAŞKANLIĞI GELİRLERİ */
  function updateMarketWeekly(state, rng) {
    if (!state.stocks) initStockMarket(state, rng);

    var totalDividends = 0;
    var totalClubOwnerRev = 0;
    var tableRankMap = {};
    var tableFormMap = {};

    for (var l = 0; l < state.leagues.length; l++) {
      var lg = state.leagues[l];
      for (var r = 0; r < lg.table.length; r++) {
        var row = lg.table[r];
        tableRankMap[row.clubId] = { rank: r + 1, total: lg.table.length, tier: lg.tier };
        tableFormMap[row.clubId] = row.form && row.form.length ? row.form[row.form.length - 1] : null;
      }
    }

    var cKeys = Object.keys(state.clubs);
    for (var i = 0; i < cKeys.length; i++) {
      var cid = cKeys[i];
      var club = state.clubs[cid];
      var st = state.stocks[cid];
      if (!st) continue;

      var intrinsic = calculateSharePrice(club, state);
      var lastRes = tableFormMap[cid];
      var rankInfo = tableRankMap[cid];

      /* Maç sonucu momentumu + lig sırası beklenti sapması + mean reversion */
      var shock = rng.gaussian(0, 0.022);
      if (lastRes === 'W') shock += 0.026;
      else if (lastRes === 'L') shock -= 0.024;
      else if (lastRes === 'D') shock += 0.003;

      if (rankInfo && state.week >= 4) {
        var rankRatio = 1 - ((rankInfo.rank - 1) / Math.max(1, rankInfo.total - 1));
        shock += (rankRatio - 0.5) * 0.015;
      }

      /* İçsel değere yumuşak çekim (aşırı balon/çöküş önleyici) */
      var pull = ((intrinsic - st.price) / Math.max(1, intrinsic)) * 0.18;
      var newPrice = Math.round((st.price * (1 + clamp(shock + pull, -0.09, 0.11))) / 500) * 500;
      newPrice = clamp(newPrice, 18000, 4200000);

      st.prevPrice = st.price;
      st.price = newPrice;
      st.history.push(newPrice);
      if (st.history.length > 26) st.history.shift();

      /* Hissedar Temettüsü (haftalık ~%0.38 hisse değeri) */
      if (st.sharesOwned > 0) {
        var div = Math.round(st.sharesOwned * st.price * 0.0038);
        totalDividends += div;
      }

      /* Kulüp Başkanlığı Stadyum & Kulüp Geliri */
      if (club.ownedByUser) {
        var stLvl = (club.facilities && club.facilities.stadium) || 1;
        var stConf = FA26.Data.CLUB_FACILITIES.stadium.levels[clamp(stLvl, 1, 5) - 1];
        var leagueObj = findLeague(state, club.leagueId);
        var tierScale = leagueObj && leagueObj.tier === 2 ? 0.65 : 1.0;
        var ownerRev = Math.round(stConf.weeklyRevenue * tierScale);
        totalClubOwnerRev += ownerRev;
        /* Aynı zamanda kulübün kendi transfer bütçesi de stadyum geliriyle güçlenir (lig FFP tavanına saygılı) */
        var lgBounds = FA26.Economy.getLeagueBudgetBounds ? FA26.Economy.getLeagueBudgetBounds(leagueObj) : { max: 160000000 };
        club.transferBudget = Math.min(lgBounds.max, club.transferBudget + Math.round(ownerRev * 0.65));
      }
    }

    return {
      stockDividends: totalDividends,
      clubOwnerRevenue: totalClubOwnerRev
    };
  }

  /* HİSSE AL / SAT */
  function buyClubShares(state, clubId, pctAmount) {
    var club = state.clubs[clubId];
    var st = state.stocks && state.stocks[clubId];
    if (!club || !st) return { ok: false, message: 'Kulüp hissesi bulunamadı.' };

    var qty = clamp(Math.round(pctAmount || 1), 1, 100 - st.sharesOwned);
    if (qty <= 0) return { ok: false, message: 'Bu kulübün zaten %100 hissesine sahipsin.' };

    var totalCost = qty * st.price;
    if (state.agency.cash < totalCost) {
      return { ok: false, message: 'Yetersiz nakit! Gereken: ' + FA26.Economy.formatMoney(totalCost) };
    }

    var prevCost = st.sharesOwned * (st.avgBuyPrice || st.price);
    st.sharesOwned += qty;
    st.avgBuyPrice = Math.round((prevCost + totalCost) / st.sharesOwned);
    state.agency.cash -= totalCost;

    /* Kulüp güveni yalnızca yeni net hisse zirvesinde artar (al-sat güven farmı engellenir) */
    var prevMax = st.maxSharesTrustAwarded || 0;
    if (st.sharesOwned > prevMax) {
      var netNew = st.sharesOwned - prevMax;
      st.maxSharesTrustAwarded = st.sharesOwned;
      if (FA26.Events) {
        FA26.Events.adjustClubTrust(state, clubId, Math.min(6, Math.ceil(netNew / 3)));
      }
    }

    return {
      ok: true,
      message: club.name + ' kulübünden %' + qty + ' hisse alındı (-' + FA26.Economy.formatMoney(totalCost) + ').'
    };
  }

  function sellClubShares(state, clubId, pctAmount) {
    var club = state.clubs[clubId];
    var st = state.stocks && state.stocks[clubId];
    if (!club || !st) return { ok: false, message: 'Kulüp hissesi bulunamadı.' };

    var minHold = club.ownedByUser ? 51 : 0;
    var maxSell = Math.max(0, st.sharesOwned - minHold);
    if (maxSell <= 0) {
      return {
        ok: false,
        message: club.ownedByUser
          ? 'Başkanı olduğun kulüpte %51 çoğunluk hissesinin altına inemezsin.'
          : 'Satılacak hissen bulunmuyor.'
      };
    }

    var qty = clamp(Math.round(pctAmount || 1), 1, maxSell);
    var gross = qty * st.price;
    var brokerageFee = Math.round(gross * 0.015); /* %1.5 borsa satış komisyonu / makas */
    var proceeds = Math.max(0, gross - brokerageFee);
    st.sharesOwned -= qty;
    if (st.sharesOwned === 0) st.avgBuyPrice = 0;
    state.agency.cash += proceeds;

    if (FA26.Events && !club.ownedByUser) {
      FA26.Events.adjustClubTrust(state, clubId, -Math.min(5, Math.ceil(qty / 4)));
    }

    return {
      ok: true,
      message: club.name + ' %' + qty + ' hissesi satıldı (+' + FA26.Economy.formatMoney(proceeds) + ', %1,5 borsa komisyonu düşüldü).'
    };
  }

  /* KULÜP BAŞKANLIĞI DEVRALMA (%51+ Hisse + İtibar Şartı) */
  function getTakeoverStatus(state, clubId) {
    var club = state.clubs[clubId];
    var st = state.stocks && state.stocks[clubId];
    if (!club || !st) return { eligible: false, owned: false, reqRep: 99, shares: 0 };

    var reqRep = clamp(club.reputation - 26, 25, 85);
    var hasShares = st.sharesOwned >= 51;
    var hasRep = state.agency.reputation >= reqRep;
    return {
      owned: !!club.ownedByUser,
      shares: st.sharesOwned,
      reqRep: reqRep,
      hasShares: hasShares,
      hasRep: hasRep,
      eligible: !club.ownedByUser && hasShares && hasRep
    };
  }

  function takeoverClub(state, clubId) {
    var club = state.clubs[clubId];
    var status = getTakeoverStatus(state, clubId);
    if (!club) return { ok: false, message: 'Kulüp bulunamadı.' };
    if (status.owned) return { ok: false, message: 'Bu kulübün zaten başkanısın!' };
    if (!status.hasShares) return { ok: false, message: 'Kulübü devralmak için en az %51 hisse toplamalısın (Mevcut: %' + status.shares + ').' };
    if (!status.hasRep) return { ok: false, message: 'Kulüp başkanlığı için en az ' + status.reqRep + ' Ajans İtibarı gerekiyor!' };

    club.ownedByUser = true;
    if (!club.facilities) club.facilities = { stadium: 1, training: 1, academy: 1 };
    if (!state.agency.ownedClubIds) state.agency.ownedClubIds = [];
    if (state.agency.ownedClubIds.indexOf(clubId) === -1) {
      state.agency.ownedClubIds.push(clubId);
    }
    if (FA26.Events) {
      state.clubTrust[clubId] = 100;
    }
    state.agency.reputation = clamp(Number((state.agency.reputation + 5).toFixed(1)), 1, 100);

    var mgrName = state.agency.managerName || 'Deniz Kaya';
    if (FA26.Simulation && FA26.Simulation.pushNews) {
      FA26.Simulation.pushNews(
        state,
        'general',
        'TARİHİ DEVRALMA: ' + mgrName + ' (' + state.agency.name + '), ' + club.name + ' Başkanı Oldu!',
        mgrName + ' liderliğindeki ' + state.agency.name + ', %' + status.shares + ' hisse çoğunluğuyla ' + club.name + ' yönetimini devraldı. Stadyum, Antrenman Tesisleri ve Genç Yetenek Akademisi artık kontrolünde!',
        null,
        club.id
      );
    }

    return { ok: true, message: 'Tebrikler ' + mgrName + '! ' + club.name + ' Kulüp Başkanı oldun!' };
  }

  /* KULÜP BAŞKANLIĞI TESİS YÜKSELTMELERİ (Stadyum / Antrenman / Akademi) */
  function upgradeClubFacility(state, clubId, facilityKey) {
    var club = state.clubs[clubId];
    var def = FA26.Data.CLUB_FACILITIES[facilityKey];
    if (!club || !club.ownedByUser || !def) {
      return { ok: false, message: 'Yalnızca başkanı olduğun kulüplerde tesis yükseltebilirsin.' };
    }
    if (!club.facilities) club.facilities = { stadium: 1, training: 1, academy: 1 };
    var cur = club.facilities[facilityKey] || 1;
    if (cur >= 5) return { ok: false, message: def.name + ' zaten maksimum seviyede!' };

    var nextConf = def.levels[cur];
    if (state.agency.cash < nextConf.cost) {
      return { ok: false, message: 'Yetersiz nakit! Gereken: ' + FA26.Economy.formatMoney(nextConf.cost) };
    }

    state.agency.cash -= nextConf.cost;
    club.facilities[facilityKey] = cur + 1;

    if (facilityKey === 'stadium' && nextConf.capAdd) {
      club.stadiumCapacity += nextConf.capAdd;
    }
    club.reputation = clamp(club.reputation + 1, 55, 98);
    state.agency.reputation = clamp(Number((state.agency.reputation + 1.5).toFixed(1)), 1, 100);

    if (FA26.Simulation && FA26.Simulation.pushNews) {
      var presName = state.agency.managerName || state.agency.name;
      FA26.Simulation.pushNews(
        state,
        'general',
        club.name + ': ' + def.name + ' Seviye ' + (cur + 1) + '!',
        'Başkan ' + presName + ' onayıyla "' + nextConf.title + '" tamamlandı. ' + def.desc,
        null,
        club.id
      );
    }

    return { ok: true, message: club.shortName + ' — ' + def.name + ' Seviye ' + (cur + 1) + ' yükseltildi!' };
  }

  function setOwnedClubTactic(state, clubId, tactic) {
    var club = state.clubs[clubId];
    if (!club || !club.ownedByUser || !FA26.Data.TACTICS[tactic]) return false;
    club.tactic = tactic;
    return true;
  }

  function injectClubBudget(state, clubId, amount) {
    var club = state.clubs[clubId];
    var amt = Math.round(amount || 0);
    if (!club || !club.ownedByUser || amt <= 0) return { ok: false, message: 'Geçersiz bütçe aktarımı.' };
    if (state.agency.cash < amt) return { ok: false, message: 'Ajans nakdi yetersiz.' };
    var lgObj = findLeague(state, club.leagueId);
    var maxCap = (FA26.Economy && FA26.Economy.getLeagueBudgetBounds) ? FA26.Economy.getLeagueBudgetBounds(lgObj).max : 160000000;
    if (club.transferBudget >= maxCap) {
      return { ok: false, message: 'Kulüp bu ligin FFP bütçe tavanına (' + FA26.Economy.formatMoney(maxCap) + ') ulaştı.' };
    }
    var actualAmt = Math.min(amt, maxCap - club.transferBudget);
    state.agency.cash -= actualAmt;
    club.transferBudget += actualAmt;
    return { ok: true, message: club.name + ' transfer bütçesine +' + FA26.Economy.formatMoney(actualAmt) + ' aktarıldı!' };
  }

  /* FİNANSAL YATIRIMLAR (Gayrimenkul, Yayın Hakları, Akademi Sponsorluğu, Spor Teknolojisi Fonu) */
  function ensureInvestmentsMap(state) {
    if (!state.agency.investments) state.agency.investments = {};
    for (var i = 0; i < FA26.Data.INVESTMENTS.length; i++) {
      var inv = FA26.Data.INVESTMENTS[i];
      if (!state.agency.investments[inv.id]) {
        state.agency.investments[inv.id] = { invested: 0, currentValue: 0, totalDividends: 0, lastYieldPct: 0 };
      }
    }
    return state.agency.investments;
  }

  function investInVehicle(state, invId, amount) {
    var def = findInvestmentDef(invId);
    if (!def) return { ok: false, message: 'Yatırım aracı bulunamadı.' };
    var amt = Math.round(amount || 0);
    if (amt < def.minInvest) {
      return { ok: false, message: 'Minimum yatırım tutarı ' + FA26.Economy.formatMoney(def.minInvest) + '.' };
    }
    if (state.agency.cash < amt) {
      return { ok: false, message: 'Ajans nakdin yetersiz.' };
    }

    var map = ensureInvestmentsMap(state);
    var pos = map[invId];
    state.agency.cash -= amt;
    pos.invested += amt;
    pos.currentValue += amt;
    return { ok: true, message: def.name + ' için ' + FA26.Economy.formatMoney(amt) + ' yatırım yapıldı!' };
  }

  function withdrawFromVehicle(state, invId) {
    var def = findInvestmentDef(invId);
    var map = ensureInvestmentsMap(state);
    var pos = map[invId];
    if (!def || !pos || pos.currentValue <= 0) {
      return { ok: false, message: 'Bu araçta çekilecek bakiye yok.' };
    }
    var payout = Math.round(pos.currentValue);
    var pnl = payout - pos.invested;
    state.agency.cash += payout;
    pos.invested = 0;
    pos.currentValue = 0;
    pos.lastYieldPct = 0;
    return {
      ok: true,
      message: def.name + ' bozduruldu: +' + FA26.Economy.formatMoney(payout) + ' (Kâr/Zarar: ' + (pnl >= 0 ? '+' : '') + FA26.Economy.formatMoney(pnl) + ')'
    };
  }

  function processWeeklyInvestments(state, rng) {
    var map = ensureInvestmentsMap(state);
    var finLvl = (state.agency.upgrades && state.agency.upgrades.finance) || 1;
    var finConf = FA26.Data.UPGRADES.finance.levels[clamp(finLvl, 1, 5) - 1];
    var totalCashYield = 0;

    for (var i = 0; i < FA26.Data.INVESTMENTS.length; i++) {
      var def = FA26.Data.INVESTMENTS[i];
      var pos = map[def.id];
      if (!pos || pos.currentValue <= 0) continue;

      /* Finans Danışmanı: pozitif getiriyi büyütür, negatif dalgalanmayı kalkanla azaltır */
      var shock = rng.gaussian(def.capitalDrift, def.weeklyVol);
      if (shock < 0) shock *= (1 - finConf.riskShield);
      else shock *= finConf.returnBoost;

      pos.currentValue = Math.max(Math.round(pos.invested * 0.25), Math.round(pos.currentValue * (1 + shock)));
      pos.lastYieldPct = Number((shock * 100).toFixed(2));

      /* Haftalık nakit kira / temettü geliri */
      var divRate = def.weeklyYieldMean * finConf.returnBoost;
      var cashDiv = Math.round(pos.currentValue * divRate);
      pos.totalDividends += cashDiv;
      totalCashYield += cashDiv;
    }

    return totalCashYield;
  }

  function getFinanceAdvisorInsight(state) {
    var finLvl = (state.agency.upgrades && state.agency.upgrades.finance) || 1;
    var finConf = FA26.Data.UPGRADES.finance.levels[clamp(finLvl, 1, 5) - 1];
    var map = ensureInvestmentsMap(state);
    var highRiskVal = (map.sportstech_fund ? map.sportstech_fund.currentValue : 0);
    var totalVal = 0;
    Object.keys(map).forEach(function (k) { totalVal += map[k].currentValue || 0; });

    if (finLvl === 1) {
      return {
        tone: 'gold',
        title: 'Finans Danışmanı Seviye 1 (Temel)',
        text: 'Yüksek riskli Spor Teknolojisi Fonunda kayıp kalkanın yok (%0). Danışman seviyesini yükseltirsen yatırım getirisi %50\'ye kadar artar ve risk kalkanı devreye girer.'
      };
    }
    if (highRiskVal > totalVal * 0.6 && highRiskVal > 0) {
      return {
        tone: 'crimson',
        title: 'Risk Uyarısı (' + finConf.title + ')',
        text: 'Portföyünün %60\'ından fazlası yüksek volatiliteli Spor Teknolojisi Fonunda! Kalkanın (-%' + Math.round(finConf.riskShield * 100) + ' kayıp azaltma) aktif ancak Gayrimenkul veya Yayın Hakları ile dengelemen önerilir.'
      };
    }
    return {
      tone: 'emerald',
      title: 'Portföy Analizi (' + finConf.title + ')',
      text: 'Aktif getiri çarpanı: ' + finConf.returnBoost.toFixed(2) + 'x · Risk kalkanı: %' + Math.round(finConf.riskShield * 100) + '. Düşük değerli 2. Lig kulüp hisseleri yükselme döneminde yüksek getiri potansiyeli taşıyor!'
    };
  }

  function getPortfolioTotals(state) {
    var map = ensureInvestmentsMap(state);
    var invValue = 0;
    var invCost = 0;
    Object.keys(map).forEach(function (k) {
      invValue += map[k].currentValue || 0;
      invCost += map[k].invested || 0;
    });

    var stockValue = 0;
    var stockCost = 0;
    var stockCount = 0;
    if (state.stocks) {
      Object.keys(state.stocks).forEach(function (cid) {
        var st = state.stocks[cid];
        if (st && st.sharesOwned > 0) {
          stockCount++;
          stockValue += st.sharesOwned * st.price;
          stockCost += st.sharesOwned * (st.avgBuyPrice || st.price);
        }
      });
    }

    return {
      invValue: invValue,
      invCost: invCost,
      stockValue: stockValue,
      stockCost: stockCost,
      stockCount: stockCount,
      totalAssets: invValue + stockValue
    };
  }

  function findLeague(state, leagueId) {
    if (!state || !state.leagues) return null;
    for (var i = 0; i < state.leagues.length; i++) {
      if (state.leagues[i].id === leagueId) return state.leagues[i];
    }
    return null;
  }

  function findInvestmentDef(invId) {
    for (var i = 0; i < FA26.Data.INVESTMENTS.length; i++) {
      if (FA26.Data.INVESTMENTS[i].id === invId) return FA26.Data.INVESTMENTS[i];
    }
    return null;
  }

  FA26.Investments = {
    calculateClubValuation: calculateClubValuation,
    calculateSharePrice: calculateSharePrice,
    initStockMarket: initStockMarket,
    updateMarketWeekly: updateMarketWeekly,
    buyClubShares: buyClubShares,
    sellClubShares: sellClubShares,
    getTakeoverStatus: getTakeoverStatus,
    takeoverClub: takeoverClub,
    upgradeClubFacility: upgradeClubFacility,
    setOwnedClubTactic: setOwnedClubTactic,
    injectClubBudget: injectClubBudget,
    ensureInvestmentsMap: ensureInvestmentsMap,
    investInVehicle: investInVehicle,
    withdrawFromVehicle: withdrawFromVehicle,
    processWeeklyInvestments: processWeeklyInvestments,
    getFinanceAdvisorInsight: getFinanceAdvisorInsight,
    getPortfolioTotals: getPortfolioTotals
  };
})(window);
