/* Football Agent 2026 — Haftalık Simülasyon, Oynama Süresi Gelişimi, Pazarlık & Sezon Motoru */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});

  var MONTHS_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  var _negSeq = 100;
  var _newsSeq = 100;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function getRng(state) {
    return FA26.RNG.create(state.rngState || state.seed || 2026);
  }

  function saveRng(state, rng) {
    state.rngState = rng.getState();
  }

  /* 36 Haftalık Gerçekçi Futbol Takvimi Tarihi (Ağustos -> Haziran) */
  function getWeekDateLabel(season, week) {
    var startDate = new Date(season, 7, 14); /* 14 Ağustos */
    var daysOffset = (week - 1) * 8;
    var d = new Date(startDate.getTime() + daysOffset * 86400000);
    return d.getDate() + ' ' + MONTHS_TR[d.getMonth()] + ' ' + d.getFullYear();
  }

  /* Transfer Penceresi Durumu: Hafta 1-6 Yaz, Hafta 19-22 Kış */
  function getTransferWindowStatus(week) {
    if (week >= 1 && week <= 6) {
      return { open: true, phase: 'summer', label: 'YAZ TRANSFERİ AÇIK', css: 'open' };
    }
    if (week >= 19 && week <= 22) {
      return { open: true, phase: 'winter', label: 'KIŞ TRANSFERİ AÇIK', css: 'open' };
    }
    if (week >= 35) {
      return { open: false, phase: 'end', label: 'SEZON SONU', css: 'end' };
    }
    return { open: false, phase: 'closed', label: 'TRANSFER KAPALI', css: 'closed' };
  }

  function pushNews(state, category, title, body, playerId, clubId) {
    state.news.unshift({
      id: 'n_' + state.season + '_' + state.week + '_' + (_newsSeq++),
      season: state.season,
      week: state.week,
      category: category || 'general',
      title: title,
      body: body,
      playerId: playerId || null,
      clubId: clubId || null,
      unread: true
    });
    if (state.news.length > 85) {
      state.news.length = 85;
    }
  }

  function getMaxClients(state) {
    var lvl = clamp(state.agency.upgrades.office || 1, 1, 5);
    return FA26.Data.UPGRADES.office.levels[lvl - 1].maxClients;
  }

  function getMaxScoutPoints(state) {
    var lvl = clamp(state.agency.upgrades.scouting || 1, 1, 5);
    return FA26.Data.UPGRADES.scouting.levels[lvl - 1].scoutPoints;
  }

  /* Oyuncunun Bir Kulüpteki Tahmini Oynama Rolü (Basamak Kulüp Stratejisi) */
  function estimateClubRole(player, club, state) {
    if (!club) return { code: 'bench', label: 'Kulüpsüz', tone: 'muted', note: 'Serbest oyuncu' };
    var samePosOvrs = [];
    for (var i = 0; i < club.rosterIds.length; i++) {
      var other = state.players[club.rosterIds[i]];
      if (!other || other.id === player.id) continue;
      if (other.pos === player.pos) samePosOvrs.push(other.ovr);
    }
    samePosOvrs.sort(function (a, b) { return b - a; });
    var topRival = samePosOvrs.length ? samePosOvrs[0] : (club.reputation - 10);
    var secondRival = samePosOvrs.length > 1 ? samePosOvrs[1] : (topRival - 6);

    if (player.ovr >= topRival - 1) {
      return {
        code: 'starter',
        label: 'İlk 11 Vazgeçilmezi',
        tone: 'emerald',
        note: 'Düzenli ilk 11 oynar — genç gelişimi maksimum hızda ilerler!'
      };
    }
    if (player.ovr >= secondRival - 1 && player.ovr >= topRival - 5) {
      return {
        code: 'rotation',
        label: 'Rotasyon Oyuncusu',
        tone: 'gold',
        note: 'Maçların bir kısmında şans bulur — orta hızda gelişim.'
      };
    }
    return {
      code: 'bench',
      label: 'Yedek Kulübesi Riski',
      tone: 'crimson',
      note: 'Bu kulüpte forma şansı çok az — genç oyuncu ise gelişimi durabilir!'
    };
  }

  /* HAFTA İLERLETME ANA DÖNGÜSÜ */
  function advanceWeek(state) {
    var rng = getRng(state);
    var currentWeek = state.week;
    var winStatus = getTransferWindowStatus(currentWeek);

    /* 1. Bu haftanın oynanmamış tüm lig maçlarını simüle et */
    var clientHighlights = [];
    for (var l = 0; l < state.leagues.length; l++) {
      var lg = state.leagues[l];
      for (var f = 0; f < lg.fixtures.length; f++) {
        var fix = lg.fixtures[f];
        if (fix.week === currentWeek && !fix.played) {
          var res = FA26.MatchEngine.simulateMatch(fix, state, rng, false);
          FA26.MatchEngine.applyMatchResult(fix, res, state);

          /* Ajans oyuncularının parlayan maçlarını yakala */
          var combined = res.homeLineup.concat(res.awayLineup);
          for (var c = 0; c < combined.length; c++) {
            var entry = combined[c];
            if (state.agency.clientIds.indexOf(entry.id) !== -1) {
              if (entry.goals >= 2 || entry.rating >= 8.3) {
                clientHighlights.push({ entry: entry, fix: fix });
              }
            }
          }
        }
      }
    }

    for (var h = 0; h < clientHighlights.length; h++) {
      var hi = clientHighlights[h];
      var hPl = state.players[hi.entry.id];
      var hHome = state.clubs[hi.fix.homeId];
      var hAway = state.clubs[hi.fix.awayId];
      pushNews(
        state,
        'performance',
        hPl.name + ' Haftaya Damga Vurdu (' + hi.entry.rating.toFixed(1) + ')',
        hHome.shortName + ' ' + hi.fix.homeGoals + '-' + hi.fix.awayGoals + ' ' + hAway.shortName +
        ' maçında ' + hi.entry.goals + ' gol, ' + hi.entry.assists + ' asist ile yıldızlaştı.',
        hPl.id,
        hPl.clubId
      );
      state.agency.reputation = clamp(state.agency.reputation + 0.35, 1, 100);
    }

    /* 2. Oynama Süresine Bağlı Gelişim, Sakatlık İyileşmesi & Piyasa Değeri Güncellemesi */
    processWeeklyDevelopment(state, rng);

    /* 3. Pazarlık Sürelerini Kontrol Et ve Yeni Gelen Teklifler Üret */
    processNegotiationsWeekly(state, rng, winStatus);

    /* 4. Transfer Penceresi Açıksa Yapay Zeka Kulüp Transferleri */
    if (winStatus.open) {
      runAITransfers(state, rng);
    }

    /* 5. Borsa, Finansal Yatırımlar & Ajans Haftalık Nakit Akışı */
    var mktRev = FA26.Investments ? FA26.Investments.updateMarketWeekly(state, rng) : { stockDividends: 0, clubOwnerRevenue: 0 };
    var invCashYield = FA26.Investments ? FA26.Investments.processWeeklyInvestments(state, rng) : 0;

    var fin = FA26.Economy.getAgencyWeeklyFinances(state);
    var actualIncome = fin.clientWageCut + fin.mediaEndorsement + invCashYield + mktRev.stockDividends + mktRev.clubOwnerRevenue;
    var actualNet = actualIncome - fin.totalExpense;

    state.agency.cash = Math.round(state.agency.cash + actualNet);
    state.agency.financeHistory.push({
      season: state.season,
      week: currentWeek,
      income: actualIncome,
      expense: fin.totalExpense,
      net: actualNet,
      cash: state.agency.cash
    });
    if (state.agency.financeHistory.length > 26) {
      state.agency.financeHistory.shift();
    }

    /* Ofis itibar bonusu (sezon içi küçük artış) */
    var officeLvl = state.agency.upgrades.office || 1;
    var repBonus = FA26.Data.UPGRADES.office.levels[officeLvl - 1].repBonus;
    if (repBonus > 0 && currentWeek % 4 === 0) {
      state.agency.reputation = clamp(Number((state.agency.reputation + repBonus * 0.25).toFixed(1)), 1, 100);
    }

    /* 6. Gözlemci Puanı Yenileme & Otomatik Wonderkid Keşfi */
    state.agency.scoutPoints = getMaxScoutPoints(state);
    autoRevealScoutPool(state, rng);

    /* 7. Haftayı İlerlet veya Sezon Geçişi Yap */
    state.week += 1;

    /* Haftalık 1-2 yüksek etkili Kriz Kartı üret */
    if (FA26.Events && state.week <= 36) {
      FA26.Events.generateWeeklyCrises(state, rng, false);
    }

    if (state.week === 19) {
      pushNews(
        state,
        'transfer',
        'Kış Transfer Dönemi Başladı!',
        'Hafta 19-22 arasında transfer masası yeniden açıldı. Son 6 ayına giren oyuncular için bonservisler sert düştü!',
        null, null
      );
    } else if (state.week === 7 || state.week === 23) {
      pushNews(
        state,
        'transfer',
        'Transfer Penceresi Kapandı',
        'Kulüpler kadrolarını bildirdi. Serbest oyuncularla imza ve mevcut sözleşme yenileme görüşmeleri devam edebilir.',
        null, null
      );
    }

    var seasonTransitioned = false;
    if (state.week > 36) {
      processSeasonTransition(state, rng);
      seasonTransitioned = true;
    }

    saveRng(state, rng);
    return {
      seasonTransitioned: seasonTransitioned,
      weeklyNet: actualNet
    };
  }

  /* OYNAMA SÜRESİNE BAĞLI GELİŞİM / GERİLEME MOTORU */
  function processWeeklyDevelopment(state, rng) {
    var medLvl = state.agency.upgrades.medical || 1;
    var medConf = FA26.Data.UPGRADES.medical.levels[medLvl - 1];
    var mediaLvl = state.agency.upgrades.media || 1;
    var mediaConf = FA26.Data.UPGRADES.media.levels[mediaLvl - 1];
    var pKeys = Object.keys(state.players);

    for (var i = 0; i < pKeys.length; i++) {
      var p = state.players[pKeys[i]];
      var isClient = state.agency.clientIds.indexOf(p.id) !== -1;

      /* Sakatlık iyileşmesi */
      if (p.injuryWeeks > 0) {
        p.injuryWeeks = Math.max(0, p.injuryWeeks - 1);
        if (isClient && medLvl >= 3 && p.injuryWeeks > 0 && rng.chance(0.28)) {
          p.injuryWeeks = Math.max(0, p.injuryWeeks - 1);
        }
        if (p.injuryWeeks === 0 && isClient) {
          pushNews(state, 'injury', p.name + ' Sakatlıktan Döndü', 'Sağlık ekibinden onay aldı, yeniden maç kadrosunda.', p.id, p.clubId);
        }
      }

      /* Genel kondisyon yenilenmesi (+ Kulüp Antrenman Tesisi desteği) */
      var playerClub = p.clubId ? state.clubs[p.clubId] : null;
      var trainLvl = (playerClub && playerClub.facilities && playerClub.facilities.training) || 1;
      var trainConf = FA26.Data.CLUB_FACILITIES ? FA26.Data.CLUB_FACILITIES.training.levels[clamp(trainLvl, 1, 5) - 1] : { devMult: 1, fitRecover: 0 };
      p.fitness = clamp(p.fitness + 8 + trainConf.fitRecover, 55, 100);

      if (p.happiness == null) p.happiness = p.morale != null ? p.morale : 70;
      if (p.loyalty == null) p.loyalty = 70;

      var hasHardworking = p.traits && p.traits.indexOf('hardworking') !== -1;
      var hasMediaFragile = p.traits && p.traits.indexOf('media_fragile') !== -1;

      /* Gelişim / Gerileme Hesabı (Oynama Süresi + Mutluluk + Antrenman Tesisi) */
      var delta = 0;
      if (p.injuryWeeks === 0) {
        if (p.age <= 23 && p.ovr < p.pot) {
          var gap = p.pot - p.ovr;
          var baseRate = 0.055 + Math.min(0.09, gap * 0.0065);
          if (p.roleStatus === 'starter') {
            delta = baseRate * 1.45;
            if (p.stats.ratedMatches > 0 && (p.stats.ratingSum / p.stats.ratedMatches) >= 7.1) {
              delta *= 1.25;
            }
          } else if (p.roleStatus === 'rotation') {
            delta = baseRate * 0.52;
          } else {
            /* YEDEK KULÜBESİNDE GELİŞİM DURUR! */
            delta = p.clubId ? 0.005 : -0.01;
            if (p.clubId && p.age <= 22 && p.pot >= 78) {
              var moraleHit = hasMediaFragile ? 3.5 * (1 - (isClient ? mediaConf.moraleShield : 0)) : 1.8;
              p.happiness = clamp(Math.round(p.happiness - moraleHit), 15, 99);
              p.morale = p.happiness;
              if (isClient && state.week % 5 === 0) {
                var clName = playerClub ? playerClub.name : 'kulübünde';
                pushNews(
                  state,
                  'dev',
                  'Uyarı: ' + p.name + ' Yedekte Bekliyor!',
                  clName + ' kadrosunda düzenli forma şansı bulamadığı için gelişimi durdu ve mutluluğu düşüyor. Basamak kulüp veya kiralık düşün!',
                  p.id,
                  p.clubId
                );
              }
            }
          }

          /* Mutluluk & Antrenman Tesisi çarpanı */
          if (p.happiness >= 75) delta *= 1.12;
          else if (p.happiness < 42) delta *= 0.70;
          delta *= trainConf.devMult;

          if (hasHardworking) delta *= 1.28;
          if (isClient) delta *= medConf.devBoost;
        } else if (p.age >= 24 && p.age <= 29 && p.ovr < p.pot) {
          if (p.roleStatus === 'starter') {
            delta = 0.032 * (hasHardworking ? 1.25 : 1.0) * trainConf.devMult;
          }
        } else if (p.age >= 30) {
          var declineRate = 0.018 + (p.age - 30) * 0.014;
          if (hasHardworking) declineRate *= 0.72;
          if (p.roleStatus === 'starter' && p.form >= 72) declineRate *= 0.75;
          delta = -declineRate;
        }
      } else {
        if (p.age >= 31) delta = -0.04;
      }

      /* Sadakat çok düşükse ajans oyuncusu temsilciliği feshedebilir! */
      if (isClient && p.loyalty < 18 && rng.chance(0.24)) {
        var cIdxDrop = state.agency.clientIds.indexOf(p.id);
        if (cIdxDrop !== -1) {
          state.agency.clientIds.splice(cIdxDrop, 1);
          pushNews(
            state,
            'crisis',
            'AYRILIK ŞOKU: ' + p.name + ' Ajansından Ayrıldı!',
            'Sadakat puanı kritik eşiğin (' + p.loyalty + '/100) altına düştüğü için temsilcilik sözleşmesini tek taraflı feshetti.',
            p.id,
            p.clubId
          );
        }
      }

      p.morale = p.happiness;

      p.devProgress = Number((p.devProgress + delta).toFixed(3));

      if (p.devProgress >= 1.0 && p.ovr < p.pot) {
        p.devProgress -= 1.0;
        p.ovr = Math.min(p.pot, p.ovr + 1);
        p.seasonOvrDelta += 1;
        bumpPlayerAttributes(p, 1, rng);
        if (isClient) {
          pushNews(
            state,
            'dev',
            p.name + ' Gelişim Gösterdi! (OVR ' + p.ovr + ')',
            'Düzenli forma şansı meyvesini veriyor. ' + p.name + ' +1 OVR artışla ' + p.ovr + ' reytinge ulaştı!',
            p.id,
            p.clubId
          );
        }
      } else if (p.devProgress <= -1.0 && p.ovr > 50) {
        p.devProgress += 1.0;
        p.ovr -= 1;
        p.seasonOvrDelta -= 1;
        bumpPlayerAttributes(p, -1, rng);
      }

      /* Kriz/PR kaynaklı piyasa algısı haftalık yumuşak sönümleme (%6/hafta) */
      if (p.marketBuzz) {
        p.marketBuzz = Math.abs(p.marketBuzz) < 0.004 ? 0 : Number((p.marketBuzz * 0.94).toFixed(4));
      }

      /* Dinamik piyasa değerini haftalık tazele */
      p.value = FA26.Economy.calculateMarketValue(p, state);
    }
  }

  function bumpPlayerAttributes(player, dir, rng) {
    var def = FA26.Data.POSITIONS[player.pos] || FA26.Data.POSITIONS.CM;
    var keys = Object.keys(def.weights);
    keys.sort(function (a, b) { return def.weights[b] - def.weights[a]; });
    var count = dir > 0 ? 3 : 2;
    for (var i = 0; i < count; i++) {
      var k = i < 2 ? keys[i] : rng.pick(keys);
      player.attrs[k] = clamp(player.attrs[k] + dir, 25, 99);
    }
  }

  /* Gözlemci Ağı Otomatik Keşifleri */
  function autoRevealScoutPool(state, rng) {
    var lvl = state.agency.upgrades.scouting || 1;
    var count = FA26.Data.UPGRADES.scouting.levels[lvl - 1].autoReveal;
    var pKeys = Object.keys(state.players);
    var candidates = [];
    for (var i = 0; i < pKeys.length; i++) {
      var p = state.players[pKeys[i]];
      if (p.age <= 21 && p.scoutLevel < 2 && p.pot >= 80) {
        candidates.push(p);
      }
    }
    if (!candidates.length) return;

    for (var c = 0; c < count; c++) {
      var pick = rng.pick(candidates);
      if (!pick) continue;
      if (pick.scoutLevel < 2) {
        pick.scoutLevel = Math.min(2, pick.scoutLevel + 1);
        if (pick.scoutLevel === 2 && pick.pot >= 88) {
          var clLabel = pick.clubId && state.clubs[pick.clubId] ? state.clubs[pick.clubId].name : 'Serbest Havuz';
          pushNews(
            state,
            'wonderkid',
            'Gözlemci Raporu: Nadir Yetenek Keşfedildi!',
            pick.name + ' (' + pick.age + ' yaş, ' + FA26.Data.POSITIONS[pick.pos].code + ', ' + clLabel + ') — Tahmini Potansiyel ' + pick.pot + '!',
            pick.id,
            pick.clubId
          );
        }
      }
    }
  }

  /* Haftalık Pazarlık Zaman Aşımı & Gelen Teklif Üretimi */
  function processNegotiationsWeekly(state, rng, winStatus) {
    for (var i = state.negotiations.length - 1; i >= 0; i--) {
      var neg = state.negotiations[i];
      if (neg.status === 'open' && state.week > neg.expiresWeek) {
        neg.status = 'expired';
        neg.history.push({
          sender: 'system',
          text: 'Teklif süresi dolduğu için görüşme sona erdi.'
        });
      }
    }
    /* Eski kapalı pazarlıkları 16 adetle sınırla */
    var openOnes = [];
    var closedOnes = [];
    for (var j = 0; j < state.negotiations.length; j++) {
      if (state.negotiations[j].status === 'open') openOnes.push(state.negotiations[j]);
      else closedOnes.push(state.negotiations[j]);
    }
    state.negotiations = openOnes.concat(closedOnes.slice(0, 12));

    /* Ajans oyuncularına yeni kulüp teklifleri veya sözleşme yenileme talepleri üret */
    for (var c = 0; c < state.agency.clientIds.length; c++) {
      var p = state.players[state.agency.clientIds[c]];
      if (!p || p.injuryWeeks > 2) continue;

      /* Zaten açık teklifi varsa atla */
      var hasOpen = false;
      for (var k = 0; k < state.negotiations.length; k++) {
        if (state.negotiations[k].playerId === p.id && state.negotiations[k].status === 'open') {
          hasOpen = true;
          break;
        }
      }
      if (hasOpen) continue;

      /* Transfer penceresi açıkken veya serbestse gelen teklif ihtimali */
      if ((winStatus.open || !p.clubId) && rng.chance(!p.clubId ? 0.45 : 0.24)) {
        var buyers = findInterestedClubs(state, p.id);
        if (buyers.length > 0) {
          var chosen = rng.pick(buyers.slice(0, Math.min(5, buyers.length)));
          if (chosen && chosen.club.id !== p.clubId) {
            var negObj = createNegotiation(state, p.id, chosen.club.id, 'transfer', 'incoming', rng);
            if (negObj) {
              pushNews(
                state,
                'transfer',
                chosen.club.name + ', ' + p.name + ' İçin Teklif Sundu!',
                FA26.Economy.formatMoney(negObj.terms.fee) + ' bonservis ve ' + FA26.Economy.formatMoney(negObj.terms.wage) + '/hf maaş ile pazarlık masası açıldı.',
                p.id,
                chosen.club.id
              );
            }
          }
        }
      } else if (p.clubId && FA26.Economy.getRemainingContractYears(p, state) <= 1.0 && rng.chance(0.22)) {
        /* Sözleşmesi biten oyuncuya mevcut kulübünden yenileme teklifi */
        var renNeg = createNegotiation(state, p.id, p.clubId, 'renewal', 'incoming', rng);
        if (renNeg) {
          var ownClub = state.clubs[p.clubId];
          pushNews(
            state,
            'transfer',
            ownClub.name + ', ' + p.name + ' İle Sözleşme Yenilemek İstiyor',
            'Kulüp yeni maaş ve serbest kalma maddesi görüşmesi için seni masaya davet etti.',
            p.id,
            ownClub.id
          );
        }
      }
    }
  }

  /* Yapay Zeka Kulüpler Arası Canlı Transfer Pazarı */
  function runAITransfers(state, rng) {
    var clubIds = Object.keys(state.clubs);
    var dealAttempts = rng.int(3, 6);

    for (var a = 0; a < dealAttempts; a++) {
      var buyer = state.clubs[rng.pick(clubIds)];
      if (!buyer || buyer.transferBudget < 2000000 || buyer.rosterIds.length >= 23) continue;

      /* Hedef oyuncu seç */
      var seller = state.clubs[rng.pick(clubIds)];
      if (!seller || seller.id === buyer.id || seller.rosterIds.length <= 15) continue;

      var targetId = rng.pick(seller.rosterIds);
      var target = state.players[targetId];
      if (!target || state.agency.clientIds.indexOf(target.id) !== -1) continue;
      if (target.ovr < buyer.reputation - 16 || target.ovr > buyer.reputation + 5) continue;

      var fee = FA26.Economy.getAskingTransferFee(target, state);
      if (fee > buyer.transferBudget * 0.72) continue;

      /* Transferi gerçekleştir */
      movePlayerToClub(state, target, buyer, fee, FA26.Economy.calculateFairWage(target, buyer, state), rng.int(3, 5), 0, 0, false);

      if (fee >= 15000000) {
        pushNews(
          state,
          'transfer',
          'Büyük Transfer: ' + target.name + ' → ' + buyer.shortName,
          buyer.name + ', ' + seller.name + ' ekibinden ' + target.name + ' (' + target.ovr + ' OVR) için ' + FA26.Economy.formatMoney(fee) + ' ödedi.',
          target.id,
          buyer.id
        );
      }
    }
  }

  /* İlgilenen Kulüpleri Bul (Rol Tahmini & Bütçe Kontrollü) */
  function findInterestedClubs(state, playerId) {
    var p = state.players[playerId];
    if (!p) return [];
    var askFee = FA26.Economy.getAskingTransferFee(p, state);
    var clubIds = Object.keys(state.clubs);
    var results = [];

    for (var i = 0; i < clubIds.length; i++) {
      var cl = state.clubs[clubIds[i]];
      if (cl.id === p.clubId) continue;

      /* Kulüp oyuncuyu alabilecek güçte ve uygun itibar bandında olmalı */
      var repMin = p.ovr - 11;
      var repMax = Math.max(p.ovr, p.pot) + 9;
      if (cl.reputation < repMin || cl.reputation > repMax) continue;
      if (askFee > cl.transferBudget * 1.15 && p.clubId) continue;

      var role = estimateClubRole(p, cl, state);
      var fitScore = 100 - Math.abs(cl.reputation - (p.ovr + 4)) * 2.5;
      if (role.code === 'starter') fitScore += 18;
      if (p.age <= 21 && p.pot >= 83 && cl.reputation >= 80) fitScore += 12;

      results.push({
        club: cl,
        league: findLeague(state, cl.leagueId),
        role: role,
        fitScore: fitScore
      });
    }

    results.sort(function (a, b) { return b.fitScore - a.fitScore; });
    return results.slice(0, 12);
  }

  /* Anti-Exploit Pazarlık Bekleme Süresi Kontrolü */
  function checkNegotiationCooldown(state, playerId, type) {
    var p = state.players[playerId];
    if (!p) return { ok: false, message: 'Oyuncu bulunamadı.' };
    var win = getTransferWindowStatus(state.week);
    var winKey = state.season + '_' + win.phase;
    if ((type === 'transfer' || type === 'loan') && p.lastMoveWindowKey === winKey) {
      return { ok: false, message: p.name + ' bu transfer döneminde zaten yeni kulübüne imza attı! Sonraki pencereyi bekle.' };
    }
    if (type === 'renewal' && p.lastRenewalSeason === state.season) {
      return { ok: false, message: p.name + ' bu sezon zaten yeni sözleşme imzaladı!' };
    }
    return { ok: true };
  }

  /* PAZARLIK MASASI OLUŞTURMA */
  function createNegotiation(state, playerId, toClubId, type, direction, rngOverride) {
    var p = state.players[playerId];
    if (!p) return null;
    if (direction === 'outgoing') {
      var cd = checkNegotiationCooldown(state, playerId, type);
      if (!cd.ok) return null;
    }
    var rng = rngOverride || getRng(state);
    var legalLvl = state.agency.upgrades.legal || 1;
    var legalConf = FA26.Data.UPGRADES.legal.levels[legalLvl - 1];

    /* Aynı oyuncu ve kulüp için açık pazarlık varsa onu döndür */
    for (var i = 0; i < state.negotiations.length; i++) {
      var ex = state.negotiations[i];
      if (ex.status === 'open' && ex.playerId === playerId && ex.toClubId === toClubId && ex.type === type) {
        return ex;
      }
    }

    var toClub = toClubId ? state.clubs[toClubId] : null;
    var fromClub = p.clubId ? state.clubs[p.clubId] : null;
    var askFee = type === 'transfer' ? FA26.Economy.getAskingTransferFee(p, state) : 0;
    if (type === 'loan') askFee = FA26.Economy.roundMarketNumber(Math.max(100000, p.value * 0.08));

    var fairWage = toClub ? FA26.Economy.calculateFairWage(p, toClub, state) : Math.max(4000, p.wage);
    var startFee = type === 'transfer'
      ? (p.clubId ? FA26.Economy.roundMarketNumber(askFee * (direction === 'incoming' ? rng.float(0.84, 0.96) : 1.0)) : 0)
      : askFee;
    var startWage = FA26.Economy.roundWage(fairWage * (direction === 'incoming' ? rng.float(0.88, 1.02) : 1.05));
    var startComm = type === 'renewal' ? 7 : 8;
    var startClause = type === 'loan' ? 0 : FA26.Economy.roundMarketNumber(Math.max(p.value * 1.9, startFee * 1.8, 1500000));
    var startSellOn = type === 'transfer' && p.clubId ? 10 : 0;

    /* İkili Kulüp Güven Puanı (Trust Score) Pazarlık Etkisi */
    var clubTrust = (FA26.Events && toClub) ? FA26.Events.getClubTrust(state, toClub.id) : 50;
    var trustProf = FA26.Events ? FA26.Events.getTrustProfile(clubTrust) : { label: 'Nötr', patienceMod: 0, commMod: 0 };

    var startPatience = clamp(rng.int(68, 84) + legalConf.patienceBonus + trustProf.patienceMod, 36, 100);
    var maxAffordableFee = toClub ? Math.min(toClub.transferBudget, Math.round(askFee * rng.float(1.12, 1.28))) : askFee;
    if (!p.clubId) maxAffordableFee = 0;

    var trustNote = clubTrust >= 75
      ? ' Ajansınızla aramızdaki güçlü güven sayesinde şartlarda daha esnek davranmaya hazırız.'
      : clubTrust <= 32
        ? ' Geçmişteki gerilimler nedeniyle sabrımız sınırlı, makul bir teklif bekliyoruz.'
        : '';

    var introText = '';
    if (type === 'transfer') {
      introText = toClub.name + ' Sportif Direktörü: "' + p.name + ' için şartlarımızı masaya koyduk.' + trustNote + ' ' +
        (p.clubId ? 'Bonservis, maaş ve menajer komisyonu detaylarını konuşabiliriz."' : 'Serbest oyuncu olduğu için maaş ve imza koşullarını netleştirelim."');
    } else if (type === 'loan') {
      introText = toClub.name + ' Sportif Direktörü: "' + p.name + ' için sezon sonuna kadar kiralama görüşmesine açığız.' + trustNote + '"';
    } else if (type === 'renewal') {
      introText = toClub.name + ' Yönetimi: "' + p.name + ' ile yeni sözleşme imzalamak istiyoruz.' + trustNote + '"';
    }

    var neg = {
      id: 'neg_' + state.season + '_' + (_negSeq++),
      type: type,
      direction: direction || 'outgoing',
      playerId: p.id,
      fromClubId: fromClub ? fromClub.id : null,
      toClubId: toClub ? toClub.id : null,
      patience: startPatience,
      round: 1,
      status: 'open',
      expiresWeek: state.week + 3,
      terms: {
        fee: startFee,
        wage: startWage,
        commissionPct: startComm,
        releaseClause: startClause,
        sellOnPct: startSellOn,
        contractYears: type === 'loan' ? 1 : rng.int(3, 5)
      },
      aiDemand: {
        maxFee: Math.max(startFee, maxAffordableFee),
        minSellerFee: p.clubId ? FA26.Economy.roundMarketNumber(askFee * 0.84) : 0,
        maxWage: FA26.Economy.roundWage(fairWage * (1.22 + (state.agency.reputation / 400))),
        maxCommissionPct: clamp(11 + legalConf.commBonus + trustProf.commMod + Math.floor(state.agency.reputation / 35), 7, 22),
        minReleaseClause: type === 'loan' ? 0 : FA26.Economy.roundMarketNumber(Math.max(p.value * 1.35, 1000000)),
        maxSellOnPct: 18 + legalConf.commBonus * 2
      },
      history: [
        { sender: 'club', text: introText, terms: { fee: startFee, wage: startWage, commissionPct: startComm } }
      ]
    };

    state.negotiations.unshift(neg);
    if (!rngOverride) saveRng(state, rng);
    return neg;
  }

  /* PAZARLIK KARŞI TEKLİF DEĞERLENDİRME */
  function submitCounterOffer(state, negId, proposed) {
    var neg = findNegotiation(state, negId);
    if (!neg || neg.status !== 'open') return { ok: false, message: 'Bu pazarlık artık açık değil.' };

    var p = state.players[neg.playerId];
    var toClub = neg.toClubId ? state.clubs[neg.toClubId] : null;
    var demand = neg.aiDemand;

    var fee = Math.max(0, Math.round(proposed.fee || 0));
    var wage = Math.max(1500, Math.round(proposed.wage || 0));
    var comm = clamp(Number(proposed.commissionPct || 5), 3, 22);
    var clause = Math.max(0, Math.round(proposed.releaseClause || 0));
    var sellOn = clamp(Math.round(proposed.sellOnPct || 0), 0, 35);
    var years = clamp(Math.round(proposed.contractYears || neg.terms.contractYears), 1, 5);

    neg.round += 1;
    neg.history.push({
      sender: 'agent',
      text: 'Senin Teklifin: ' +
        (neg.type !== 'renewal' ? ('Bonservis ' + FA26.Economy.formatMoney(fee) + ' · ') : '') +
        'Maaş ' + FA26.Economy.formatMoney(wage) + '/hf · Komisyon %' + comm +
        (clause > 0 ? (' · Serbest Kalma ' + FA26.Economy.formatMoney(clause)) : '') +
        (sellOn > 0 ? (' · Sonraki Satış %' + sellOn) : ''),
      terms: { fee: fee, wage: wage, commissionPct: comm, releaseClause: clause, sellOnPct: sellOn, contractYears: years }
    });

    /* Kulübün memnuniyet/baskı puanını hesapla */
    var pushScore = 0;
    var issues = [];

    if (neg.type === 'transfer' && neg.fromClubId) {
      if (fee > demand.maxFee) {
        var feeOver = (fee - demand.maxFee) / Math.max(1, demand.maxFee);
        pushScore += feeOver * 62;
        issues.push('bonservis bedeli bütçemizi aşıyor');
      } else if (fee < demand.minSellerFee) {
        var feeUnder = (demand.minSellerFee - fee) / Math.max(1, demand.minSellerFee);
        pushScore += feeUnder * 55;
        issues.push('satıcı kulüp bu bonservisi düşük buluyor');
      }
    }

    if (wage > demand.maxWage) {
      var wageOver = (wage - demand.maxWage) / Math.max(1, demand.maxWage);
      pushScore += wageOver * 52;
      issues.push('haftalık maaş talebi tavanımızın üstünde');
    }

    if (comm > demand.maxCommissionPct) {
      pushScore += (comm - demand.maxCommissionPct) * 6.5;
      issues.push('menajer komisyonu (%' + comm + ') çok yüksek');
    }

    if (neg.type !== 'loan' && clause > 0 && clause < demand.minReleaseClause) {
      var clauseShort = (demand.minReleaseClause - clause) / Math.max(1, demand.minReleaseClause);
      pushScore += clauseShort * 30;
      issues.push('serbest kalma maddesi çok düşük');
    }

    if (sellOn > demand.maxSellOnPct) {
      pushScore += (sellOn - demand.maxSellOnPct) * 2.4;
      issues.push('sonraki satış payı maddesi ağır');
    }

    var legalLvl = state.agency.upgrades.legal || 1;
    var clubTrust = (FA26.Events && toClub) ? FA26.Events.getClubTrust(state, toClub.id) : 50;
    var trustPatienceMult = clubTrust >= 75 ? 0.80 : (clubTrust <= 32 ? 1.28 : 1.0);
    var acceptThreshold = clubTrust >= 75 ? 9.5 : (clubTrust >= 60 ? 7.5 : (clubTrust <= 32 ? 3.0 : 6.0));

    var patienceDrop = Math.round((8 + pushScore * (1.05 - legalLvl * 0.08)) * trustPatienceMult);
    neg.patience = clamp(neg.patience - patienceDrop, 0, 100);

    /* 1. Doğrudan Kabul Eşiği (Yüksek kulüp güveni kabul eşiğini genişletir!) */
    if (pushScore <= acceptThreshold && neg.patience > 0) {
      neg.terms = {
        fee: fee, wage: wage, commissionPct: comm,
        releaseClause: clause, sellOnPct: sellOn, contractYears: years
      };
      neg.history.push({
        sender: 'club',
        text: (toClub ? toClub.name : 'Kulüp') + ' Direktörü: "Şartlar makul görünüyor. Masada el sıkıştık, imzalar atılıyor!"'
      });
      return acceptCurrentOffer(state, negId);
    }

    /* 2. Sabır Tükendiyse Masa Dağılır ve Kulüp Güveni Düşer */
    if (neg.patience <= 0) {
      neg.status = 'rejected';
      if (FA26.Events && toClub) {
        FA26.Events.adjustClubTrust(state, toClub.id, -7);
      }
      neg.history.push({
        sender: 'club',
        text: (toClub ? toClub.name : 'Kulüp') + ' Direktörü: "Talepleriniz gerçekçilikten uzak (' + (issues[0] || 'şartlar uyuşmadı') + '). Görüşmeden çekiliyoruz!"'
      });
      return { ok: false, collapsed: true, message: 'Kulübün sabrı tükendi ve pazarlık masasından kalktı! (Kulüp Güveni -7)' };
    }

    /* 3. Karşı Teklif Üret (Orta Noktaya Yaklaş) */
    var nextFee = neg.type === 'transfer' && neg.fromClubId
      ? FA26.Economy.roundMarketNumber(clamp((fee + Math.min(fee, demand.maxFee)) * 0.5, demand.minSellerFee, demand.maxFee))
      : fee;
    var nextWage = FA26.Economy.roundWage(Math.min(wage, (wage + demand.maxWage) * 0.5));
    var nextComm = Number(Math.min(comm, Math.max(neg.terms.commissionPct, (comm + demand.maxCommissionPct) * 0.5)).toFixed(1));
    var nextClause = neg.type === 'loan' ? 0 : FA26.Economy.roundMarketNumber(Math.max(clause, (clause + demand.minReleaseClause) * 0.5));
    var nextSellOn = Math.min(sellOn, Math.round((sellOn + demand.maxSellOnPct) * 0.5));

    neg.terms = {
      fee: nextFee,
      wage: nextWage,
      commissionPct: nextComm,
      releaseClause: nextClause,
      sellOnPct: nextSellOn,
      contractYears: years
    };

    var reasonStr = issues.length ? ('Özellikle ' + issues.slice(0, 2).join(' ve ') + '. ') : 'Biraz daha esneklik bekliyoruz. ';
    neg.history.push({
      sender: 'club',
      text: (toClub ? toClub.name : 'Kulüp') + ' Direktörü: "' + reasonStr + 'Güncel karşı teklifimizi ilettik, inceleyin."'
    });

    return { ok: true, accepted: false, negotiation: neg, message: 'Kulüp karşı teklif sundu! Sabır: %' + neg.patience };
  }

  /* MEVCUT ŞARTLARI KABUL ET & TRANSFERİ TAMAMLA */
  function acceptCurrentOffer(state, negId) {
    var neg = findNegotiation(state, negId);
    if (!neg || neg.status !== 'open') return { ok: false, message: 'Pazarlık açık değil.' };

    var p = state.players[neg.playerId];
    var toClub = neg.toClubId ? state.clubs[neg.toClubId] : null;
    var fromClub = neg.fromClubId ? state.clubs[neg.fromClubId] : null;
    if (!p || !toClub) return { ok: false, message: 'Kulüp veya oyuncu bulunamadı.' };

    var t = neg.terms;
    var commissionPayout = 0;

    var winKeyNow = state.season + '_' + getTransferWindowStatus(state.week).phase;

    if (neg.type === 'transfer') {
      if (t.fee > 0) {
        commissionPayout = Math.round(t.fee * (t.commissionPct / 100));
      } else {
        /* Serbest transfer imza komisyonu (gerçekçi aracılık bedeli: yıllık maaşın %65'i × komisyon%) */
        commissionPayout = Math.round(t.wage * 52 * (t.commissionPct / 100) * 0.65);
      }
      movePlayerToClub(state, p, toClub, t.fee, t.wage, t.contractYears, t.releaseClause, t.sellOnPct, true);
      p.lastMoveWindowKey = winKeyNow;
      state.agency.completedTransfers += 1;
      state.agency.reputation = clamp(Number((state.agency.reputation + (t.fee >= 10000000 ? 3.5 : 1.8)).toFixed(1)), 1, 100);
      pushNews(
        state,
        'transfer',
        'İMZA ATILDI: ' + p.name + ' → ' + toClub.name,
        (t.fee > 0 ? FA26.Economy.formatMoney(t.fee) + ' bonservisle ' : 'Bedelsiz olarak ') +
        'tamamlanan transferden ajansın ' + FA26.Economy.formatMoney(commissionPayout) + ' komisyon kazandı!',
        p.id,
        toClub.id
      );
    } else if (neg.type === 'loan') {
      commissionPayout = Math.round(Math.max(35000, t.fee * 0.25 + t.wage * 5));
      if (fromClub) {
        var idx = fromClub.rosterIds.indexOf(p.id);
        if (idx !== -1) fromClub.rosterIds.splice(idx, 1);
      }
      p.loanFromId = fromClub ? fromClub.id : null;
      p.clubId = toClub.id;
      toClub.rosterIds.push(p.id);
      p.wage = t.wage;
      p.morale = clamp(p.morale + 10, 20, 99);
      p.roleStatus = estimateClubRole(p, toClub, state).code;
      p.lastMoveWindowKey = winKeyNow;
      state.transferLog.unshift({
        season: state.season, week: state.week,
        playerId: p.id, playerName: p.name,
        fromClubId: fromClub ? fromClub.id : null,
        toClubId: toClub.id, fee: t.fee, type: 'loan', isAgency: true
      });
      state.agency.reputation = clamp(Number((state.agency.reputation + 0.9).toFixed(1)), 1, 100);
      pushNews(
        state,
        'transfer',
        'KİRALIK ANLAŞMA: ' + p.name + ' → ' + toClub.name,
        'Düzenli forma şansı için sezon sonuna kadar kiralandı. Komisyon geliri: ' + FA26.Economy.formatMoney(commissionPayout),
        p.id,
        toClub.id
      );
    } else if (neg.type === 'renewal') {
      commissionPayout = Math.round(t.wage * 52 * (t.commissionPct / 100) * 0.55);
      p.wage = t.wage;
      p.contractEndSeason = state.season + t.contractYears;
      p.lastRenewalSeason = state.season;
      p.releaseClause = t.releaseClause;
      p.morale = clamp(p.morale + 14, 20, 99);
      p.value = FA26.Economy.calculateMarketValue(p, state);
      state.agency.reputation = clamp(Number((state.agency.reputation + 1.0).toFixed(1)), 1, 100);
      pushNews(
        state,
        'transfer',
        'SÖZLEŞME YENİLENDİ: ' + p.name + ' (' + toClub.shortName + ')',
        t.contractYears + ' yıllık yeni sözleşme (' + FA26.Economy.formatMoney(t.wage) + '/hf). Ajans komisyonu: ' + FA26.Economy.formatMoney(commissionPayout),
        p.id,
        toClub.id
      );
    }

    state.agency.cash += commissionPayout;
    state.agency.totalCommissions += commissionPayout;
    neg.status = 'accepted';

    /* Tamamlanan anlaşma kulüp güvenini ve oyuncu mutluluk/sadakatini artırır */
    if (FA26.Events && toClub) {
      FA26.Events.adjustClubTrust(state, toClub.id, 6);
    }
    p.happiness = clamp((p.happiness != null ? p.happiness : p.morale) + 8, 20, 99);
    p.morale = p.happiness;
    p.loyalty = clamp((p.loyalty != null ? p.loyalty : 70) + 5, 10, 99);

    /* Aynı oyuncu için diğer açık teklifleri kapat */
    for (var i = 0; i < state.negotiations.length; i++) {
      if (state.negotiations[i].id !== neg.id && state.negotiations[i].playerId === p.id && state.negotiations[i].status === 'open') {
        state.negotiations[i].status = 'expired';
      }
    }

    return {
      ok: true,
      accepted: true,
      commission: commissionPayout,
      message: 'Anlaşma tamamlandı! Ajans kasasına +' + FA26.Economy.formatMoney(commissionPayout) + ' komisyon girdi.'
    };
  }

  function rejectNegotiation(state, negId) {
    var neg = findNegotiation(state, negId);
    if (!neg) return false;
    neg.status = 'rejected';
    neg.history.push({ sender: 'agent', text: 'Pazarlık masasından kalktın ve teklifi reddettin.' });
    return true;
  }

  function movePlayerToClub(state, player, toClub, fee, newWage, years, releaseClause, sellOnPct, isAgency) {
    var oldClubId = player.clubId;
    var oldClub = oldClubId ? state.clubs[oldClubId] : null;
    if (oldClub) {
      var idx = oldClub.rosterIds.indexOf(player.id);
      if (idx !== -1) oldClub.rosterIds.splice(idx, 1);
      var oldLg = findLeague(state, oldClub.leagueId);
      var oldCap = FA26.Economy.getLeagueBudgetBounds ? FA26.Economy.getLeagueBudgetBounds(oldLg).max : 160000000;
      oldClub.transferBudget = Math.min(oldCap, oldClub.transferBudget + Math.round(fee * 0.78));
    }

    toClub.transferBudget = Math.max(0, toClub.transferBudget - fee);
    if (toClub.rosterIds.indexOf(player.id) === -1) {
      toClub.rosterIds.push(player.id);
    }

    player.clubId = toClub.id;
    player.loanFromId = null;
    player.wage = newWage;
    player.contractEndSeason = state.season + (years || 4);
    player.releaseClause = releaseClause || FA26.Economy.roundMarketNumber(Math.max(fee * 1.9, player.value * 1.8));
    player.sellOnPct = sellOnPct || 0;
    player.morale = clamp(player.morale + 12, 30, 99);
    player.roleStatus = estimateClubRole(player, toClub, state).code;
    player.value = FA26.Economy.calculateMarketValue(player, state);

    state.transferLog.unshift({
      season: state.season,
      week: state.week,
      playerId: player.id,
      playerName: player.name,
      fromClubId: oldClubId,
      toClubId: toClub.id,
      fee: fee,
      type: fee > 0 ? 'transfer' : 'free',
      isAgency: !!isAgency
    });
    if (state.transferLog.length > 60) state.transferLog.length = 60;
  }

  /* GÖZLEMCİ AKSİYONU: Oyuncunun POT ve Gizli Özelliklerini Aç */
  function scoutPlayer(state, playerId) {
    var p = state.players[playerId];
    if (!p) return { ok: false, message: 'Oyuncu bulunamadı.' };
    if (p.scoutLevel >= 2) return { ok: false, message: 'Bu oyuncu zaten tam gözlemlendi.' };
    if (state.agency.scoutPoints <= 0) {
      return { ok: false, message: 'Bu hafta gözlemci puanın tükendi. Haftayı ilerlet veya Gözlemci Ağını geliştir!' };
    }
    state.agency.scoutPoints -= 1;
    p.scoutLevel = Math.min(2, p.scoutLevel + 1);
    var msg = p.scoutLevel === 2
      ? p.name + ' tam rapor hazır! Potansiyel: ' + p.pot + ', gizli karakter özellikleri açıldı.'
      : p.name + ' ön raporu tamamlandı. Tam rapor için tekrar gözlemle.';
    return { ok: true, scoutLevel: p.scoutLevel, message: msg };
  }

  /* AJANSA OYUNCU KATMA (Temsilcilik İmza Teklifi) */
  function signPlayerToAgency(state, playerId, signingBonus) {
    var p = state.players[playerId];
    if (!p) return { ok: false, message: 'Oyuncu bulunamadı.' };
    if (state.agency.clientIds.indexOf(p.id) !== -1) return { ok: false, message: 'Bu oyuncu zaten ajansında.' };

    var maxClients = getMaxClients(state);
    if (state.agency.clientIds.length >= maxClients) {
      return { ok: false, message: 'Ofis kapasiten dolu (' + maxClients + '/' + maxClients + '). Ajans Ofisini yükselt veya bir sözleşmeyi sonlandır.' };
    }

    var bonus = Math.max(0, Math.round(signingBonus || 0));
    if (bonus > state.agency.cash) {
      return { ok: false, message: 'Ajans nakdi bu imza teşviki için yetersiz!' };
    }

    /* Gerçekçi İkna Eşiği: Yıldız oyuncular ve 90+ wonderkidler yüksek ajans itibarı ister */
    var reqRep = clamp((p.ovr - 54) * 2.25 + (p.pot >= 88 ? 16 : 0) + (p.clubId ? 4 : 0), 14, 96);
    var fairBonus = getRecommendedSigningBonus(p);
    var bonusBoost = fairBonus > 0 ? clamp((bonus / fairBonus) * 14, 0, 18) : 12;
    if (p.traits && p.traits.indexOf('greedy') !== -1) reqRep += 8;
    if (p.traits && p.traits.indexOf('loyal') !== -1) reqRep += 4;

    var persuasion = state.agency.reputation + bonusBoost;
    if (persuasion >= reqRep) {
      state.agency.cash -= bonus;
      state.agency.clientIds.push(p.id);
      p.scoutLevel = 2;
      p.morale = clamp(p.morale + 8, 25, 99);
      state.agency.reputation = clamp(Number((state.agency.reputation + 0.8).toFixed(1)), 1, 100);
      pushNews(
        state,
        'general',
        'Yeni Temsilcilik: ' + p.name + ' Ajansa Katıldı!',
        p.name + ' (' + p.age + ' yaş, ' + p.ovr + ' OVR / ' + p.pot + ' POT) artık ' + state.agency.name + ' çatısı altında.',
        p.id,
        p.clubId
      );
      return { ok: true, message: p.name + ' temsilcilik sözleşmesini imzaladı!' };
    }

    return {
      ok: false,
      message: p.name + ' ikna olmadı (Gereken İtibar ~' + Math.round(reqRep) + '). İmza primini artır veya ajans itibarını yükselt!'
    };
  }

  function getRecommendedSigningBonus(p) {
    var base = Math.max(15000, Math.round(p.value * 0.025));
    if (p.traits && p.traits.indexOf('greedy') !== -1) base = Math.round(base * 1.35);
    return FA26.Economy.roundMarketNumber(clamp(base, 15000, 1200000));
  }

  function releaseClient(state, playerId) {
    var idx = state.agency.clientIds.indexOf(playerId);
    if (idx === -1) return false;
    state.agency.clientIds.splice(idx, 1);
    return true;
  }

  /* AJANS YÜKSELTME SATIN ALMA */
  function purchaseUpgrade(state, key) {
    var def = FA26.Data.UPGRADES[key];
    if (!def) return { ok: false, message: 'Geçersiz yükseltme.' };
    var cur = state.agency.upgrades[key] || 1;
    if (cur >= 5) return { ok: false, message: 'Bu departman zaten maksimum seviyede.' };
    var nextConf = def.levels[cur];
    if (state.agency.cash < nextConf.cost) {
      return { ok: false, message: 'Yetersiz nakit! Gereken: ' + FA26.Economy.formatMoney(nextConf.cost) };
    }
    state.agency.cash -= nextConf.cost;
    state.agency.upgrades[key] = cur + 1;
    if (key === 'scouting') {
      state.agency.scoutPoints = nextConf.scoutPoints;
    }
    state.agency.reputation = clamp(Number((state.agency.reputation + 2.5).toFixed(1)), 1, 100);
    pushNews(
      state,
      'general',
      def.name + ' Seviye ' + (cur + 1) + ' Oldu!',
      '"' + nextConf.title + '" kuruldu. Yeni haftalık sabit gider: ' + FA26.Economy.formatMoney(nextConf.weeklyUpkeep) + '/hf.',
      null, null
    );
    return { ok: true, message: def.name + ' → Seviye ' + (cur + 1) + ' yükseltildi!' };
  }

  /* MEDYA / PR DESTEĞİ (Oyuncu Moral & Form Takviyesi — 4 haftada 1 anti-spam) */
  function boostClientMedia(state, playerId) {
    var p = state.players[playerId];
    if (!p) return { ok: false, message: 'Oyuncu bulunamadı.' };
    var nowTick = state.season * 36 + state.week;
    if (p.lastPrTick != null && (nowTick - p.lastPrTick) < 4) {
      return { ok: false, message: p.name + ' için yeni PR kampanyasına ' + (4 - (nowTick - p.lastPrTick)) + ' hafta sonra çıkılabilir.' };
    }
    var cost = 20000;
    if (state.agency.cash < cost) return { ok: false, message: 'PR kampanyası için €20.000 gerekiyor.' };
    state.agency.cash -= cost;
    p.lastPrTick = nowTick;
    var mediaLvl = state.agency.upgrades.media || 1;
    p.happiness = clamp((p.happiness != null ? p.happiness : p.morale) + 10 + mediaLvl * 2, 20, 99);
    p.morale = p.happiness;
    p.loyalty = clamp((p.loyalty != null ? p.loyalty : 70) + 4, 10, 99);
    p.form = clamp(p.form + 4 + mediaLvl, 30, 99);
    p.value = FA26.Economy.calculateMarketValue(p, state);
    return { ok: true, message: p.name + ' için medya kampanyası başlatıldı! Mutluluk, sadakat ve piyasa ilgisi yükseldi.' };
  }

  /* SEZON GEÇİŞİ (Hafta 36 Sonrası — Şampiyonlar, Küme Düşme/Yükselme & Bütçe Yenileme) */
  function processSeasonTransition(state, rng) {
    var finishedSeason = state.season;

    /* 1. Tüm lig tablolarını sırala ve şampiyonları duyur */
    for (var l = 0; l < state.leagues.length; l++) {
      var lg = state.leagues[l];
      FA26.MatchEngine.sortLeagueTable(lg, state);
      if (lg.table.length > 0) {
        var champClub = state.clubs[lg.table[0].clubId];
        if (champClub) {
          pushNews(
            state,
            'general',
            finishedSeason + '/' + String(finishedSeason + 1).slice(2) + ' ' + lg.shortName + ' Şampiyonu: ' + champClub.name + '!',
            lg.table[0].pts + ' puanla sezonu zirvede tamamladı.',
            null,
            champClub.id
          );
        }
      }
    }

    /* 1b. OTOMATİK KÜME DÜŞME & YÜKSELME (1. Lig Son 2 ↔ 2. Lig İlk 2) */
    for (var pIdx = 0; pIdx < state.leagues.length; pIdx++) {
      var topLg = state.leagues[pIdx];
      if (topLg.tier !== 1 || !topLg.pairLeagueId) continue;
      var subLg = findLeague(state, topLg.pairLeagueId);
      if (!subLg || topLg.table.length < 4 || subLg.table.length < 4) continue;

      var swapCount = Math.min(topLg.relegateCount || 2, subLg.promoteCount || 2, 2);
      var relegatedIds = topLg.table.slice(topLg.table.length - swapCount).map(function (r) { return r.clubId; });
      var promotedIds = subLg.table.slice(0, swapCount).map(function (r) { return r.clubId; });

      var relNames = [];
      var proNames = [];

      for (var s = 0; s < swapCount; s++) {
        var rId = relegatedIds[s];
        var prId = promotedIds[s];
        var rClub = state.clubs[rId];
        var prClub = state.clubs[prId];
        if (!rClub || !prClub) continue;

        /* Lig listelerinden çıkar & çapraz ekle */
        topLg.clubIds = topLg.clubIds.filter(function (id) { return id !== rId; });
        subLg.clubIds = subLg.clubIds.filter(function (id) { return id !== prId; });
        topLg.clubIds.push(prId);
        subLg.clubIds.push(rId);

        rClub.leagueId = subLg.id;
        rClub.reputation = clamp(rClub.reputation - 3, 54, 96);
        rClub.finances = clamp(rClub.finances - 2, 38, 96);
        prClub.leagueId = topLg.id;
        prClub.reputation = clamp(prClub.reputation + 3, 58, 97);
        prClub.finances = clamp(prClub.finances + 2, 42, 98);

        /* Yükselen kulübün hisse fiyatı sıçrar, düşeninki geri çekilir */
        if (state.stocks && state.stocks[prId]) {
          state.stocks[prId].price = Math.round(state.stocks[prId].price * 1.24 / 500) * 500;
        }
        if (state.stocks && state.stocks[rId]) {
          state.stocks[rId].price = Math.max(18000, Math.round(state.stocks[rId].price * 0.78 / 500) * 500);
        }

        relNames.push(rClub.name);
        proNames.push(prClub.name);
      }

      if (proNames.length) {
        pushNews(
          state,
          'transfer',
          topLg.shortName + ' Küme Yükselme / Düşme Kesinleşti!',
          'Yükselenler: ' + proNames.join(', ') + ' ▲ · Küme Düşenler: ' + relNames.join(', ') + ' ▼ (Yeni lig yayın gelirleri ve bütçeler güncellendi).',
          null,
          promotedIds[0]
        );
      }
    }

    /* 1c. Yeni lig kademelerine göre tüm kulüplerin bütçelerini ve yayın gelirlerini güncelle */
    for (var l2 = 0; l2 < state.leagues.length; l2++) {
      var lg2 = state.leagues[l2];
      var rankLookup = {};
      for (var rt = 0; rt < lg2.table.length; rt++) rankLookup[lg2.table[rt].clubId] = rt + 1;
      for (var ci = 0; ci < lg2.clubIds.length; ci++) {
        var cid2 = lg2.clubIds[ci];
        var club2 = state.clubs[cid2];
        if (!club2) continue;
        var finishPos = rankLookup[cid2] || Math.ceil(lg2.clubIds.length * 0.65);
        FA26.Economy.refreshClubBudgetSeasonal(club2, lg2, finishPos, lg2.clubIds.length);
      }
    }

    /* 2. Yeni sezona geç */
    state.season += 1;
    state.week = 1;

    /* 3. Oyuncuları yaşlandır, kiralıkları döndür, biten sözleşmeleri serbest bırak, emeklileri çıkar */
    var pKeys = Object.keys(state.players);
    for (var i = 0; i < pKeys.length; i++) {
      var p = state.players[pKeys[i]];
      p.age += 1;
      p.seasonOvrDelta = 0;
      p.fitness = 96;
      p.injuryWeeks = Math.max(0, p.injuryWeeks - 4);
      p.stats = { apps: 0, starts: 0, minutes: 0, goals: 0, assists: 0, ratingSum: 0, ratedMatches: 0 };

      /* Kiralık oyuncuyu ana kulübüne döndür */
      if (p.loanFromId && state.clubs[p.loanFromId]) {
        var curCl = state.clubs[p.clubId];
        if (curCl) {
          var ci = curCl.rosterIds.indexOf(p.id);
          if (ci !== -1) curCl.rosterIds.splice(ci, 1);
        }
        var parentCl = state.clubs[p.loanFromId];
        p.clubId = parentCl.id;
        p.loanFromId = null;
        if (parentCl.rosterIds.indexOf(p.id) === -1) parentCl.rosterIds.push(p.id);
      }

      /* Emeklilik kontrolü */
      var retireProb = p.age >= 38 ? 0.85 : p.age >= 36 ? 0.45 : p.age >= 34 ? 0.16 : 0;
      if (retireProb > 0 && rng.chance(retireProb)) {
        if (p.clubId && state.clubs[p.clubId]) {
          var rIdx = state.clubs[p.clubId].rosterIds.indexOf(p.id);
          if (rIdx !== -1) state.clubs[p.clubId].rosterIds.splice(rIdx, 1);
        }
        var cIdx = state.agency.clientIds.indexOf(p.id);
        if (cIdx !== -1) {
          state.agency.clientIds.splice(cIdx, 1);
          pushNews(state, 'general', p.name + ' Futbolu Bıraktı', p.age + ' yaşında kariyerine nokta koydu.', null, null);
        }
        delete state.players[p.id];
        continue;
      }

      /* Biten sözleşmeler: Yapay zeka kulüpleri iyi oyuncuların çoğunu uzatır, bazıları serbest kalır */
      if (p.clubId && p.contractEndSeason <= finishedSeason) {
        var isClient = state.agency.clientIds.indexOf(p.id) !== -1;
        var ownClub = state.clubs[p.clubId];
        if (!isClient && ownClub && p.ovr >= ownClub.reputation - 9 && rng.chance(0.68)) {
          p.contractEndSeason = state.season + rng.int(2, 4);
          p.wage = FA26.Economy.calculateFairWage(p, ownClub, state);
        } else {
          if (ownClub) {
            var kIdx = ownClub.rosterIds.indexOf(p.id);
            if (kIdx !== -1) ownClub.rosterIds.splice(kIdx, 1);
          }
          p.clubId = null;
          p.wage = 0;
          if (isClient) {
            pushNews(state, 'transfer', p.name + ' Serbest Kaldı!', 'Sözleşmesi sona erdi, hemen yeni bir kulüple bonservissiz masaya oturabilirsin!', p.id, null);
          }
        }
      }

      p.value = FA26.Economy.calculateMarketValue(p, state);
    }

    /* 4. Yeni Sezon Altyapı / Genç Yetenek Doğumu & Serbest Havuz Dengeleme */
    var newWonderkids = FA26.Generator.generateYouthIntake(state, rng);
    pruneExcessFreeAgents(state);
    if (newWonderkids.length > 0) {
      pushNews(
        state,
        'wonderkid',
        'Yeni Sezon Altyapı Jenerasyonu Sahada!',
        'Avrupa ve Türkiye akademilerinden yeni 16-18 yaş yetenekler A takımlara yükseldi. Gözlemcilerini gönder!',
        null, null
      );
    }

    /* 5. Yeni Sezon Fikstürleri ve Puan Durumu */
    for (var li = 0; li < state.leagues.length; li++) {
      var league = state.leagues[li];
      league.fixtures = FA26.Generator.generateFixtures(league.clubIds, league.id, rng);
      league.table = FA26.Generator.createEmptyTable(league.clubIds);
    }
    state.negotiations = [];

    pushNews(
      state,
      'general',
      state.season + '/' + String(state.season + 1).slice(2) + ' Sezonu Başladı!',
      'Yaz transfer dönemi yeniden açıldı (Hafta 1-6). Yeni hedeflerini belirle!',
      null, null
    );
  }

  /* Çok sezonlu kariyerlerde kayıt boyutunu ve piyasa ortalamasını dengede tutmak için
   * kulüpsüz kalan düşük OVR / yaşlı serbest oyuncuları alt liglere (sistem dışına) gönderir.
   */
  function pruneExcessFreeAgents(state) {
    var freeNonClients = [];
    var pKeys = Object.keys(state.players);
    for (var i = 0; i < pKeys.length; i++) {
      var p = state.players[pKeys[i]];
      if (!p.clubId && state.agency.clientIds.indexOf(p.id) === -1) {
        freeNonClients.push(p);
      }
    }
    if (freeNonClients.length <= 140) return;

    /* En değerli / potansiyelli 120 serbest oyuncuyu havuzda tut, fazlasını temizle */
    freeNonClients.sort(function (a, b) {
      var sa = Math.max(a.ovr, a.pot) + (a.age <= 21 ? 10 : 0);
      var sb = Math.max(b.ovr, b.pot) + (b.age <= 21 ? 10 : 0);
      return sb - sa;
    });
    for (var j = 120; j < freeNonClients.length; j++) {
      delete state.players[freeNonClients[j].id];
    }
  }

  function findLeague(state, leagueId) {
    for (var i = 0; i < state.leagues.length; i++) {
      if (state.leagues[i].id === leagueId) return state.leagues[i];
    }
    return null;
  }

  function findNegotiation(state, negId) {
    for (var i = 0; i < state.negotiations.length; i++) {
      if (state.negotiations[i].id === negId) return state.negotiations[i];
    }
    return null;
  }

  FA26.Simulation = {
    getWeekDateLabel: getWeekDateLabel,
    getTransferWindowStatus: getTransferWindowStatus,
    getMaxClients: getMaxClients,
    getMaxScoutPoints: getMaxScoutPoints,
    estimateClubRole: estimateClubRole,
    advanceWeek: advanceWeek,
    findInterestedClubs: findInterestedClubs,
    checkNegotiationCooldown: checkNegotiationCooldown,
    createNegotiation: createNegotiation,
    submitCounterOffer: submitCounterOffer,
    acceptCurrentOffer: acceptCurrentOffer,
    rejectNegotiation: rejectNegotiation,
    scoutPlayer: scoutPlayer,
    signPlayerToAgency: signPlayerToAgency,
    getRecommendedSigningBonus: getRecommendedSigningBonus,
    releaseClient: releaseClient,
    purchaseUpgrade: purchaseUpgrade,
    boostClientMedia: boostClientMedia,
    findLeague: findLeague,
    pushNews: pushNews
  };
})(window);
