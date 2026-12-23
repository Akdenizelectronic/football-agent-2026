/* Football Agent 2026 — PC Komuta Merkezi Arayüzü, Pazarlık Masası & Klavye Kısayolları */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});

  var state = null;
  var activeTab = 'dashboard';

  /* Ekran bazlı yerel arayüz durumları */
  var ui = {
    newsFilter: 'all',
    clientsView: 'cards',
    scoutSearch: '',
    scoutLeague: 'all',
    scoutPos: 'all',
    scoutMaxAge: '24',
    scoutSpecial: 'all',
    scoutSort: 'pot',
    selectedNegId: null,
    leagueTier: 1,
    selectedLeagueId: 'tr',
    leagueSubTab: 'table',
    leagueFixtureWeek: null,
    marketSubTab: 'stocks',
    marketFilter: 'all',
    marketSearch: '',
    selectedStockClubId: 'tr2_bursa',
    selectedOwnedClubId: null,
    matchFixtureId: null,
    matchResultCache: {}, /* fixtureId -> detailedResult */
    matchRenderer: null,
    searchSelectedIdx: 0,
    searchMatches: [],
    startVisible: true,
    startMode: 'setup',
    startFromInGame: false,
    pendingSavedState: null,
    setupForm: {
      managerName: '',
      agencyName: 'Anatolia Pro Sports',
      agencyShort: 'APS',
      shortEdited: false,
      agencyColor: 'emerald',
      startCountry: 'TR'
    }
  };

  /* Yardımcılar */
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function $(id) {
    return document.getElementById(id);
  }

  function fmtMoney(v) { return FA26.Economy.formatMoney(v); }
  function fmtMoneyFull(v) { return FA26.Economy.formatMoneyFull(v); }

  function showToast(msg, tone) {
    var box = $('toast-container');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (tone || '');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'opacity 0.25s, transform 0.25s';
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, 3400);
  }

  function ovrClass(ovr) {
    if (ovr >= 84) return 'ovr-elite';
    if (ovr >= 76) return 'ovr-high';
    if (ovr >= 68) return 'ovr-mid';
    return 'ovr-low';
  }

  function posBadgeHtml(pos) {
    var def = FA26.Data.POSITIONS[pos] || { code: pos, group: 'mid' };
    return '<span class="badge badge-pos ' + def.group + '">' + esc(def.code) + '</span>';
  }

  function formatPotDisplay(p) {
    var isClient = state.agency.clientIds.indexOf(p.id) !== -1;
    if (isClient || p.scoutLevel >= 2) {
      var cls = (p.pot >= 90 && p.age <= 22) ? 'ovr-pill pot-wonderkid' : 'ovr-pill ' + ovrClass(p.pot);
      var star = p.pot >= 90 ? '★ ' : '';
      return '<span class="' + cls + '" title="Kesin Potansiyel">' + star + p.pot + '</span>';
    }
    if (p.scoutLevel === 1) {
      var lo1 = Math.max(p.ovr, p.pot - 3);
      var hi1 = Math.min(99, p.pot + 3);
      return '<span class="badge badge-ice tabular" title="Kısmi Gözlemci Raporu">' + lo1 + '-' + hi1 + '</span>';
    }
    var lo0 = Math.max(p.ovr, p.pot - 7);
    var hi0 = Math.min(99, p.pot + 7);
    return '<span class="badge badge-muted tabular" title="Gözlemlenmedi — Tahmini Aralık">' + lo0 + '-' + hi0 + '?</span>';
  }

  function rolePillHtml(p) {
    if (!p.clubId) return '<span class="badge badge-ice">Serbest</span>';
    if (p.injuryWeeks > 0) return '<span class="badge badge-crimson">Sakat (' + p.injuryWeeks + ' hf)</span>';
    if (p.roleStatus === 'starter') return '<span class="badge badge-emerald">İlk 11</span>';
    if (p.roleStatus === 'rotation') return '<span class="badge badge-gold">Rotasyon</span>';
    var warn = p.age <= 22 ? ' · Durdu!' : '';
    return '<span class="badge badge-crimson" title="' + (p.age <= 22 ? 'Yedek kulübesinde gelişimi durdu!' : 'Yedek') + '">Yedek' + warn + '</span>';
  }

  function avgRatingText(p) {
    if (!p.stats || !p.stats.ratedMatches) return '-';
    return (p.stats.ratingSum / p.stats.ratedMatches).toFixed(2);
  }

  function contractText(p) {
    if (!p.clubId) return '<span class="ice">Serbest</span>';
    var rem = FA26.Economy.getRemainingContractYears(p, state);
    if (rem <= 0.5) return '<span class="crimson">Son 6 Ay!</span>';
    if (rem <= 1.0) return '<span class="gold">' + p.contractEndSeason + ' (Son Yıl)</span>';
    return '<span class="muted">' + p.contractEndSeason + '</span>';
  }

  function clubMiniHtml(clubId, size) {
    var club = clubId ? state.clubs[clubId] : null;
    if (!club) return '<span class="muted">Serbest Oyuncu</span>';
    var crown = club.ownedByUser ? ' <span class="gold" title="Başkanı Olduğun Kulüp">👑</span>' : '';
    return '<span class="club-cell" data-open-club="' + esc(club.id) + '" style="cursor:pointer;">' +
      '<span class="crest-wrap">' + FA26.Graphics.renderClubCrest(club, size || 22) + '</span>' +
      '<span>' + esc(club.name) + crown + '</span></span>';
  }

  function psychColor(val) {
    if (val >= 72) return '#10b981';
    if (val >= 46) return '#f59e0b';
    return '#ef4444';
  }

  function renderPsychBars(p) {
    var happy = p.happiness != null ? p.happiness : (p.morale || 70);
    var loy = p.loyalty != null ? p.loyalty : 70;
    var frm = p.form != null ? p.form : 65;
    var items = [
      ['Mutluluk', happy],
      ['Sadakat', loy],
      ['Form', frm]
    ];
    return '<div class="psych-bars">' + items.map(function (it) {
      var col = psychColor(it[1]);
      return '<div class="psych-item">' +
        '<div class="psych-head"><span>' + it[0] + '</span><span class="tabular" style="color:' + col + ';">' + it[1] + '</span></div>' +
        '<div class="psych-track"><div class="psych-fill" style="width:' + it[1] + '%;background:' + col + ';"></div></div>' +
      '</div>';
    }).join('') + '</div>';
  }

  function trustBadgeHtml(clubId) {
    if (!clubId || !FA26.Events) return '';
    var t = FA26.Events.getClubTrust(state, clubId);
    var prof = FA26.Events.getTrustProfile(t);
    return '<span class="badge badge-' + prof.tone + '" title="' + esc(prof.desc) + '">Güven: ' + t + '/100 (' + esc(prof.label) + ')</span>';
  }

  function persistAuto() {
    if (state && state.settings && state.settings.autoSave) {
      FA26.Storage.saveAuto(state);
    }
  }

  /* ÜST BAR & SOL MENÜ SENKRONİZASYONU */
  function updateChrome() {
    if (!state) return;
    var win = FA26.Simulation.getTransferWindowStatus(state.week);
    var fin = FA26.Economy.getAgencyWeeklyFinances(state);
    var maxClients = FA26.Simulation.getMaxClients(state);
    var maxSP = FA26.Simulation.getMaxScoutPoints(state);
    var mgrName = state.agency.managerName || 'Deniz Kaya';

    var emblemEl = $('brand-emblem-top');
    if (emblemEl && FA26.Graphics && FA26.Graphics.renderAgencyEmblem) {
      emblemEl.innerHTML = FA26.Graphics.renderAgencyEmblem(state.agency, 34);
    }

    var agNameEl = $('agency-name-top');
    if (agNameEl) {
      agNameEl.textContent = state.agency.name.toLocaleUpperCase('tr-TR');
      agNameEl.title = state.agency.name + ' (' + (state.agency.agencyShort || 'APS') + ')';
    }

    var mgrEl = $('manager-name-top');
    if (mgrEl) {
      mgrEl.textContent = mgrName;
      mgrEl.title = 'Menajer: ' + mgrName;
    }

    var sdEl = $('season-date-top');
    if (sdEl) {
      sdEl.textContent =
        'S' + state.season + '/' + String(state.season + 1).slice(2) +
        ' · H' + state.week + '/36 · ' + FA26.Simulation.getWeekDateLabel(state.season, state.week);
    }

    var wb = $('window-badge-top');
    wb.textContent = win.label;
    wb.className = 'window-pill ' + win.css;

    var cashEl = $('top-cash');
    cashEl.textContent = fmtMoney(state.agency.cash);
    cashEl.className = 'metric-value tabular ' + (state.agency.cash >= 0 ? 'emerald' : 'crimson');

    var netEl = $('top-net');
    netEl.textContent = (fin.net >= 0 ? '+' : '') + fmtMoney(fin.net);
    netEl.className = 'metric-value tabular ' + (fin.net >= 0 ? 'emerald' : 'crimson');

    $('top-rep').textContent = Math.round(state.agency.reputation) + ' / 100';
    $('top-clients').textContent = state.agency.clientIds.length + ' / ' + maxClients;

    /* Sol Menü Rozetleri */
    var unreadNews = state.news.filter(function (n) { return n.unread; }).length;
    var crisisCnt = (state.activeCrises || []).length;
    var openNegs = state.negotiations.filter(function (n) { return n.status === 'open'; }).length;
    var liveClientFixes = getWeekFixtures(state.week).filter(function (f) { return !f.played && hasClientInFixture(f); }).length;
    var ownedCnt = (state.agency.ownedClubIds || []).length;
    var stockHoldings = state.stocks ? Object.keys(state.stocks).filter(function (k) { return state.stocks[k].sharesOwned > 0; }).length : 0;

    setBadge('badge-dashboard', crisisCnt > 0 ? ('!' + crisisCnt) : unreadNews, crisisCnt > 0 || unreadNews > 0);
    setBadge('badge-clients', state.agency.clientIds.length, true);
    setBadge('badge-scout', state.agency.scoutPoints, true);
    setBadge('badge-transfers', openNegs, openNegs > 0);
    setBadge('badge-market', ownedCnt > 0 ? ('👑' + ownedCnt) : stockHoldings, ownedCnt > 0 || stockHoldings > 0);
    var bm = $('badge-match');
    if (bm) bm.classList.toggle('hidden', liveClientFixes === 0);

    $('sidebar-scout-pts').textContent = state.agency.scoutPoints + ' / ' + maxSP;
    $('sidebar-scout-bar').style.width = Math.round((state.agency.scoutPoints / Math.max(1, maxSP)) * 100) + '%';

    /* Aktif sekme vurgusu */
    var navBtns = document.querySelectorAll('.nav-item[data-tab]');
    for (var i = 0; i < navBtns.length; i++) {
      navBtns[i].classList.toggle('active', navBtns[i].getAttribute('data-tab') === activeTab);
    }
  }

  function setBadge(id, text, visible) {
    var el = $(id);
    if (!el) return;
    el.textContent = String(text);
    el.classList.toggle('hidden', !visible);
  }

  /* SEKME GEÇİŞİ */
  function switchTab(tab) {
    if (activeTab === 'match' && tab !== 'match' && ui.matchRenderer) {
      ui.matchRenderer.destroy();
      ui.matchRenderer = null;
    }
    activeTab = tab;
    if (tab === 'dashboard') {
      for (var i = 0; i < state.news.length; i++) state.news[i].unread = false;
    }
    updateChrome();
    renderMain();
    var mc = $('main-content');
    if (mc) mc.scrollTop = 0;
  }

  /* HAFTA İLERLETME */
  function handleAdvanceWeek() {
    if (ui.matchRenderer) {
      ui.matchRenderer.destroy();
      ui.matchRenderer = null;
    }
    ui.matchResultCache = {};
    ui.matchFixtureId = null;

    var res = FA26.Simulation.advanceWeek(state);
    ui.leagueFixtureWeek = state.week;
    persistAuto();
    updateChrome();
    renderMain();

    if (res.seasonTransitioned) {
      showToast(state.season + '/' + String(state.season + 1).slice(2) + ' sezonu başladı! Yeni gençler akademilerden çıktı.', 'gold');
    } else {
      var netStr = (res.weeklyNet >= 0 ? '+' : '') + fmtMoney(res.weeklyNet);
      showToast('Hafta ' + state.week + ' · Haftalık net nakit: ' + netStr, res.weeklyNet >= 0 ? '' : 'crimson');
    }
  }

  /* ANA İÇERİK RENDER DAĞITICISI */
  function renderMain() {
    var root = $('main-content');
    if (!root || !state) return;

    switch (activeTab) {
      case 'dashboard': renderDashboard(root); break;
      case 'clients':   renderClients(root); break;
      case 'scout':     renderScout(root); break;
      case 'transfers': renderTransfers(root); break;
      case 'leagues':   renderLeagues(root); break;
      case 'match':     renderMatchCenter(root); break;
      case 'market':    renderMarket(root); break;
      case 'agency':    renderAgency(root); break;
      case 'settings':  renderSettings(root); break;
      default:          renderDashboard(root);
    }
  }

  /* =========================================================================
   * EKRAN 1: GENEL BAKIŞ (DASHBOARD)
   * ========================================================================= */
  function renderDashboard(root) {
    var clients = state.agency.clientIds.map(function (id) { return state.players[id]; }).filter(Boolean);
    var totalPortVal = 0;
    var benchedYouth = [];
    var expiringClients = [];
    for (var i = 0; i < clients.length; i++) {
      totalPortVal += clients[i].value;
      if (clients[i].roleStatus === 'bench' && clients[i].age <= 22 && clients[i].clubId) benchedYouth.push(clients[i]);
      if (clients[i].clubId && FA26.Economy.getRemainingContractYears(clients[i], state) <= 1.0) expiringClients.push(clients[i]);
    }

    var fin = FA26.Economy.getAgencyWeeklyFinances(state);
    var openNegs = state.negotiations.filter(function (n) { return n.status === 'open'; });
    var crises = (state.activeCrises || []).filter(function (c) { return !c.resolved; });
    var weekFixes = getWeekFixtures(state.week).filter(hasClientInFixture);

    var newsFiltered = state.news.filter(function (n) {
      if (ui.newsFilter === 'all') return true;
      return n.category === ui.newsFilter;
    }).slice(0, 18);

    var html = '' +
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">Komuta Merkezi — Genel Bakış</h1>' +
          '<p class="page-subtitle">' + esc(state.agency.name) + ' · Menajer: <strong class="ice">' + esc(state.agency.managerName || 'Deniz Kaya') + '</strong> · ' + FA26.Simulation.getWeekDateLabel(state.season, state.week) + '</p>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button class="btn btn-ice" data-nav="scout">◎ Yetenek Havuzu</button>' +
          '<button class="btn" style="border-color:rgba(168,85,247,0.45);color:var(--purple-bright);" data-nav="market">◆ Borsa &amp; Başkanlık</button>' +
          '<button class="btn btn-gold" data-nav="transfers">⇄ Pazarlık Masası (' + openNegs.length + ')</button>' +
        '</div>' +
      '</div>' +

      '<div class="grid-4" style="margin-bottom:18px;">' +
        '<div class="kpi-card">' +
          '<div class="kpi-label">Portföy Piyasa Değeri</div>' +
          '<div class="kpi-value emerald tabular">' + fmtMoney(totalPortVal) + '</div>' +
          '<div class="kpi-sub">' + clients.length + ' aktif temsil edilen futbolcu</div>' +
        '</div>' +
        '<div class="kpi-card ice-accent">' +
          '<div class="kpi-label">Haftalık Nakit Akışı</div>' +
          '<div class="kpi-value tabular ' + (fin.net >= 0 ? 'emerald' : 'crimson') + '">' + (fin.net >= 0 ? '+' : '') + fmtMoney(fin.net) + '</div>' +
          '<div class="kpi-sub">Gelir ' + fmtMoney(fin.totalIncome) + ' · Sabit Gider ' + fmtMoney(fin.totalExpense) + '</div>' +
        '</div>' +
        '<div class="kpi-card gold-accent">' +
          '<div class="kpi-label">Aktif Pazarlık / Kriz</div>' +
          '<div class="kpi-value gold tabular">' + openNegs.length + ' <span class="muted" style="font-size:15px;">/</span> <span class="' + (crises.length ? 'crimson' : 'emerald') + '">' + crises.length + '</span></div>' +
          '<div class="kpi-sub">Toplam komisyon: ' + fmtMoney(state.agency.totalCommissions) + '</div>' +
        '</div>' +
        '<div class="kpi-card purple-accent">' +
          '<div class="kpi-label">Ajans İtibarı &amp; Kulüp</div>' +
          '<div class="kpi-value purple tabular">' + Math.round(state.agency.reputation) + '<span style="font-size:14px;color:var(--text-muted)">/100</span></div>' +
          '<div class="kpi-sub">' + state.agency.completedTransfers + ' transfer · ' + (state.agency.ownedClubIds || []).length + ' sahip olunan kulüp</div>' +
        '</div>' +
      '</div>';

    /* YÜKSEK ETKİLİ KRİZ KARTLARI (Haftada Max 1-2 Kriz) */
    if (crises.length > 0) {
      html += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:14px;margin-bottom:18px;">' +
        crises.map(function (cr) {
          var cp = state.players[cr.playerId];
          var ccl = cr.clubId ? state.clubs[cr.clubId] : null;
          return '<div class="crisis-card" data-open-crisis="' + esc(cr.id) + '" style="cursor:pointer;">' +
            '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">' +
              '<div style="display:flex;gap:12px;align-items:flex-start;min-width:0;">' +
                (cp ? '<div class="portrait-frame sm">' + FA26.Graphics.renderPlayerPortrait(cp, ccl, 42) + '</div>' : '') +
                '<div style="min-width:0;">' +
                  '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">' +
                    '<span class="badge badge-crimson">⚡ KRİZ KARTI</span>' +
                    '<span class="badge badge-gold">' + esc(cr.badge || 'MEDYA OLAYI') + '</span>' +
                    (ccl ? trustBadgeHtml(ccl.id) : '') +
                  '</div>' +
                  '<div style="font-size:14px;font-weight:800;color:var(--text-primary);">' + esc(cr.title) + '</div>' +
                  '<div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">' + esc(cr.narrative) + '</div>' +
                '</div>' +
              '</div>' +
              '<button class="btn btn-sm btn-gold" style="white-space:nowrap;flex-shrink:0;" data-open-crisis="' + esc(cr.id) + '">Karar Ver →</button>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';
    }

    /* Acil Uyarı Şeridi (Yedek kalan gençler / Biten sözleşmeler / Açık teklifler) */
    if (benchedYouth.length > 0 || expiringClients.length > 0 || openNegs.length > 0 || crises.length > 0) {
      html += '<div class="panel" style="margin-bottom:18px;border-color:rgba(245,158,11,0.32);">' +
        '<div class="panel-body" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:11px 16px;">' +
          '<span class="badge badge-gold">ACİL AKSİYONLAR</span>';
      for (var crI = 0; crI < crises.length; crI++) {
        html += '<button class="btn btn-sm btn-danger" data-open-crisis="' + esc(crises[crI].id) + '">⚡ Kriz: ' + esc(crises[crI].badge) + '</button>';
      }
      if (openNegs.length > 0) {
        html += '<button class="btn btn-sm btn-gold" data-nav="transfers">' + openNegs.length + ' Bekleyen Transfer Teklifi</button>';
      }
      for (var b = 0; b < benchedYouth.length; b++) {
        html += '<button class="btn btn-sm btn-danger" data-open-player="' + esc(benchedYouth[b].id) + '">⚠ ' + esc(benchedYouth[b].name) + ' Yedekte (Gelişimi Durdu)</button>';
      }
      for (var e = 0; e < expiringClients.length; e++) {
        html += '<button class="btn btn-sm btn-ice" data-open-player="' + esc(expiringClients[e].id) + '">⏳ ' + esc(expiringClients[e].name) + ' Sözleşmesi Bitiyor</button>';
      }
      html += '</div></div>';
    }

    html += '<div class="grid-main-side">' +
      '<div style="display:flex;flex-direction:column;gap:18px;">' +
        /* Ajans Oyuncuları Özet Tablosu */
        '<div class="panel">' +
          '<div class="panel-header">' +
            '<h2 class="panel-title">★ Temsil Edilen Oyuncular &amp; Gelişim Takibi</h2>' +
            '<button class="btn btn-sm" data-nav="clients">Tümünü Yönet →</button>' +
          '</div>' +
          '<div class="panel-body tight">' +
            (clients.length === 0
              ? '<div class="empty-state"><h4>Henüz oyuncun yok</h4><p>Gözlemci Havuzu sekmesinden genç yeteneklerle temsilcilik imzala.</p></div>'
              : '<div class="data-table-wrap"><table class="data-table">' +
                  '<thead><tr>' +
                    '<th>Oyuncu</th><th>Kulüp</th><th class="center-col">OVR / POT</th><th>Oynama Rolü</th>' +
                    '<th class="num-col">M / G / A</th><th class="num-col">Değer</th><th class="num-col">İşlem</th>' +
                  '</tr></thead><tbody>' +
                  clients.map(function (p) {
                    var deltaHtml = p.seasonOvrDelta > 0 ? ' <span class="emerald" style="font-size:11px;font-weight:800;">+' + p.seasonOvrDelta + '</span>' : '';
                    return '<tr class="clickable" data-open-player="' + esc(p.id) + '">' +
                      '<td><div style="display:flex;align-items:center;gap:9px;">' +
                        '<div class="portrait-frame sm">' + FA26.Graphics.renderPlayerPortrait(p, p.clubId ? state.clubs[p.clubId] : null, 38) + '</div>' +
                        '<div><div style="font-weight:700;">' + esc(p.name) + '</div>' +
                        '<div style="display:flex;align-items:center;gap:5px;margin-top:2px;">' + posBadgeHtml(p.pos) + '<span class="muted" style="font-size:11px;">' + p.age + ' yaş</span></div></div>' +
                      '</div></td>' +
                      '<td>' + clubMiniHtml(p.clubId, 20) + '</td>' +
                      '<td class="center-col" style="white-space:nowrap;"><span class="ovr-pill ' + ovrClass(p.ovr) + '">' + p.ovr + '</span>' + deltaHtml + ' ' + formatPotDisplay(p) + '</td>' +
                      '<td>' + rolePillHtml(p) + '</td>' +
                      '<td class="num-col">' + p.stats.apps + ' / ' + p.stats.goals + ' / ' + p.stats.assists + '</td>' +
                      '<td class="num-col emerald" style="font-weight:700;">' + fmtMoney(p.value) + '</td>' +
                      '<td class="num-col"><button class="btn btn-sm btn-ice" data-pitch-player="' + esc(p.id) + '">Öner</button></td>' +
                    '</tr>';
                  }).join('') +
                '</tbody></table></div>') +
          '</div>' +
        '</div>' +

        /* Bu Hafta Ajans Oyuncularının Maçları */
        '<div class="panel">' +
          '<div class="panel-header">' +
            '<h2 class="panel-title">▶ Hafta ' + state.week + ' — Ajans Oyuncularının Maçları</h2>' +
            '<button class="btn btn-sm btn-primary" data-nav="match">Canlı Maç Merkezi</button>' +
          '</div>' +
          '<div class="panel-body">' +
            (weekFixes.length === 0
              ? '<div class="muted" style="font-size:12.5px;">Bu hafta lig maçı bulunmuyor (sezon sonu veya dinlenme haftası). Canlı Maç Merkezi\'nden diğer lig maçlarını inceleyebilirsin.</div>'
              : '<div style="display:flex;flex-direction:column;gap:9px;">' +
                  weekFixes.map(function (f) {
                    var hc = state.clubs[f.homeId];
                    var ac = state.clubs[f.awayId];
                    var lg = FA26.Simulation.findLeague(state, f.leagueId);
                    var myNames = getClientsInFixture(f).map(function (pl) { return pl.name; }).join(', ');
                    return '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;background:rgba(8,13,25,0.7);border:1px solid var(--border-subtle);border-radius:8px;">' +
                      '<div style="min-width:0;">' +
                        '<div style="font-size:11px;color:var(--gold-bright);font-weight:700;">' + esc(lg ? lg.shortName : '') + ' · ★ ' + esc(myNames) + '</div>' +
                        '<div style="display:flex;align-items:center;gap:8px;margin-top:4px;font-weight:700;">' +
                          FA26.Graphics.renderClubCrest(hc, 20) + '<span>' + esc(hc.name) + '</span>' +
                          '<span class="badge ' + (f.played ? 'badge-emerald' : 'badge-muted') + ' tabular">' + (f.played ? (f.homeGoals + ' - ' + f.awayGoals) : 'VS') + '</span>' +
                          '<span>' + esc(ac.name) + '</span>' + FA26.Graphics.renderClubCrest(ac, 20) +
                        '</div>' +
                      '</div>' +
                      '<button class="btn btn-sm ' + (f.played ? '' : 'btn-primary') + '" data-watch-fixture="' + esc(f.id) + '">' + (f.played ? 'Tekrar / İstatistik' : '▶ Canlı İzle') + '</button>' +
                    '</div>';
                  }).join('') +
                '</div>') +
          '</div>' +
        '</div>' +
      '</div>' +

      /* Sağ Sütun: Canlı Haber & Bildirim Akışı */
      '<div class="panel">' +
        '<div class="panel-header" style="flex-direction:column;align-items:stretch;gap:10px;">' +
          '<h2 class="panel-title">◈ Canlı Haber &amp; Bildirim Akışı</h2>' +
          '<div class="pill-tabs">' +
            newsFilterTab('all', 'Tümü') +
            newsFilterTab('crisis', 'Kriz') +
            newsFilterTab('transfer', 'Transfer') +
            newsFilterTab('performance', 'Performans') +
            newsFilterTab('dev', 'Gelişim') +
            newsFilterTab('wonderkid', 'Keşif') +
          '</div>' +
        '</div>' +
        '<div class="panel-body tight">' +
          '<div class="news-list">' +
            (newsFiltered.length === 0
              ? '<div class="empty-state"><p>Bu kategoride henüz bildirim yok.</p></div>'
              : newsFiltered.map(function (n) {
                  var clickAttr = n.playerId ? ' data-open-player="' + esc(n.playerId) + '" style="cursor:pointer;"' : (n.clubId ? ' data-open-club="' + esc(n.clubId) + '" style="cursor:pointer;"' : '');
                  return '<div class="news-item"' + clickAttr + '>' +
                    '<span class="news-dot ' + esc(n.category) + '"></span>' +
                    '<div class="news-content">' +
                      '<div class="news-meta"><span>S' + n.season + ' · H' + n.week + '</span></div>' +
                      '<div class="news-title">' + esc(n.title) + '</div>' +
                      '<div class="news-body">' + esc(n.body) + '</div>' +
                    '</div>' +
                  '</div>';
                }).join('')) +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

    root.innerHTML = html;
  }

  function newsFilterTab(key, label) {
    return '<button class="pill-tab ' + (ui.newsFilter === key ? 'active' : '') + '" data-news-filter="' + key + '">' + label + '</button>';
  }

  /* =========================================================================
   * EKRAN 2: OYUNCULARIM (AJANS PORTFÖYÜ)
   * ========================================================================= */
  function renderClients(root) {
    var clients = state.agency.clientIds.map(function (id) { return state.players[id]; }).filter(Boolean);
    clients.sort(function (a, b) { return b.ovr - a.ovr; });
    var maxClients = FA26.Simulation.getMaxClients(state);

    var html = '' +
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">Oyuncularım — Ajans Portföyü</h1>' +
          '<p class="page-subtitle">Aktif Kapasite: ' + clients.length + ' / ' + maxClients + ' · Düzenli ilk 11 oynayan gençler hızla gelişir, yedekte kalanların gelişimi durur.</p>' +
        '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
          '<div class="pill-tabs">' +
            '<button class="pill-tab ' + (ui.clientsView === 'cards' ? 'active' : '') + '" data-clients-view="cards">Portre Kartları</button>' +
            '<button class="pill-tab ' + (ui.clientsView === 'table' ? 'active' : '') + '" data-clients-view="table">Detaylı Tablo</button>' +
          '</div>' +
          '<button class="btn btn-primary" data-nav="scout">+ Yeni Oyuncu İmzala</button>' +
        '</div>' +
      '</div>';

    if (clients.length === 0) {
      html += '<div class="panel"><div class="empty-state"><h4>Portföyün Boş</h4><p>Gözlemci &amp; Yetenek Havuzu sekmesine giderek genç yetenekleri veya serbest oyuncuları ajansına kat.</p>' +
        '<button class="btn btn-primary" style="margin-top:12px;" data-nav="scout">Yetenek Havuzuna Git</button></div></div>';
      root.innerHTML = html;
      return;
    }

    if (ui.clientsView === 'cards') {
      html += '<div class="grid-3">' + clients.map(function (p) {
        var club = p.clubId ? state.clubs[p.clubId] : null;
        var tierCls = (p.pot >= 90 && p.age <= 22) ? 'tier-wonderkid' : (p.ovr >= 82 ? 'tier-gold' : '');
        var traitsHtml = (p.traits || []).map(function (tid) {
          var td = FA26.Data.TRAITS[tid];
          return td ? '<span class="badge badge-' + td.tone + '">' + esc(td.name) + '</span>' : '';
        }).join(' ');
        var deltaTag = p.seasonOvrDelta > 0
          ? '<span class="badge badge-emerald">+' + p.seasonOvrDelta + ' OVR</span>'
          : (p.seasonOvrDelta < 0 ? '<span class="badge badge-crimson">' + p.seasonOvrDelta + ' OVR</span>' : '');

        return '<div class="client-card ' + tierCls + '" data-open-player="' + esc(p.id) + '">' +
          '<div class="client-card-top">' +
            '<div class="portrait-frame">' + FA26.Graphics.renderPlayerPortrait(p, club, 68) + '</div>' +
            '<div style="flex:1;min-width:0;">' +
              '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                FA26.Graphics.renderFlag(p.country, 18) +
                '<span style="font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(p.name) + '</span>' +
              '</div>' +
              '<div style="display:flex;align-items:center;gap:6px;margin-top:5px;flex-wrap:wrap;">' +
                posBadgeHtml(p.pos) +
                '<span class="ovr-pill ' + ovrClass(p.ovr) + '">' + p.ovr + '</span>' +
                formatPotDisplay(p) +
                '<span class="muted" style="font-size:12px;">' + p.age + ' yaş</span>' +
                deltaTag +
              '</div>' +
              '<div style="margin-top:6px;font-size:12px;">' + clubMiniHtml(p.clubId, 18) + '</div>' +
            '</div>' +
          '</div>' +

          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
            rolePillHtml(p) +
            '<span style="font-size:11.5px;">Sözleşme: ' + contractText(p) + '</span>' +
          '</div>' +

          '<div class="client-stats-strip tabular">' +
            '<div class="mini-stat"><span class="mini-stat-lbl">Maç/11</span><span class="mini-stat-val">' + p.stats.apps + '/' + p.stats.starts + '</span></div>' +
            '<div class="mini-stat"><span class="mini-stat-lbl">Gol/Ast</span><span class="mini-stat-val">' + p.stats.goals + '/' + p.stats.assists + '</span></div>' +
            '<div class="mini-stat"><span class="mini-stat-lbl">Ort.</span><span class="mini-stat-val ice">' + avgRatingText(p) + '</span></div>' +
            '<div class="mini-stat"><span class="mini-stat-lbl">Kond.</span><span class="mini-stat-val">' + p.fitness + '%</span></div>' +
          '</div>' +

          /* Oyuncu Psikolojisi Barları (Mutluluk / Sadakat / Form) */
          renderPsychBars(p) +

          '<div style="display:flex;flex-wrap:wrap;gap:5px;min-height:22px;">' +
            (traitsHtml || '<span class="muted" style="font-size:11px;">Dengeli karakter profili</span>') +
          '</div>' +

          '<div style="display:flex;align-items:center;justify-content:space-between;padding-top:8px;border-top:1px solid var(--border-subtle);">' +
            '<div>' +
              '<div style="font-size:10px;color:var(--text-muted);font-weight:700;">PİYASA DEĞERİ · MAAŞ</div>' +
              '<div class="tabular" style="font-size:13px;font-weight:800;"><span class="emerald">' + fmtMoney(p.value) + '</span> <span class="muted" style="font-weight:600;">· ' + fmtMoney(p.wage) + '/hf</span></div>' +
            '</div>' +
            '<div style="display:flex;gap:6px;">' +
              '<button class="btn btn-sm btn-ice" data-pitch-player="' + esc(p.id) + '">Kulüp Öner</button>' +
              (p.clubId ? '<button class="btn btn-sm btn-gold" data-renew-player="' + esc(p.id) + '">Yenile</button>' : '') +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('') + '</div>';
    } else {
      html += '<div class="panel"><div class="panel-body tight"><div class="data-table-wrap"><table class="data-table">' +
        '<thead><tr><th>Oyuncu</th><th>Mevki</th><th>Kulüp</th><th class="center-col">Yaş</th><th class="center-col">OVR</th><th class="center-col">POT</th><th>Rol</th><th class="center-col">Mutluluk</th><th class="center-col">Sadakat</th><th class="center-col">Form</th><th class="num-col">G/A</th><th class="num-col">Değer</th><th>Sözleşme</th></tr></thead><tbody>' +
        clients.map(function (p) {
          var happy = p.happiness != null ? p.happiness : p.morale;
          var loy = p.loyalty != null ? p.loyalty : 70;
          return '<tr class="clickable" data-open-player="' + esc(p.id) + '">' +
            '<td style="font-weight:700;">' + FA26.Graphics.renderFlag(p.country, 16) + ' ' + esc(p.name) + '</td>' +
            '<td>' + posBadgeHtml(p.pos) + '</td>' +
            '<td>' + clubMiniHtml(p.clubId, 18) + '</td>' +
            '<td class="center-col tabular">' + p.age + '</td>' +
            '<td class="center-col"><span class="ovr-pill ' + ovrClass(p.ovr) + '">' + p.ovr + '</span></td>' +
            '<td class="center-col">' + formatPotDisplay(p) + '</td>' +
            '<td>' + rolePillHtml(p) + '</td>' +
            '<td class="center-col tabular" style="color:' + psychColor(happy) + ';font-weight:800;">' + happy + '</td>' +
            '<td class="center-col tabular" style="color:' + psychColor(loy) + ';font-weight:800;">' + loy + '</td>' +
            '<td class="center-col tabular" style="color:' + psychColor(p.form) + ';font-weight:800;">' + p.form + '</td>' +
            '<td class="num-col">' + p.stats.goals + '/' + p.stats.assists + '</td>' +
            '<td class="num-col emerald" style="font-weight:700;">' + fmtMoney(p.value) + '</td>' +
            '<td>' + contractText(p) + '</td>' +
          '</tr>';
        }).join('') +
      '</tbody></table></div></div></div>';
    }

    root.innerHTML = html;
  }

  /* =========================================================================
   * EKRAN 3: GÖZLEMCİ & YETENEK HAVUZU (SCOUT)
   * ========================================================================= */
  function renderScout(root) {
    var allPlayers = Object.keys(state.players).map(function (id) { return state.players[id]; });
    var q = ui.scoutSearch.trim().toLowerCase();

    var filtered = allPlayers.filter(function (p) {
      if (state.agency.clientIds.indexOf(p.id) !== -1) return false;
      if (q && p.name.toLowerCase().indexOf(q) === -1) {
        var cl = p.clubId ? state.clubs[p.clubId] : null;
        if (!cl || cl.name.toLowerCase().indexOf(q) === -1) return false;
      }
      if (ui.scoutLeague === 'free') {
        if (p.clubId) return false;
      } else if (ui.scoutLeague !== 'all') {
        var cl2 = p.clubId ? state.clubs[p.clubId] : null;
        if (!cl2 || cl2.leagueId !== ui.scoutLeague) return false;
      }
      if (ui.scoutPos !== 'all' && p.pos !== ui.scoutPos) return false;
      if (ui.scoutMaxAge !== 'all' && p.age > Number(ui.scoutMaxAge)) return false;

      if (ui.scoutSpecial === 'scouted' && p.scoutLevel < 1) return false;
      if (ui.scoutSpecial === 'wonderkid') {
        if (p.age > 21) return false;
        if (p.scoutLevel >= 2 && p.pot < 86) return false;
        if (p.scoutLevel < 2 && p.pot < 83) return false;
      }
      if (ui.scoutSpecial === 'expiring') {
        if (!p.clubId || FA26.Economy.getRemainingContractYears(p, state) > 1.0) return false;
      }
      return true;
    });

    filtered.sort(function (a, b) {
      if (ui.scoutSort === 'ovr') return b.ovr - a.ovr;
      if (ui.scoutSort === 'age') return a.age - b.age;
      if (ui.scoutSort === 'value') return b.value - a.value;
      /* Potansiyel sıralaması: gözlemlenen potansiyel öncelikli, ardından gizli potansiyel + gürültü */
      var pa = a.scoutLevel >= 2 ? a.pot : (a.pot - (a.portraitSeed % 5) + 2);
      var pb = b.scoutLevel >= 2 ? b.pot : (b.pot - (b.portraitSeed % 5) + 2);
      return pb - pa;
    });

    var shown = filtered.slice(0, 65);
    var discoveredWK = allPlayers.filter(function (p) {
      return p.scoutLevel >= 2 && p.pot >= 90 && p.age <= 22 && state.agency.clientIds.indexOf(p.id) === -1;
    });

    var html = '' +
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">Gözlemci &amp; Yetenek Havuzu</h1>' +
          '<p class="page-subtitle">Toplam ' + filtered.length + ' uygun futbolcu · Kalan Gözlemci Puanı: <strong class="ice">' + state.agency.scoutPoints + ' GP</strong> · 90+ potansiyelli wonderkidler çok nadirdir!</p>' +
        '</div>' +
        '<button class="btn btn-ice" data-nav="agency">Gözlemci Ağını Güçlendir (Sv.' + state.agency.upgrades.scouting + ')</button>' +
      '</div>';

    if (discoveredWK.length > 0) {
      html += '<div class="panel" style="margin-bottom:14px;border-color:rgba(168,85,247,0.45);background:linear-gradient(90deg,rgba(88,28,135,0.22),rgba(15,23,42,0.92));">' +
        '<div class="panel-body" style="display:flex;align-items:center;flex-wrap:wrap;gap:10px;padding:11px 16px;">' +
          '<span class="badge badge-purple">★ WONDERKID RADARI (90+ POT)</span>' +
          discoveredWK.slice(0, 5).map(function (w) {
            return '<button class="btn btn-sm" style="border-color:rgba(192,132,252,0.5);" data-open-player="' + esc(w.id) + '">' +
              esc(w.name) + ' (' + w.age + 'y · ' + w.ovr + '/' + w.pot + ')' +
            '</button>';
          }).join('') +
        '</div></div>';
    }

    html += '<div class="filter-bar">' +
      '<input id="scout-search-inp" class="input" style="min-width:210px;flex:1;" type="text" placeholder="Oyuncu veya kulüp ara..." value="' + esc(ui.scoutSearch) + '" />' +
      '<select id="scout-league-sel" class="select">' +
        '<option value="all"' + (ui.scoutLeague === 'all' ? ' selected' : '') + '>Tüm Ligler &amp; Serbestler</option>' +
        '<option value="free"' + (ui.scoutLeague === 'free' ? ' selected' : '') + '>★ Serbest Oyuncular</option>' +
        state.leagues.map(function (l) {
          return '<option value="' + l.id + '"' + (ui.scoutLeague === l.id ? ' selected' : '') + '>' + esc(l.name) + '</option>';
        }).join('') +
      '</select>' +
      '<select id="scout-pos-sel" class="select">' +
        '<option value="all">Tüm Mevkiler</option>' +
        FA26.Data.POSITION_LIST.map(function (pos) {
          var pd = FA26.Data.POSITIONS[pos];
          return '<option value="' + pos + '"' + (ui.scoutPos === pos ? ' selected' : '') + '>' + pd.code + ' — ' + pd.label + '</option>';
        }).join('') +
      '</select>' +
      '<select id="scout-age-sel" class="select">' +
        '<option value="19"' + (ui.scoutMaxAge === '19' ? ' selected' : '') + '>19 Yaş Altı (Gençler)</option>' +
        '<option value="21"' + (ui.scoutMaxAge === '21' ? ' selected' : '') + '>21 Yaş Altı (U21)</option>' +
        '<option value="24"' + (ui.scoutMaxAge === '24' ? ' selected' : '') + '>24 Yaş Altı</option>' +
        '<option value="all"' + (ui.scoutMaxAge === 'all' ? ' selected' : '') + '>Tüm Yaşlar</option>' +
      '</select>' +
      '<select id="scout-special-sel" class="select">' +
        '<option value="all"' + (ui.scoutSpecial === 'all' ? ' selected' : '') + '>Tüm Oyuncular</option>' +
        '<option value="scouted"' + (ui.scoutSpecial === 'scouted' ? ' selected' : '') + '>Gözlemlenenler</option>' +
        '<option value="wonderkid"' + (ui.scoutSpecial === 'wonderkid' ? ' selected' : '') + '>Yüksek Potansiyel Adayı</option>' +
        '<option value="expiring"' + (ui.scoutSpecial === 'expiring' ? ' selected' : '') + '>Sözleşmesi Bitenler</option>' +
      '</select>' +
      '<select id="scout-sort-sel" class="select">' +
        '<option value="pot"' + (ui.scoutSort === 'pot' ? ' selected' : '') + '>Sırala: Potansiyel</option>' +
        '<option value="ovr"' + (ui.scoutSort === 'ovr' ? ' selected' : '') + '>Sırala: OVR</option>' +
        '<option value="age"' + (ui.scoutSort === 'age' ? ' selected' : '') + '>Sırala: En Genç</option>' +
        '<option value="value"' + (ui.scoutSort === 'value' ? ' selected' : '') + '>Sırala: Değer</option>' +
      '</select>' +
    '</div>';

    html += '<div class="panel"><div class="panel-body tight"><div class="data-table-wrap"><table class="data-table">' +
      '<thead><tr>' +
        '<th>Oyuncu</th><th>Mevki</th><th>Kulüp</th><th class="center-col">Yaş</th>' +
        '<th class="center-col">OVR</th><th class="center-col">POT</th><th>Gizli Özellikler</th>' +
        '<th class="num-col">Piyasa Değeri</th><th>Sözleşme</th><th class="num-col">Aksiyonlar</th>' +
      '</tr></thead><tbody>' +
      (shown.length === 0
        ? '<tr><td colspan="10"><div class="empty-state">Filtreye uyan oyuncu bulunamadı.</div></td></tr>'
        : shown.map(function (p) {
            var traitsCell = '';
            if (p.scoutLevel >= 2) {
              traitsCell = (p.traits || []).length
                ? p.traits.map(function (tid) {
                    var td = FA26.Data.TRAITS[tid];
                    return td ? '<span class="badge badge-' + td.tone + '">' + esc(td.name) + '</span>' : '';
                  }).join(' ')
                : '<span class="muted" style="font-size:11px;">Standart</span>';
            } else if (p.scoutLevel === 1 && p.traits && p.traits.length) {
              var td1 = FA26.Data.TRAITS[p.traits[0]];
              traitsCell = (td1 ? '<span class="badge badge-' + td1.tone + '">' + esc(td1.name) + '</span> ' : '') + '<span class="badge badge-muted">?</span>';
            } else {
              traitsCell = '<span class="badge badge-muted">? Gözlemlenmedi</span>';
            }

            return '<tr>' +
              '<td class="clickable" data-open-player="' + esc(p.id) + '">' +
                '<div style="display:flex;align-items:center;gap:8px;">' +
                  FA26.Graphics.renderFlag(p.country, 18) +
                  '<span style="font-weight:700;">' + esc(p.name) + '</span>' +
                '</div>' +
              '</td>' +
              '<td>' + posBadgeHtml(p.pos) + '</td>' +
              '<td>' + clubMiniHtml(p.clubId, 18) + '</td>' +
              '<td class="center-col tabular">' + p.age + '</td>' +
              '<td class="center-col"><span class="ovr-pill ' + ovrClass(p.ovr) + '">' + p.ovr + '</span></td>' +
              '<td class="center-col">' + formatPotDisplay(p) + '</td>' +
              '<td>' + traitsCell + '</td>' +
              '<td class="num-col emerald" style="font-weight:700;">' + fmtMoney(p.value) + '</td>' +
              '<td>' + contractText(p) + '</td>' +
              '<td class="num-col" style="white-space:nowrap;">' +
                (p.scoutLevel < 2
                  ? '<button class="btn btn-sm btn-ice" data-scout-player="' + esc(p.id) + '"' + (state.agency.scoutPoints <= 0 ? ' disabled' : '') + '>◎ Gözlemle</button> '
                  : '') +
                '<button class="btn btn-sm btn-primary" data-open-sign="' + esc(p.id) + '">+ Ajansa Kat</button>' +
              '</td>' +
            '</tr>';
          }).join('')) +
    '</tbody></table></div></div></div>';

    root.innerHTML = html;

    /* Filtre olay bağlayıcıları */
    var sInp = $('scout-search-inp');
    if (sInp) {
      sInp.addEventListener('input', function () {
        ui.scoutSearch = sInp.value;
        renderScout(root);
        var re = $('scout-search-inp');
        if (re) { re.focus(); re.setSelectionRange(re.value.length, re.value.length); }
      });
    }
    bindSelect('scout-league-sel', 'scoutLeague', function () { renderScout(root); });
    bindSelect('scout-pos-sel', 'scoutPos', function () { renderScout(root); });
    bindSelect('scout-age-sel', 'scoutMaxAge', function () { renderScout(root); });
    bindSelect('scout-special-sel', 'scoutSpecial', function () { renderScout(root); });
    bindSelect('scout-sort-sel', 'scoutSort', function () { renderScout(root); });
  }

  function bindSelect(id, uiKey, cb) {
    var el = $(id);
    if (!el) return;
    el.addEventListener('change', function () {
      ui[uiKey] = el.value;
      cb();
    });
  }

  /* =========================================================================
   * EKRAN 4: TRANSFER & PAZARLIK MASASI
   * ========================================================================= */
  function renderTransfers(root) {
    var win = FA26.Simulation.getTransferWindowStatus(state.week);
    var negs = state.negotiations;
    var openNegs = negs.filter(function (n) { return n.status === 'open'; });

    if (!ui.selectedNegId || !negs.some(function (n) { return n.id === ui.selectedNegId; })) {
      ui.selectedNegId = openNegs.length ? openNegs[0].id : (negs.length ? negs[0].id : null);
    }
    var activeNeg = negs.find(function (n) { return n.id === ui.selectedNegId; }) || null;

    var html = '' +
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">Transfer &amp; Pazarlık Masası</h1>' +
          '<p class="page-subtitle">Dönem Durumu: <strong>' + win.label + '</strong> · Bonservis, maaş, menajer komisyonu, serbest kalma ve sonraki satış payını canlı pazarlık et.</p>' +
        '</div>' +
        '<button class="btn btn-primary" id="btn-start-pitch">+ Oyuncunu Kulüplere Öner</button>' +
      '</div>' +

      '<div class="grid-neg" style="margin-bottom:20px;">' +
        /* Sol Liste: Aktif & Geçmiş Pazarlıklar */
        '<div class="panel">' +
          '<div class="panel-header"><h2 class="panel-title">Görüşmeler (' + openNegs.length + ' Açık)</h2></div>' +
          '<div class="panel-body tight" style="max-height:580px;overflow-y:auto;">' +
            (negs.length === 0
              ? '<div class="empty-state"><h4>Açık Pazarlık Yok</h4><p>"+ Oyuncunu Kulüplere Öner" butonuyla hemen bir kulüple masaya otur!</p></div>'
              : negs.map(function (n) {
                  var p = state.players[n.playerId];
                  var toCl = n.toClubId ? state.clubs[n.toClubId] : null;
                  if (!p || !toCl) return '';
                  var typeBadge = n.type === 'loan' ? '<span class="badge badge-ice">KİRALIK</span>' :
                                  n.type === 'renewal' ? '<span class="badge badge-purple">YENİLEME</span>' :
                                  (n.direction === 'incoming' ? '<span class="badge badge-gold">GELEN TEKLİF</span>' : '<span class="badge badge-emerald">TRANSFER</span>');
                  var statusTxt = n.status === 'open' ? ('<span class="tabular muted">Sabır %' + n.patience + '</span>') :
                                  n.status === 'accepted' ? '<span class="badge badge-emerald">İMZALANDI</span>' :
                                  n.status === 'rejected' ? '<span class="badge badge-crimson">İPTAL</span>' : '<span class="badge badge-muted">SÜRESİ DOLDU</span>';

                  return '<div class="neg-list-item ' + (n.id === ui.selectedNegId ? 'active' : '') + '" data-select-neg="' + esc(n.id) + '">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;">' + typeBadge + statusTxt + '</div>' +
                    '<div style="font-weight:800;font-size:13.5px;">' + esc(p.name) + ' <span class="muted" style="font-weight:600;">(' + p.ovr + ' OVR)</span></div>' +
                    '<div style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-secondary);">' +
                      FA26.Graphics.renderClubCrest(toCl, 18) + '<span>' + esc(toCl.name) + '</span>' +
                    '</div>' +
                    '<div class="tabular" style="font-size:11.5px;color:var(--emerald-bright);">' +
                      (n.type !== 'renewal' ? (fmtMoney(n.terms.fee) + ' · ') : '') + fmtMoney(n.terms.wage) + '/hf · %' + n.terms.commissionPct + ' kom.' +
                    '</div>' +
                  '</div>';
                }).join('')) +
          '</div>' +
        '</div>' +

        /* Sağ Panel: İnteraktif Pazarlık Masası */
        '<div class="panel" id="negotiation-stage">' +
          (activeNeg ? renderNegotiationWorkspace(activeNeg) : '<div class="empty-state"><h4>Pazarlık Masası Hazır</h4><p>Soldan bir görüşme seç veya kendi oyuncularından birini ilgilenen kulüplere önererek masayı aç.</p></div>') +
        '</div>' +
      '</div>' +

      /* Alt Panel: 6 Ligin Son Transferleri */
      '<div class="panel">' +
        '<div class="panel-header"><h2 class="panel-title">⇄ Avrupa &amp; Süper Lig — Son Transfer Hareketleri</h2></div>' +
        '<div class="panel-body tight"><div class="data-table-wrap"><table class="data-table">' +
          '<thead><tr><th>Hafta</th><th>Oyuncu</th><th>Eski Kulüp</th><th>Yeni Kulüp</th><th class="num-col">Bonservis</th><th>Tür</th></tr></thead><tbody>' +
          (state.transferLog.length === 0
            ? '<tr><td colspan="6" class="center-col muted" style="padding:18px;">Henüz tamamlanan transfer kaydı yok.</td></tr>'
            : state.transferLog.slice(0, 14).map(function (tr) {
                return '<tr class="' + (tr.isAgency ? 'highlight-row' : '') + '">' +
                  '<td class="tabular muted">S' + tr.season + ' · H' + tr.week + '</td>' +
                  '<td style="font-weight:700;">' + (tr.isAgency ? '<span class="gold">★</span> ' : '') + esc(tr.playerName) + '</td>' +
                  '<td>' + clubMiniHtml(tr.fromClubId, 18) + '</td>' +
                  '<td>' + clubMiniHtml(tr.toClubId, 18) + '</td>' +
                  '<td class="num-col emerald" style="font-weight:700;">' + (tr.fee > 0 ? fmtMoney(tr.fee) : 'Bedelsiz') + '</td>' +
                  '<td>' + (tr.type === 'loan' ? '<span class="badge badge-ice">Kiralık</span>' : tr.fee > 0 ? '<span class="badge badge-gold">Transfer</span>' : '<span class="badge badge-emerald">Serbest</span>') + '</td>' +
                '</tr>';
              }).join('')) +
        '</tbody></table></div></div>' +
      '</div>';

    root.innerHTML = html;

    var pitchBtn = $('btn-start-pitch');
    if (pitchBtn) {
      pitchBtn.addEventListener('click', function () {
        if (!state.agency.clientIds.length) {
          showToast('Önce ajansına en az bir oyuncu katmalısın.', 'gold');
          return;
        }
        openPitchClubModal(state.agency.clientIds[0]);
      });
    }

    if (activeNeg && activeNeg.status === 'open') {
      bindNegotiationSliders(activeNeg);
    }
  }

  function renderNegotiationWorkspace(neg) {
    var p = state.players[neg.playerId];
    var fromCl = neg.fromClubId ? state.clubs[neg.fromClubId] : null;
    var toCl = neg.toClubId ? state.clubs[neg.toClubId] : null;
    if (!p || !toCl) return '<div class="empty-state">Veri bulunamadı.</div>';

    var roleEst = FA26.Simulation.estimateClubRole(p, toCl, state);
    var patColor = neg.patience >= 60 ? '#10b981' : neg.patience >= 30 ? '#f59e0b' : '#ef4444';
    var t = neg.terms;
    var isOpen = neg.status === 'open';
    var canNegotiateFee = neg.type === 'transfer' && !!neg.fromClubId;
    var feeMin = canNegotiateFee ? Math.max(50000, Math.round(t.fee * 0.45)) : 0;
    var feeMax = canNegotiateFee ? Math.max(t.fee * 2, Math.round(p.value * 2.4), 500000) : 0;
    var feeStep = feeMax >= 20000000 ? 250000 : feeMax >= 3000000 ? 100000 : 25000;

    var wageMin = Math.max(1500, Math.round(t.wage * 0.5));
    var wageMax = Math.max(15000, Math.round(t.wage * 2.2));
    var wageStep = wageMax >= 80000 ? 1000 : 500;

    var clauseMax = Math.max(5000000, Math.round(Math.max(t.releaseClause, p.value * 3.5)));
    var clauseStep = clauseMax >= 30000000 ? 500000 : 250000;

    var estComm = calcPreviewCommission(neg.type, t.fee, t.wage, t.commissionPct);
    var lastClubMsg = '';
    for (var i = neg.history.length - 1; i >= 0; i--) {
      if (neg.history[i].sender === 'club') { lastClubMsg = neg.history[i].text; break; }
    }

    return '' +
      '<div class="panel-header">' +
        '<div style="display:flex;align-items:center;gap:12px;">' +
          '<div class="portrait-frame sm">' + FA26.Graphics.renderPlayerPortrait(p, fromCl, 38) + '</div>' +
          '<div>' +
            '<div style="font-size:15px;font-weight:800;">' + esc(p.name) + ' · ' + posBadgeHtml(p.pos) + ' <span class="ovr-pill ' + ovrClass(p.ovr) + '">' + p.ovr + '</span> ' + formatPotDisplay(p) + '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;margin-top:4px;font-size:12px;color:var(--text-secondary);">' +
              (fromCl ? FA26.Graphics.renderClubCrest(fromCl, 18) + ' ' + esc(fromCl.name) : 'Serbest Oyuncu') +
              ' <strong class="emerald">→</strong> ' +
              FA26.Graphics.renderClubCrest(toCl, 18) + ' <strong>' + esc(toCl.name) + '</strong>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div style="text-align:right;">' +
          '<div style="font-size:10.5px;color:var(--text-muted);font-weight:700;">TAHMİNİ KOMİSYONUN</div>' +
          '<div id="neg-comm-preview" class="emerald tabular" style="font-size:18px;font-weight:900;">+' + fmtMoney(estComm) + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="panel-body">' +
        /* Oynama Süresi Tahmini (Stratejik Uyarı) */
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 13px;margin-bottom:14px;border-radius:8px;background:rgba(8,13,25,0.7);border:1px solid var(--border-subtle);">' +
          '<div>' +
            '<span class="badge badge-' + roleEst.tone + '">' + esc(roleEst.label) + '</span>' +
            '<span style="margin-left:8px;font-size:12.5px;color:var(--text-secondary);">' + esc(roleEst.note) + '</span>' +
          '</div>' +
          '<span class="muted tabular" style="font-size:11.5px;white-space:nowrap;">Kulüp Bütçesi: ' + fmtMoney(toCl.transferBudget) + '</span>' +
        '</div>' +

        /* Kulüp Sabır Çubuğu, Güven Puanı & Direktör Mesajı */
        '<div class="patience-box" style="margin-bottom:16px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;font-weight:700;">' +
            '<span>KULÜP SABIR ÇUBUĞU (Tur ' + neg.round + ' · Son Hafta: H' + neg.expiresWeek + ')</span>' +
            '<div style="display:flex;align-items:center;gap:8px;">' +
              trustBadgeHtml(toCl.id) +
              '<span class="tabular" style="color:' + patColor + ';">Sabır %' + neg.patience + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="patience-track"><div class="patience-fill" style="width:' + neg.patience + '%;background:' + patColor + ';"></div></div>' +
          (lastClubMsg ? '<div class="director-quote">' + esc(lastClubMsg) + '</div>' : '') +
        '</div>' +

        /* Pazarlık Maddeleri (Slider & Kontroller) */
        '<div class="grid-2" style="gap:12px;margin-bottom:16px;">' +
          '<div class="neg-control">' +
            '<div class="neg-control-top">' +
              '<label for="neg-fee">Bonservis Bedeli (Piyasa: ' + fmtMoney(p.value) + ')</label>' +
              '<span id="neg-fee-val" class="neg-val emerald tabular">' + (canNegotiateFee ? fmtMoney(t.fee) : (neg.type === 'loan' ? fmtMoney(t.fee) + ' (Kiralama)' : '€0 (Bedelsiz / Yenileme)')) + '</span>' +
            '</div>' +
            (canNegotiateFee
              ? '<input id="neg-fee" type="range" min="' + feeMin + '" max="' + feeMax + '" step="' + feeStep + '" value="' + t.fee + '"' + (!isOpen ? ' disabled' : '') + ' />'
              : '<input id="neg-fee" type="hidden" value="' + t.fee + '" /><span class="muted" style="font-size:11.5px;">Bu anlaşma türünde bonservis sabit.</span>') +
          '</div>' +

          '<div class="neg-control">' +
            '<div class="neg-control-top">' +
              '<label for="neg-wage">Haftalık Oyuncu Maaşı</label>' +
              '<span id="neg-wage-val" class="neg-val ice tabular">' + fmtMoney(t.wage) + ' / hf</span>' +
            '</div>' +
            '<input id="neg-wage" type="range" min="' + wageMin + '" max="' + wageMax + '" step="' + wageStep + '" value="' + t.wage + '"' + (!isOpen ? ' disabled' : '') + ' />' +
          '</div>' +

          '<div class="neg-control">' +
            '<div class="neg-control-top">' +
              '<label for="neg-comm">Menajer Komisyonu (%)</label>' +
              '<span id="neg-comm-val" class="neg-val gold tabular">%' + t.commissionPct + '</span>' +
            '</div>' +
            '<input id="neg-comm" type="range" min="4" max="20" step="0.5" value="' + t.commissionPct + '"' + (!isOpen ? ' disabled' : '') + ' />' +
          '</div>' +

          '<div class="neg-control">' +
            '<div class="neg-control-top">' +
              '<label for="neg-clause">Serbest Kalma Bedeli</label>' +
              '<span id="neg-clause-val" class="neg-val tabular">' + (t.releaseClause > 0 ? fmtMoney(t.releaseClause) : 'Yok') + '</span>' +
            '</div>' +
            (neg.type !== 'loan'
              ? '<input id="neg-clause" type="range" min="0" max="' + clauseMax + '" step="' + clauseStep + '" value="' + t.releaseClause + '"' + (!isOpen ? ' disabled' : '') + ' />'
              : '<input id="neg-clause" type="hidden" value="0" /><span class="muted" style="font-size:11.5px;">Kiralık anlaşmada uygulanmaz.</span>') +
          '</div>' +

          '<div class="neg-control">' +
            '<div class="neg-control-top">' +
              '<label for="neg-sellon">Sonraki Satıştan Pay (%)</label>' +
              '<span id="neg-sellon-val" class="neg-val purple tabular">%' + t.sellOnPct + '</span>' +
            '</div>' +
            (neg.type === 'transfer'
              ? '<input id="neg-sellon" type="range" min="0" max="30" step="1" value="' + t.sellOnPct + '"' + (!isOpen ? ' disabled' : '') + ' />'
              : '<input id="neg-sellon" type="hidden" value="0" /><span class="muted" style="font-size:11.5px;">Sadece kalıcı transferlerde geçerli.</span>') +
          '</div>' +

          '<div class="neg-control">' +
            '<div class="neg-control-top">' +
              '<label for="neg-years">Sözleşme Süresi</label>' +
              '<span id="neg-years-val" class="neg-val tabular">' + t.contractYears + ' Yıl</span>' +
            '</div>' +
            (neg.type !== 'loan'
              ? '<input id="neg-years" type="range" min="1" max="5" step="1" value="' + t.contractYears + '"' + (!isOpen ? ' disabled' : '') + ' />'
              : '<input id="neg-years" type="hidden" value="1" /><span class="muted" style="font-size:11.5px;">Sezon sonuna kadar (1 Sezon).</span>') +
          '</div>' +
        '</div>' +

        /* Aksiyon Butonları */
        (isOpen
          ? '<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border-subtle);">' +
              '<button class="btn btn-danger" data-neg-reject="' + esc(neg.id) + '">Masadan Kalk (Reddet)</button>' +
              '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
                '<button class="btn btn-ice" id="btn-neg-counter" data-neg-id="' + esc(neg.id) + '">⇄ Karşı Teklifi Sun</button>' +
                '<button class="btn btn-primary" data-neg-accept="' + esc(neg.id) + '">✓ Mevcut Şartları Kabul Et &amp; İmzala</button>' +
              '</div>' +
            '</div>'
          : '<div style="padding:10px 14px;background:rgba(148,163,184,0.1);border-radius:8px;font-weight:700;text-align:center;">Bu görüşme sonuçlandı (' + (neg.status === 'accepted' ? 'İmzalandı ✓' : neg.status === 'rejected' ? 'İptal Edildi' : 'Süresi Doldu') + ').</div>') +

        /* Görüşme Geçmişi */
        '<div style="margin-top:16px;">' +
          '<div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px;">Görüşme Kaydı</div>' +
          '<div style="display:flex;flex-direction:column;gap:6px;max-height:160px;overflow-y:auto;">' +
            neg.history.slice().reverse().map(function (h) {
              var cls = h.sender === 'agent' ? 'border-left:3px solid var(--emerald);' : (h.sender === 'club' ? 'border-left:3px solid var(--ice);' : 'border-left:3px solid var(--text-muted);');
              return '<div style="padding:7px 10px;background:rgba(6,10,19,0.55);border-radius:4px;font-size:12px;' + cls + '">' + esc(h.text) + '</div>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function calcPreviewCommission(type, fee, wage, commPct) {
    if (type === 'transfer') {
      return fee > 0 ? Math.round(fee * (commPct / 100)) : Math.round(wage * 52 * (commPct / 100) * 0.65);
    }
    if (type === 'loan') {
      return Math.round(Math.max(35000, fee * 0.25 + wage * 5));
    }
    return Math.round(wage * 52 * (commPct / 100) * 0.55);
  }

  function bindNegotiationSliders(neg) {
    var feeEl = $('neg-fee');
    var wageEl = $('neg-wage');
    var commEl = $('neg-comm');
    var clauseEl = $('neg-clause');
    var sellEl = $('neg-sellon');
    var yrsEl = $('neg-years');

    function syncLabels() {
      var fee = feeEl ? Number(feeEl.value) : 0;
      var wage = wageEl ? Number(wageEl.value) : neg.terms.wage;
      var comm = commEl ? Number(commEl.value) : neg.terms.commissionPct;
      var clause = clauseEl ? Number(clauseEl.value) : 0;
      var sellOn = sellEl ? Number(sellEl.value) : 0;
      var yrs = yrsEl ? Number(yrsEl.value) : neg.terms.contractYears;

      if ($('neg-fee-val') && feeEl && feeEl.type === 'range') $('neg-fee-val').textContent = fmtMoney(fee);
      if ($('neg-wage-val')) $('neg-wage-val').textContent = fmtMoney(wage) + ' / hf';
      if ($('neg-comm-val')) $('neg-comm-val').textContent = '%' + comm;
      if ($('neg-clause-val')) $('neg-clause-val').textContent = clause > 0 ? fmtMoney(clause) : 'Yok';
      if ($('neg-sellon-val')) $('neg-sellon-val').textContent = '%' + sellOn;
      if ($('neg-years-val')) $('neg-years-val').textContent = yrs + ' Yıl';
      if ($('neg-comm-preview')) {
        $('neg-comm-preview').textContent = '+' + fmtMoney(calcPreviewCommission(neg.type, fee, wage, comm));
      }
    }

    [feeEl, wageEl, commEl, clauseEl, sellEl, yrsEl].forEach(function (el) {
      if (el && el.type === 'range') el.addEventListener('input', syncLabels);
    });

    var counterBtn = $('btn-neg-counter');
    if (counterBtn) {
      counterBtn.addEventListener('click', function () {
        var proposed = {
          fee: feeEl ? Number(feeEl.value) : 0,
          wage: wageEl ? Number(wageEl.value) : neg.terms.wage,
          commissionPct: commEl ? Number(commEl.value) : neg.terms.commissionPct,
          releaseClause: clauseEl ? Number(clauseEl.value) : 0,
          sellOnPct: sellEl ? Number(sellEl.value) : 0,
          contractYears: yrsEl ? Number(yrsEl.value) : neg.terms.contractYears
        };
        var res = FA26.Simulation.submitCounterOffer(state, neg.id, proposed);
        persistAuto();
        updateChrome();
        renderMain();
        showToast(res.message, res.accepted ? '' : (res.collapsed ? 'crimson' : 'gold'));
      });
    }
  }

  /* =========================================================================
   * EKRAN 5: LİGLER & PUAN DURUMU (2 KADEMELİ LİG + KÜME DÜŞME / YÜKSELME)
   * ========================================================================= */
  function renderLeagues(root) {
    var tierLeagues = state.leagues.filter(function (lg) { return (lg.tier || 1) === ui.leagueTier; });
    if (!tierLeagues.length) tierLeagues = state.leagues;
    var league = tierLeagues.find(function (lg) { return lg.id === ui.selectedLeagueId; }) || tierLeagues[0];
    ui.selectedLeagueId = league.id;

    var maxFixtureWeek = (league.clubCount - 1) * 2;
    if (!ui.leagueFixtureWeek || ui.leagueFixtureWeek > maxFixtureWeek) {
      ui.leagueFixtureWeek = Math.min(state.week, maxFixtureWeek);
    }

    var zoneLegend = league.tier === 2
      ? '<span class="badge badge-emerald">▲ İlk 2 Takım 1. Lige Yükselir</span>'
      : '<span class="badge badge-crimson">▼ Son 2 Takım 2. Lige Düşer</span>';

    var html = '' +
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">Ligler &amp; Puan Durumu (1. &amp; 2. Kademe)</h1>' +
          '<p class="page-subtitle">6 Ülke × 2 Kademe = 12 Lig (178 Kulüp) · Her sezon sonu otomatik küme düşme/yükselme ve yayın geliri güncellemesi yapılır.</p>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<div class="pill-tabs">' +
            '<button class="pill-tab ' + (ui.leagueTier === 1 ? 'active' : '') + '" data-lg-tier="1">1. Ligler (Üst)</button>' +
            '<button class="pill-tab ' + (ui.leagueTier === 2 ? 'active' : '') + '" data-lg-tier="2">2. Ligler (Alt)</button>' +
          '</div>' +
          '<div class="pill-tabs">' +
            '<button class="pill-tab ' + (ui.leagueSubTab === 'table' ? 'active' : '') + '" data-lg-sub="table">Puan Durumu</button>' +
            '<button class="pill-tab ' + (ui.leagueSubTab === 'scorers' ? 'active' : '') + '" data-lg-sub="scorers">Gol &amp; Asist</button>' +
            '<button class="pill-tab ' + (ui.leagueSubTab === 'fixtures' ? 'active' : '') + '" data-lg-sub="fixtures">Fikstür</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* 6 Ülke Lig Seçici Şeridi */
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;">' +
        tierLeagues.map(function (lg) {
          var isAct = lg.id === league.id;
          return '<button class="btn ' + (isAct ? 'btn-primary' : '') + '" data-select-league="' + lg.id + '">' +
            FA26.Graphics.renderFlag(lg.country, 18) + ' ' + esc(lg.shortName) +
            ' <span style="opacity:0.7;font-size:11px;">(' + lg.prestige + ')</span>' +
          '</button>';
        }).join('') +
      '</div>';

    if (ui.leagueSubTab === 'table') {
      FA26.MatchEngine.sortLeagueTable(league, state);
      html += '<div class="panel">' +
        '<div class="panel-header">' +
          '<h2 class="panel-title">' + FA26.Graphics.renderFlag(league.country, 20) + ' ' + esc(league.name) + ' — Puan Durumu</h2>' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            zoneLegend +
            '<span class="badge badge-ice">Prestij: ' + league.prestige + ' · ' + league.clubCount + ' Kulüp</span>' +
          '</div>' +
        '</div>' +
        '<div class="panel-body tight"><div class="data-table-wrap"><table class="data-table">' +
          '<thead><tr>' +
            '<th class="center-col">#</th><th>Kulüp</th><th class="center-col">O</th><th class="center-col">G</th><th class="center-col">B</th><th class="center-col">M</th>' +
            '<th class="center-col">A</th><th class="center-col">Y</th><th class="center-col">Av</th><th class="center-col">P</th>' +
            '<th>Son 5</th><th class="num-col">Güç</th><th class="num-col">Transfer Bütçesi</th>' +
          '</tr></thead><tbody>' +
          league.table.map(function (row, idx) {
            var cl = state.clubs[row.clubId];
            if (!cl) return '';
            var gd = row.gf - row.ga;
            var hasMyClient = cl.rosterIds.some(function (pid) { return state.agency.clientIds.indexOf(pid) !== -1; });
            var isPromoteZone = league.tier === 2 && idx < (league.promoteCount || 2);
            var isRelegateZone = league.tier === 1 && idx >= league.table.length - (league.relegateCount || 2);
            var zoneStyle = idx === 0 ? 'color:#fbbf24;font-weight:900;'
              : isPromoteZone ? 'color:#34d399;font-weight:900;'
              : (league.tier === 1 && idx < 4) ? 'color:#34d399;font-weight:800;'
              : isRelegateZone ? 'color:#f87171;font-weight:900;' : '';
            var rowBorder = isPromoteZone ? 'box-shadow:inset 3px 0 0 #10b981;' : isRelegateZone ? 'box-shadow:inset 3px 0 0 #ef4444;' : '';
            var formHtml = '<div class="form-dots">' + row.form.map(function (f) {
              var trL = f === 'W' ? 'G' : f === 'D' ? 'B' : 'M';
              return '<span class="form-dot ' + f + '">' + trL + '</span>';
            }).join('') + '</div>';

            return '<tr class="clickable ' + (hasMyClient || cl.ownedByUser ? 'highlight-row' : '') + '" style="' + rowBorder + '" data-open-club="' + esc(cl.id) + '">' +
              '<td class="center-col tabular" style="' + zoneStyle + '">' + (idx + 1) + (isPromoteZone ? ' ▲' : isRelegateZone ? ' ▼' : '') + '</td>' +
              '<td>' + clubMiniHtml(cl.id, 22) + (hasMyClient ? ' <span class="badge badge-gold" style="margin-left:5px;">★ Oyuncun</span>' : '') + '</td>' +
              '<td class="center-col tabular">' + row.p + '</td>' +
              '<td class="center-col tabular">' + row.w + '</td>' +
              '<td class="center-col tabular">' + row.d + '</td>' +
              '<td class="center-col tabular">' + row.l + '</td>' +
              '<td class="center-col tabular">' + row.gf + '</td>' +
              '<td class="center-col tabular">' + row.ga + '</td>' +
              '<td class="center-col tabular ' + (gd > 0 ? 'emerald' : gd < 0 ? 'crimson' : '') + '">' + (gd > 0 ? '+' : '') + gd + '</td>' +
              '<td class="center-col tabular" style="font-size:14px;font-weight:900;">' + row.pts + '</td>' +
              '<td>' + (row.form.length ? formHtml : '<span class="muted">-</span>') + '</td>' +
              '<td class="num-col"><span class="ovr-pill ' + ovrClass(cl.reputation) + '">' + cl.reputation + '</span></td>' +
              '<td class="num-col muted">' + fmtMoney(cl.transferBudget) + '</td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div></div></div>';
    } else if (ui.leagueSubTab === 'scorers') {
      var lgPlayers = [];
      for (var c = 0; c < league.clubIds.length; c++) {
        var rIds = state.clubs[league.clubIds[c]].rosterIds;
        for (var r = 0; r < rIds.length; r++) {
          var pl = state.players[rIds[r]];
          if (pl) lgPlayers.push(pl);
        }
      }
      var topGoals = lgPlayers.slice().sort(function (a, b) { return (b.stats.goals - a.stats.goals) || (b.ovr - a.ovr); }).slice(0, 15);
      var topAssists = lgPlayers.slice().sort(function (a, b) { return (b.stats.assists - a.stats.assists) || (b.ovr - a.ovr); }).slice(0, 15);

      html += '<div class="grid-2">' +
        renderLeaderboardCard('Gol Krallığı — ' + league.shortName, topGoals, 'goals', 'Gol') +
        renderLeaderboardCard('Asist Krallığı — ' + league.shortName, topAssists, 'assists', 'Asist') +
      '</div>';
    } else {
      var wk = ui.leagueFixtureWeek;
      var wkFixes = league.fixtures.filter(function (f) { return f.week === wk; });
      html += '<div class="panel">' +
        '<div class="panel-header">' +
          '<h2 class="panel-title">' + esc(league.shortName) + ' — Hafta ' + wk + ' Fikstürü</h2>' +
          '<div style="display:flex;gap:6px;align-items:center;">' +
            '<button class="btn btn-sm" data-fix-week="' + Math.max(1, wk - 1) + '">◀ Önceki</button>' +
            '<span class="badge badge-ice tabular">Hafta ' + wk + ' / ' + maxFixtureWeek + '</span>' +
            '<button class="btn btn-sm" data-fix-week="' + Math.min(maxFixtureWeek, wk + 1) + '">Sonraki ▶</button>' +
          '</div>' +
        '</div>' +
        '<div class="panel-body tight"><div class="data-table-wrap"><table class="data-table">' +
          '<thead><tr><th>Ev Sahibi</th><th class="center-col">Skor</th><th>Deplasman</th><th class="center-col">xG</th><th class="num-col">Maç Merkezi</th></tr></thead><tbody>' +
          wkFixes.map(function (f) {
            var hc = state.clubs[f.homeId];
            var ac = state.clubs[f.awayId];
            var isClientFix = hasClientInFixture(f);
            return '<tr class="' + (isClientFix ? 'highlight-row' : '') + '">' +
              '<td>' + clubMiniHtml(hc.id, 20) + '</td>' +
              '<td class="center-col"><span class="badge ' + (f.played ? 'badge-emerald' : 'badge-muted') + ' tabular" style="font-size:13px;">' + (f.played ? (f.homeGoals + ' - ' + f.awayGoals) : 'Oynanmadı') + '</span></td>' +
              '<td>' + clubMiniHtml(ac.id, 20) + '</td>' +
              '<td class="center-col tabular muted">' + (f.played ? (f.homeXG.toFixed(2) + ' - ' + f.awayXG.toFixed(2)) : '-') + '</td>' +
              '<td class="num-col">' +
                (f.week === state.week
                  ? '<button class="btn btn-sm btn-primary" data-watch-fixture="' + esc(f.id) + '">▶ ' + (f.played ? 'İstatistik' : 'Canlı İzle') + '</button>'
                  : '<span class="muted" style="font-size:11.5px;">Hafta ' + f.week + '</span>') +
              '</td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div></div></div>';
    }

    root.innerHTML = html;
  }

  function renderLeaderboardCard(title, list, statKey, colLabel) {
    return '<div class="panel">' +
      '<div class="panel-header"><h2 class="panel-title">' + esc(title) + '</h2></div>' +
      '<div class="panel-body tight"><div class="data-table-wrap"><table class="data-table">' +
        '<thead><tr><th>#</th><th>Oyuncu</th><th>Kulüp</th><th class="num-col">Maç</th><th class="num-col">' + colLabel + '</th></tr></thead><tbody>' +
        list.map(function (p, idx) {
          var isClient = state.agency.clientIds.indexOf(p.id) !== -1;
          return '<tr class="clickable ' + (isClient ? 'highlight-row' : '') + '" data-open-player="' + esc(p.id) + '">' +
            '<td class="tabular muted">' + (idx + 1) + '</td>' +
            '<td style="font-weight:700;">' + (isClient ? '<span class="gold">★</span> ' : '') + esc(p.name) + '</td>' +
            '<td>' + clubMiniHtml(p.clubId, 18) + '</td>' +
            '<td class="num-col muted">' + p.stats.apps + '</td>' +
            '<td class="num-col emerald" style="font-weight:900;font-size:14px;">' + p.stats[statKey] + '</td>' +
          '</tr>';
        }).join('') +
      '</tbody></table></div></div></div>';
  }

  /* =========================================================================
   * EKRAN 6: CANLI MAÇ MERKEZİ (HTML5 CANVAS 2D)
   * ========================================================================= */
  function getWeekFixtures(week) {
    var list = [];
    for (var l = 0; l < state.leagues.length; l++) {
      var lg = state.leagues[l];
      for (var f = 0; f < lg.fixtures.length; f++) {
        if (lg.fixtures[f].week === week) list.push(lg.fixtures[f]);
      }
    }
    return list;
  }

  function getClientsInFixture(fix) {
    var out = [];
    var hc = state.clubs[fix.homeId];
    var ac = state.clubs[fix.awayId];
    for (var i = 0; i < state.agency.clientIds.length; i++) {
      var pid = state.agency.clientIds[i];
      if ((hc && hc.rosterIds.indexOf(pid) !== -1) || (ac && ac.rosterIds.indexOf(pid) !== -1)) {
        if (state.players[pid]) out.push(state.players[pid]);
      }
    }
    return out;
  }

  function hasClientInFixture(fix) {
    return getClientsInFixture(fix).length > 0;
  }

  function findFixtureById(fid) {
    for (var l = 0; l < state.leagues.length; l++) {
      var fixes = state.leagues[l].fixtures;
      for (var f = 0; f < fixes.length; f++) {
        if (fixes[f].id === fid) return fixes[f];
      }
    }
    return null;
  }

  function renderMatchCenter(root) {
    var weekFixes = getWeekFixtures(state.week);
    /* Ajans oyuncularının maçlarını listenin en üstüne taşı */
    weekFixes.sort(function (a, b) {
      var ca = hasClientInFixture(a) ? 1 : 0;
      var cb = hasClientInFixture(b) ? 1 : 0;
      if (cb !== ca) return cb - ca;
      var repA = state.clubs[a.homeId].reputation + state.clubs[a.awayId].reputation;
      var repB = state.clubs[b.homeId].reputation + state.clubs[b.awayId].reputation;
      return repB - repA;
    });

    if (!weekFixes.length) {
      root.innerHTML = '<div class="page-header"><div><h1 class="page-title">Canlı Maç Merkezi (Canvas 2D)</h1><p class="page-subtitle">Bu hafta oynanacak lig maçı bulunmuyor (Sezon Sonu).</p></div></div>' +
        '<div class="panel"><div class="empty-state"><h4>Sezon Sonu Haftası</h4><p>Yeni sezon fikstürü için Haftayı İlerlet (Space) butonuna bas.</p></div></div>';
      return;
    }

    var currentFix = (ui.matchFixtureId && findFixtureById(ui.matchFixtureId)) || weekFixes[0];
    if (currentFix.week !== state.week) currentFix = weekFixes[0];
    ui.matchFixtureId = currentFix.id;

    /* Detaylı simülasyon sonucunu üret/önbellekten al */
    if (!ui.matchResultCache[currentFix.id]) {
      var mRng = FA26.RNG.create(FA26.RNG.hashString(currentFix.id + '_' + state.season + '_' + state.seed));
      ui.matchResultCache[currentFix.id] = FA26.MatchEngine.simulateMatch(currentFix, state, mRng, true);
    }
    var mRes = ui.matchResultCache[currentFix.id];
    var hc = state.clubs[currentFix.homeId];
    var ac = state.clubs[currentFix.awayId];
    var lg = FA26.Simulation.findLeague(state, currentFix.leagueId);
    var myClientsInMatch = getClientsInFixture(currentFix);

    var html = '' +
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">Canlı Maç Merkezi — 2D Taktik Radarı</h1>' +
          '<p class="page-subtitle">' + esc(lg ? lg.name : '') + ' · Hafta ' + state.week + ' · ' + esc(hc.stadiumName) + ' (' + hc.stadiumCapacity.toLocaleString('tr-TR') + ' kapasite)</p>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;">' +
          '<label for="match-fixture-sel" class="muted" style="font-size:12px;font-weight:700;">MAÇ SEÇ:</label>' +
          '<select id="match-fixture-sel" class="select" style="min-width:280px;">' +
            weekFixes.slice(0, 36).map(function (f) {
              var h = state.clubs[f.homeId];
              var a = state.clubs[f.awayId];
              var tag = hasClientInFixture(f) ? '★ ' : '';
              var sc = f.played ? (' [' + f.homeGoals + '-' + f.awayGoals + ']') : '';
              return '<option value="' + esc(f.id) + '"' + (f.id === currentFix.id ? ' selected' : '') + '>' +
                tag + esc(h.shortName) + ' vs ' + esc(a.shortName) + ' (' + esc(FA26.Simulation.findLeague(state, f.leagueId).shortName) + ')' + sc +
              '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
      '</div>';

    if (myClientsInMatch.length > 0) {
      html += '<div style="margin-bottom:12px;padding:8px 14px;border-radius:8px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.35);font-size:12.5px;display:flex;align-items:center;gap:10px;">' +
        '<span class="badge badge-gold">★ ALTIN HALKA TAKİBİ</span>' +
        '<span>Bu maçta sahadaki ajans oyuncuların altın halka ile vurgulanır: <strong>' +
          myClientsInMatch.map(function (p) { return esc(p.name) + ' (' + FA26.Data.POSITIONS[p.pos].code + ')'; }).join(', ') +
        '</strong></span>' +
      '</div>';
    }

    html += '<div class="grid-match">' +
      /* Sol Sütun: Skor Tabelası + Canvas 2D Saha + Kontroller + Canlı xG Grafiği */
      '<div style="display:flex;flex-direction:column;gap:14px;">' +
        '<div class="panel">' +
          '<div class="scoreboard-banner">' +
            '<div class="sb-team">' +
              FA26.Graphics.renderClubCrest(hc, 42) +
              '<div><div class="sb-team-name">' + esc(hc.name) + '</div><div class="sb-team-meta">' + esc(hc.tactic) + ' · Ev Sahibi</div></div>' +
            '</div>' +
            '<div class="sb-center">' +
              '<div class="sb-score tabular"><span id="mc-h-goals">0</span><span class="muted">-</span><span id="mc-a-goals">0</span></div>' +
              '<div id="mc-clock" class="sb-clock tabular">0\' · HAZIR</div>' +
            '</div>' +
            '<div class="sb-team away">' +
              '<div><div class="sb-team-name">' + esc(ac.name) + '</div><div class="sb-team-meta">' + esc(ac.tactic) + ' · Deplasman</div></div>' +
              FA26.Graphics.renderClubCrest(ac, 42) +
            '</div>' +
          '</div>' +

          '<div class="pitch-canvas-wrap"><canvas id="pitch-canvas"></canvas></div>' +

          '<div class="match-controls-bar">' +
            '<div style="display:flex;gap:8px;align-items:center;">' +
              '<button id="btn-mc-toggle" class="btn btn-sm btn-primary">▶ Maçı Başlat</button>' +
              '<button id="btn-mc-instant" class="btn btn-sm btn-gold">⏭ Maçı Bitir</button>' +
            '</div>' +
            '<div class="pill-tabs">' +
              '<button class="pill-tab" data-mc-speed="1">1x</button>' +
              '<button class="pill-tab active" data-mc-speed="2">2x</button>' +
              '<button class="pill-tab" data-mc-speed="4">4x</button>' +
              '<button class="pill-tab" data-mc-speed="8">8x</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* Canlı xG Momentum Grafiği */
        '<div class="panel">' +
          '<div class="panel-header">' +
            '<h2 class="panel-title">Canlı xG &amp; Maç Baskısı Momentum Grafiği</h2>' +
            '<span id="mc-xg-legend" class="muted" style="font-size:11.5px;">' + esc(hc.shortName) + ' vs ' + esc(ac.shortName) + '</span>' +
          '</div>' +
          '<div class="xg-canvas-wrap"><canvas id="xg-canvas"></canvas></div>' +
        '</div>' +
      '</div>' +

      /* Sağ Sütun: Canlı İstatistikler + Spiker Anlatımı + Kadrolar */
      '<div style="display:flex;flex-direction:column;gap:14px;">' +
        '<div class="panel">' +
          '<div class="panel-header"><h2 class="panel-title">Maç İstatistikleri</h2></div>' +
          '<div class="panel-body" id="mc-stats-box">' +
            renderMatchStatsBars(0, 0, mRes.homePossession, mRes.awayPossession, 0, 0, 0, 0, '#34d399', '#38bdf8') +
          '</div>' +
        '</div>' +

        '<div class="panel">' +
          '<div class="panel-header"><h2 class="panel-title">Canlı Spiker Anlatımı</h2></div>' +
          '<div class="panel-body">' +
            '<div id="match-commentary" class="commentary-feed">' +
              '<div class="comm-line"><span class="comm-min">0\'</span><span>Takımlar sahaya çıktı, ilk düdük bekleniyor!</span></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="panel">' +
          '<div class="panel-header"><h2 class="panel-title">İlk 11 &amp; Oyuncu Puanları</h2></div>' +
          '<div class="panel-body tight" id="mc-lineups-box">' + renderMatchLineups(mRes, currentFix.played) + '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

    root.innerHTML = html;

    /* Canvas 2D Maç Motorunu Bağla */
    if (ui.matchRenderer) ui.matchRenderer.destroy();
    ui.matchRenderer = FA26.MatchCanvas.create();
    ui.matchRenderer.attach($('pitch-canvas'), $('xg-canvas'));
    ui.matchRenderer.setSpeed(state.settings.defaultMatchSpeed || 2);

    var commFeed = $('match-commentary');

    ui.matchRenderer.loadMatch(currentFix, mRes, state, {
      onUpdate: function (snap) {
        if ($('mc-h-goals')) $('mc-h-goals').textContent = String(snap.homeGoals);
        if ($('mc-a-goals')) $('mc-a-goals').textContent = String(snap.awayGoals);
        if ($('mc-clock')) {
          $('mc-clock').textContent = snap.min >= 90 ? 'MS · 90\'' : (snap.min + '\' · ' + (snap.playing ? 'CANLI' : 'DURAKLATILDI'));
        }
        if ($('mc-stats-box')) {
          var tc = ui.matchRenderer ? ui.matchRenderer.getTeamColors() : { home: '#34d399', away: '#38bdf8' };
          $('mc-stats-box').innerHTML = renderMatchStatsBars(
            snap.homeXG, snap.awayXG,
            snap.homePossession, snap.awayPossession,
            snap.homeShots, snap.awayShots,
            snap.homeShotsOn, snap.awayShotsOn,
            tc.home, tc.away
          );
        }
        var toggleBtn = $('btn-mc-toggle');
        if (toggleBtn) {
          toggleBtn.textContent = snap.min >= 90 ? '✓ Maç Tamamlandı' : (snap.playing ? '⏸ Duraklat' : '▶ Devam Et');
          toggleBtn.disabled = snap.min >= 90;
        }
      },
      onEvent: function (evt) {
        if (!commFeed) return;
        var row = document.createElement('div');
        row.className = 'comm-line ' + (evt.type === 'goal' ? 'goal' : evt.type === 'card' ? 'card' : evt.type === 'injury' ? 'injury' : '');
        row.innerHTML = '<span class="comm-min">' + evt.min + '\'</span><span>' + esc(evt.text) + '</span>';
        commFeed.insertBefore(row, commFeed.firstChild);
      },
      onFinish: function (finalRes) {
        if (!currentFix.played) {
          FA26.MatchEngine.applyMatchResult(currentFix, finalRes, state);
          persistAuto();
          updateChrome();
          showToast('Maç Sonucu Kaydedildi: ' + hc.shortName + ' ' + finalRes.homeGoals + '-' + finalRes.awayGoals + ' ' + ac.shortName);
        }
        if ($('mc-lineups-box')) {
          $('mc-lineups-box').innerHTML = renderMatchLineups(finalRes, true);
        }
      }
    });

    /* Yüksek kontrastlı 2D saha renklerini xG başlığına da eşitle */
    var resolvedCols = ui.matchRenderer.getTeamColors();
    var xgLeg = $('mc-xg-legend');
    if (xgLeg) {
      xgLeg.innerHTML = '<span style="color:' + resolvedCols.home + ';font-weight:800;">● ' + esc(hc.shortName) + '</span>' +
        ' <span class="muted">vs</span> ' +
        '<span style="color:' + resolvedCols.away + ';font-weight:800;">● ' + esc(ac.shortName) + '</span>';
    }

    /* Zaten oynanmış maçsa doğrudan sonucu ve tam xG grafiğini göster */
    if (currentFix.played) {
      ui.matchRenderer.finishInstant();
    } else {
      /* Canlı izlemeye otomatik başla */
      ui.matchRenderer.play();
    }

    var sel = $('match-fixture-sel');
    if (sel) {
      sel.addEventListener('change', function () {
        ui.matchFixtureId = sel.value;
        renderMatchCenter(root);
      });
    }

    var toggleBtn = $('btn-mc-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        if (!ui.matchRenderer) return;
        if (ui.matchRenderer.isPlaying()) ui.matchRenderer.pause();
        else ui.matchRenderer.play();
      });
    }

    var instBtn = $('btn-mc-instant');
    if (instBtn) {
      instBtn.addEventListener('click', function () {
        if (ui.matchRenderer) ui.matchRenderer.finishInstant();
      });
    }

    var spdBtns = root.querySelectorAll('[data-mc-speed]');
    for (var s = 0; s < spdBtns.length; s++) {
      spdBtns[s].addEventListener('click', function () {
        var sp = Number(this.getAttribute('data-mc-speed'));
        if (ui.matchRenderer) ui.matchRenderer.setSpeed(sp);
        state.settings.defaultMatchSpeed = sp;
        for (var j = 0; j < spdBtns.length; j++) spdBtns[j].classList.toggle('active', spdBtns[j] === this);
      });
    }
  }

  function renderMatchStatsBars(hXG, aXG, hPos, aPos, hSh, aSh, hOn, aOn, hCol, aCol) {
    var hc = hCol || '#34d399';
    var ac = aCol || '#38bdf8';
    return '' +
      statCompareRow('Gol Beklentisi (xG)', hXG.toFixed(2), aXG.toFixed(2), hXG, aXG, hc, ac) +
      statCompareRow('Topla Oynama (%)', '%' + hPos, '%' + aPos, hPos, aPos, hc, ac) +
      statCompareRow('Toplam Şut', hSh, aSh, hSh, aSh, hc, ac) +
      statCompareRow('İsabetli Şut', hOn, aOn, hOn, aOn, hc, ac);
  }

  function statCompareRow(label, hTxt, aTxt, hNum, aNum, hCol, aCol) {
    var tot = (hNum + aNum) || 1;
    var hPct = Math.round((hNum / tot) * 100);
    return '<div class="stat-compare-row">' +
      '<div class="stat-compare-labels tabular"><span style="color:' + hCol + ';">' + hTxt + '</span><span class="muted" style="font-weight:600;font-size:11px;">' + label + '</span><span style="color:' + aCol + ';">' + aTxt + '</span></div>' +
      '<div class="stat-compare-bar"><div style="width:' + hPct + '%;background:' + hCol + ';"></div><div style="width:' + (100 - hPct) + '%;background:' + aCol + ';"></div></div>' +
    '</div>';
  }

  function renderMatchLineups(mRes, showRatings) {
    var hList = mRes.homeLineup.slice(0, 11);
    var aList = mRes.awayLineup.slice(0, 11);
    var rows = '';
    for (var i = 0; i < 11; i++) {
      var hp = hList[i];
      var ap = aList[i];
      var hClient = hp && state.agency.clientIds.indexOf(hp.id) !== -1;
      var aClient = ap && state.agency.clientIds.indexOf(ap.id) !== -1;
      rows += '<tr>' +
        '<td style="font-size:11.5px;' + (hClient ? 'color:#fbbf24;font-weight:800;' : '') + '">' + (hp ? (hClient ? '★ ' : '') + esc(hp.name) : '') + '</td>' +
        '<td class="center-col tabular" style="font-size:11.5px;font-weight:800;">' + (hp && showRatings ? hp.rating.toFixed(1) : (hp ? hp.ovr : '')) + '</td>' +
        '<td class="center-col tabular" style="font-size:11.5px;font-weight:800;">' + (ap && showRatings ? ap.rating.toFixed(1) : (ap ? ap.ovr : '')) + '</td>' +
        '<td style="text-align:right;font-size:11.5px;' + (aClient ? 'color:#fbbf24;font-weight:800;' : '') + '">' + (ap ? esc(ap.name) + (aClient ? ' ★' : '') : '') + '</td>' +
      '</tr>';
    }
    return '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Ev Sahibi</th><th class="center-col">' + (showRatings ? 'Puan' : 'OVR') + '</th><th class="center-col">' + (showRatings ? 'Puan' : 'OVR') + '</th><th style="text-align:right;">Deplasman</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  /* =========================================================================
   * EKRAN 7: KULÜP HİSSE BORSASI & KULÜP BAŞKANLIĞI (YGT MAKRO SİSTEMİ)
   * ========================================================================= */
  function renderMarket(root) {
    var port = FA26.Investments.getPortfolioTotals(state);
    var fin = FA26.Economy.getAgencyWeeklyFinances(state);
    var ownedIds = state.agency.ownedClubIds || [];

    var html = '' +
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">Kulüp Hisse Borsası &amp; Kulüp Başkanlığı</h1>' +
          '<p class="page-subtitle">178 kulübün haftalık dalgalanan hisselerini al/sat; %51+ hisse ve gerekli itibara ulaşarak kulübü devralıp Başkan ol!</p>' +
        '</div>' +
        '<div class="pill-tabs">' +
          '<button class="pill-tab ' + (ui.marketSubTab === 'stocks' ? 'active' : '') + '" data-market-sub="stocks">◆ Hisse Borsası (178 Kulüp)</button>' +
          '<button class="pill-tab ' + (ui.marketSubTab === 'presidency' ? 'active' : '') + '" data-market-sub="presidency">👑 Kulüp Başkanlığım (' + ownedIds.length + ')</button>' +
        '</div>' +
      '</div>' +

      '<div class="grid-4" style="margin-bottom:18px;">' +
        '<div class="kpi-card purple-accent">' +
          '<div class="kpi-label">Kulüp Hisse Portföyü</div>' +
          '<div class="kpi-value purple tabular">' + fmtMoney(port.stockValue) + '</div>' +
          '<div class="kpi-sub">' + port.stockCount + ' kulüpte aktif hisse ortaklığı</div>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<div class="kpi-label">Haftalık Temettü &amp; Stadyum</div>' +
          '<div class="kpi-value emerald tabular">+' + fmtMoney(fin.stockDividends + fin.clubOwnerIncome) + '</div>' +
          '<div class="kpi-sub">Temettü ' + fmtMoney(fin.stockDividends) + ' · Kulüp ' + fmtMoney(fin.clubOwnerIncome) + '</div>' +
        '</div>' +
        '<div class="kpi-card gold-accent">' +
          '<div class="kpi-label">Başkanı Olduğun Kulüpler</div>' +
          '<div class="kpi-value gold tabular">' + ownedIds.length + '</div>' +
          '<div class="kpi-sub">Stadyum, Antrenman &amp; Akademi yönetimi</div>' +
        '</div>' +
        '<div class="kpi-card ice-accent">' +
          '<div class="kpi-label">Toplam Finansal Varlık</div>' +
          '<div class="kpi-value ice tabular">' + fmtMoney(port.totalAssets + state.agency.cash) + '</div>' +
          '<div class="kpi-sub">Nakit + Hisseler + Yatırım Fonları</div>' +
        '</div>' +
      '</div>';

    if (ui.marketSubTab === 'presidency') {
      html += renderPresidencyView(ownedIds);
      root.innerHTML = html;
      var tacSel = $('owned-club-tactic-sel');
      if (tacSel) {
        tacSel.addEventListener('change', function () {
          var cid = tacSel.getAttribute('data-club-id');
          FA26.Investments.setOwnedClubTactic(state, cid, tacSel.value);
          persistAuto();
          showToast('Kulüp taktiği ' + tacSel.value + ' olarak güncellendi!', 'ice');
        });
      }
      return;
    }

    /* HİSSE BORSASI EKRANI */
    var q = ui.marketSearch.trim().toLowerCase();
    var allClubs = Object.keys(state.clubs).map(function (id) { return state.clubs[id]; });
    var filtered = allClubs.filter(function (cl) {
      var st = state.stocks[cl.id];
      if (!st) return false;
      var lg = FA26.Simulation.findLeague(state, cl.leagueId);
      if (ui.marketFilter === 'owned' && st.sharesOwned <= 0) return false;
      if (ui.marketFilter === 'tier1' && (!lg || lg.tier !== 1)) return false;
      if (ui.marketFilter === 'tier2' && (!lg || lg.tier !== 2)) return false;
      if (q && cl.name.toLowerCase().indexOf(q) === -1 && cl.shortName.toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    filtered.sort(function (a, b) {
      var sa = state.stocks[a.id];
      var sb = state.stocks[b.id];
      if ((sb.sharesOwned > 0) !== (sa.sharesOwned > 0)) return sb.sharesOwned - sa.sharesOwned;
      return sa.price - sb.price;
    });

    if (!ui.selectedStockClubId || !state.clubs[ui.selectedStockClubId]) {
      ui.selectedStockClubId = filtered.length ? filtered[0].id : allClubs[0].id;
    }
    var selClub = state.clubs[ui.selectedStockClubId];
    var selStock = state.stocks[selClub.id];
    var selLeague = FA26.Simulation.findLeague(state, selClub.leagueId);
    var takeover = FA26.Investments.getTakeoverStatus(state, selClub.id);
    var wkDeltaPct = selStock.prevPrice > 0 ? (((selStock.price - selStock.prevPrice) / selStock.prevPrice) * 100) : 0;
    var pnlVal = selStock.sharesOwned > 0 ? ((selStock.price - selStock.avgBuyPrice) * selStock.sharesOwned) : 0;

    html += '<div class="grid-stock">' +
      /* Sol Panel: Kulüp Borsa Listesi */
      '<div class="panel">' +
        '<div class="panel-header" style="flex-direction:column;align-items:stretch;gap:8px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<h2 class="panel-title">Borsa Kotasyonu (' + filtered.length + ')</h2>' +
          '</div>' +
          '<input id="market-search-inp" class="input" type="text" placeholder="Kulüp ara (örn: Bursa, Galata)..." value="' + esc(ui.marketSearch) + '" />' +
          '<div class="pill-tabs">' +
            marketFilterBtn('all', 'Tümü') +
            marketFilterBtn('tier2', '2. Lig (Uygun)') +
            marketFilterBtn('tier1', '1. Lig') +
            marketFilterBtn('owned', 'Hisselerim') +
          '</div>' +
        '</div>' +
        '<div class="panel-body tight" style="max-height:540px;overflow-y:auto;">' +
          (filtered.length === 0
            ? '<div class="empty-state">Eşleşen kulüp bulunamadı.</div>'
            : filtered.slice(0, 70).map(function (cl) {
                var st = state.stocks[cl.id];
                var dPct = st.prevPrice > 0 ? (((st.price - st.prevPrice) / st.prevPrice) * 100) : 0;
                var lg = FA26.Simulation.findLeague(state, cl.leagueId);
                return '<div class="stock-row-item ' + (cl.id === selClub.id ? 'active' : '') + '" data-select-stock="' + esc(cl.id) + '">' +
                  '<div style="display:flex;align-items:center;gap:9px;min-width:0;">' +
                    FA26.Graphics.renderClubCrest(cl, 24) +
                    '<div style="min-width:0;">' +
                      '<div style="font-weight:800;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(cl.name) + (cl.ownedByUser ? ' 👑' : '') + '</div>' +
                      '<div class="muted" style="font-size:11px;">' + esc(lg ? lg.shortName : '') + (st.sharesOwned > 0 ? (' · <strong class="purple">%' + st.sharesOwned + ' Senin</strong>') : '') + '</div>' +
                    '</div>' +
                  '</div>' +
                  '<div style="text-align:right;flex-shrink:0;">' +
                    '<div class="tabular" style="font-weight:800;font-size:12.5px;">' + fmtMoney(st.price) + '</div>' +
                    '<div class="tabular ' + (dPct >= 0 ? 'emerald' : 'crimson') + '" style="font-size:11px;font-weight:700;">' + (dPct >= 0 ? '+' : '') + dPct.toFixed(1) + '%</div>' +
                  '</div>' +
                '</div>';
              }).join('')) +
        '</div>' +
      '</div>' +

      /* Sağ Panel: Seçili Kulüp Hisse Terminali & Canvas 2D Grafik */
      '<div class="panel">' +
        '<div class="panel-header">' +
          '<div style="display:flex;align-items:center;gap:12px;">' +
            FA26.Graphics.renderClubCrest(selClub, 38) +
            '<div>' +
              '<div style="font-size:16px;font-weight:900;">' + esc(selClub.name) + (selClub.ownedByUser ? ' <span class="badge badge-gold">👑 BAŞKANISIN</span>' : '') + '</div>' +
              '<div style="display:flex;gap:8px;align-items:center;margin-top:3px;flex-wrap:wrap;">' +
                '<span class="muted" style="font-size:12px;">' + esc(selLeague ? selLeague.name : '') + ' · İtibar ' + selClub.reputation + '</span>' +
                trustBadgeHtml(selClub.id) +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div style="text-align:right;">' +
            '<div style="font-size:10.5px;color:var(--text-muted);font-weight:700;">%1 HİSSE FİYATI</div>' +
            '<div class="tabular" style="font-size:20px;font-weight:900;">' + fmtMoney(selStock.price) +
              ' <span class="' + (wkDeltaPct >= 0 ? 'emerald' : 'crimson') + '" style="font-size:12.5px;">(' + (wkDeltaPct >= 0 ? '+' : '') + wkDeltaPct.toFixed(1) + '%)</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="panel-body">' +
          /* Canvas 2D Fiyat Grafiği */
          '<div class="stock-canvas-wrap" style="margin-bottom:14px;"><canvas id="stock-price-canvas"></canvas></div>' +

          '<div class="grid-4" style="gap:10px;margin-bottom:14px;">' +
            '<div class="neg-control"><span class="mini-stat-lbl">Kulüp Değeri (%100)</span><span class="tabular" style="font-weight:800;">' + fmtMoney(selStock.price * 100) + '</span></div>' +
            '<div class="neg-control"><span class="mini-stat-lbl">Sahip Olduğun Hisse</span><span class="purple tabular" style="font-weight:900;font-size:15px;">%' + selStock.sharesOwned + '</span></div>' +
            '<div class="neg-control"><span class="mini-stat-lbl">Hisse Değerin</span><span class="emerald tabular" style="font-weight:800;">' + fmtMoney(selStock.sharesOwned * selStock.price) + '</span></div>' +
            '<div class="neg-control"><span class="mini-stat-lbl">Açık Kâr / Zarar</span><span class="tabular ' + (pnlVal >= 0 ? 'emerald' : 'crimson') + '" style="font-weight:800;">' + (pnlVal >= 0 ? '+' : '') + fmtMoney(pnlVal) + '</span></div>' +
          '</div>' +

          /* Al / Sat İşlem Paneli */
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 14px;background:rgba(8,13,25,0.65);border:1px solid var(--border-subtle);border-radius:8px;margin-bottom:16px;">' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
              '<span class="muted" style="font-size:11.5px;font-weight:700;margin-right:4px;">HİSSE AL:</span>' +
              [1, 5, 10, 25].map(function (lot) {
                var cost = lot * selStock.price;
                var disabled = state.agency.cash < cost || selStock.sharesOwned + lot > 100;
                return '<button class="btn btn-sm btn-primary" data-buy-stock="' + esc(selClub.id) + '|' + lot + '"' + (disabled ? ' disabled' : '') + '>+%' + lot + ' (' + fmtMoney(cost) + ')</button>';
              }).join('') +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
              '<span class="muted" style="font-size:11.5px;font-weight:700;margin-right:4px;" title="Satışlarda %1,5 borsa aracılık komisyonu kesilir">SAT (%1,5 kom.):</span>' +
              [1, 5, 10].map(function (lot) {
                var minHold = selClub.ownedByUser ? 51 : 0;
                var disabled = selStock.sharesOwned - lot < minHold;
                return '<button class="btn btn-sm btn-danger" data-sell-stock="' + esc(selClub.id) + '|' + lot + '"' + (disabled ? ' disabled' : '') + '>-' + lot + '%</button>';
              }).join('') +
            '</div>' +
          '</div>' +

          /* Kulüp Devralma & Başkanlık Kutusu */
          '<div class="presidency-banner">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;">' +
              '<div style="flex:1;min-width:220px;">' +
                '<div style="font-size:13.5px;font-weight:800;">👑 Kulüp Devralma &amp; Başkanlık Hedefi (%51 Çoğunluk)</div>' +
                '<div style="font-size:12px;color:var(--text-secondary);margin-top:3px;">' +
                  'Hisse: <strong class="' + (takeover.hasShares ? 'emerald' : 'gold') + '">%' + takeover.shares + ' / %51</strong> · ' +
                  'Gereken İtibar: <strong class="' + (takeover.hasRep ? 'emerald' : 'gold') + '">' + Math.round(state.agency.reputation) + ' / ' + takeover.reqRep + '</strong> · ' +
                  '51% Tahmini Maliyet: <strong>' + fmtMoney(selStock.price * 51) + '</strong>' +
                '</div>' +
                '<div class="bar-track" style="margin-top:8px;"><div class="bar-fill" style="width:' + Math.min(100, Math.round((takeover.shares / 51) * 100)) + '%;background:linear-gradient(90deg,#a855f7,#fbbf24);"></div></div>' +
              '</div>' +
              (takeover.owned
                ? '<button class="btn btn-gold" data-manage-owned="' + esc(selClub.id) + '">👑 Tesisleri Yönet →</button>'
                : '<button class="btn btn-gold" data-takeover-club="' + esc(selClub.id) + '"' + (!takeover.eligible ? ' disabled' : '') + '>👑 Kulüp Başkanı Ol (Devral)</button>') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

    root.innerHTML = html;

    /* Canvas 2D Hisse Grafiğini Çiz */
    if (FA26.Charts) {
      FA26.Charts.renderStockChart($('stock-price-canvas'), selStock.history, { avgBuyPrice: selStock.avgBuyPrice });
    }

    var mSearch = $('market-search-inp');
    if (mSearch) {
      mSearch.addEventListener('input', function () {
        ui.marketSearch = mSearch.value;
        renderMarket(root);
        var re = $('market-search-inp');
        if (re) { re.focus(); re.setSelectionRange(re.value.length, re.value.length); }
      });
    }
  }

  function marketFilterBtn(key, label) {
    return '<button class="pill-tab ' + (ui.marketFilter === key ? 'active' : '') + '" data-market-filter="' + key + '">' + label + '</button>';
  }

  function renderPresidencyView(ownedIds) {
    if (!ownedIds.length) {
      var cheapTargets = Object.keys(state.clubs)
        .map(function (id) { return state.clubs[id]; })
        .filter(function (cl) { return state.stocks[cl.id]; })
        .sort(function (a, b) { return state.stocks[a.id].price - state.stocks[b.id].price; })
        .slice(0, 6);

      return '<div class="panel">' +
        '<div class="panel-body">' +
          '<div class="empty-state" style="padding:20px 10px;">' +
            '<h4>Henüz Bir Kulübün Başkanı Değilsin</h4>' +
            '<p>Hisse Borsası\'ndan herhangi bir kulübün <strong>%51+ hissesini</strong> toplayıp gerekli ajans itibarına ulaştığında kulübü devralabilir; Stadyum, Antrenman Tesisleri ve Genç Yetenek Akademisini büyütebilirsin!</p>' +
          '</div>' +
          '<div style="font-size:11.5px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin:8px 0 10px;">En Erişilebilir 2. Lig Devralma Hedefleri</div>' +
          '<div class="grid-3">' +
            cheapTargets.map(function (cl) {
              var st = state.stocks[cl.id];
              var tk = FA26.Investments.getTakeoverStatus(state, cl.id);
              return '<div class="upgrade-card" style="gap:8px;">' +
                '<div style="display:flex;align-items:center;gap:10px;">' +
                  FA26.Graphics.renderClubCrest(cl, 32) +
                  '<div><div style="font-weight:800;">' + esc(cl.name) + '</div><div class="muted" style="font-size:11.5px;">Gereken İtibar: ' + tk.reqRep + '</div></div>' +
                '</div>' +
                '<div class="tabular" style="font-size:12.5px;">%51 Devralma: <strong class="gold">' + fmtMoney(st.price * 51) + '</strong> <span class="muted">(%1: ' + fmtMoney(st.price) + ')</span></div>' +
                '<button class="btn btn-sm btn-primary" data-jump-stock="' + esc(cl.id) + '">Hisseleri İncele →</button>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>';
    }

    if (!ui.selectedOwnedClubId || ownedIds.indexOf(ui.selectedOwnedClubId) === -1) {
      ui.selectedOwnedClubId = ownedIds[0];
    }
    var club = state.clubs[ui.selectedOwnedClubId];
    var lg = FA26.Simulation.findLeague(state, club.leagueId);
    var facKeys = Object.keys(FA26.Data.CLUB_FACILITIES);
    var fac = club.facilities || { stadium: 1, training: 1, academy: 1 };

    var clubTabs = ownedIds.length > 1
      ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">' + ownedIds.map(function (cid) {
          var c = state.clubs[cid];
          return '<button class="btn ' + (cid === club.id ? 'btn-gold' : '') + '" data-select-owned="' + esc(cid) + '">' +
            FA26.Graphics.renderClubCrest(c, 18) + ' ' + esc(c.name) + '</button>';
        }).join('') + '</div>'
      : '';

    return clubTabs +
      '<div class="panel" style="margin-bottom:16px;border-color:rgba(245,158,11,0.45);">' +
        '<div class="panel-header">' +
          '<div style="display:flex;align-items:center;gap:12px;">' +
            FA26.Graphics.renderClubCrest(club, 42) +
            '<div>' +
              '<div style="font-size:17px;font-weight:900;">👑 ' + esc(club.name) + ' — Başkanlık Ofisi</div>' +
              '<div class="muted" style="font-size:12px;">Başkan: <strong class="gold">' + esc(state.agency.managerName || 'Deniz Kaya') + '</strong> (' + esc(state.agency.name) + ') · ' + esc(lg ? lg.name : '') + ' · ' + esc(club.stadiumName) + ' (' + club.stadiumCapacity.toLocaleString('tr-TR') + ' koltuk) · İtibar ' + club.reputation + '</div>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
            '<select id="owned-club-tactic-sel" class="select" data-club-id="' + esc(club.id) + '">' +
              Object.keys(FA26.Data.TACTICS).map(function (tk) {
                return '<option value="' + tk + '"' + (club.tactic === tk ? ' selected' : '') + '>Taktik: ' + tk + '</option>';
              }).join('') +
            '</select>' +
            '<button class="btn btn-sm btn-ice" data-open-club="' + esc(club.id) + '">Kadroya Bak</button>' +
            '<button class="btn btn-sm btn-primary" data-inject-budget="' + esc(club.id) + '|500000"' + (state.agency.cash < 500000 ? ' disabled' : '') + '>+€500B Bütçe Aktar</button>' +
          '</div>' +
        '</div>' +
        '<div class="panel-body">' +
          '<div class="grid-3">' +
            facKeys.map(function (fk) {
              var def = FA26.Data.CLUB_FACILITIES[fk];
              var curLvl = fac[fk] || 1;
              var curConf = def.levels[curLvl - 1];
              var nextConf = curLvl < 5 ? def.levels[curLvl] : null;
              var canBuy = nextConf && state.agency.cash >= nextConf.cost;

              var pips = '';
              for (var i = 1; i <= 5; i++) pips += '<span class="level-pip ' + (i <= curLvl ? 'filled' : '') + '"></span>';

              var statSummary = fk === 'stadium'
                ? ('Haftalık Stadyum Geliri: <strong class="emerald">+' + fmtMoney(curConf.weeklyRevenue) + '/hf</strong> · Ev Avantajı: +' + Math.round(curConf.homeBoost * 100) + '%')
                : fk === 'training'
                  ? ('Kadro Gelişim Hızı: <strong class="emerald">' + curConf.devMult.toFixed(2) + 'x</strong> · Kondisyon: +' + curConf.fitRecover)
                  : ('Altyapı Potansiyel: <strong class="purple">+' + curConf.potBonus + ' POT</strong> · Wonderkid Şansı: %' + Math.round(curConf.wkChance * 100));

              return '<div class="upgrade-card">' +
                '<div>' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
                    '<span style="font-size:20px;">' + def.icon + '</span>' +
                    '<div class="level-pips">' + pips + '</div>' +
                  '</div>' +
                  '<div style="font-size:15px;font-weight:800;">' + esc(def.name) + '</div>' +
                  '<div style="font-size:12px;color:var(--gold-bright);font-weight:700;margin-top:2px;">Sv.' + curLvl + ' — ' + esc(curConf.title) + '</div>' +
                  '<p style="font-size:12px;color:var(--text-secondary);margin:8px 0;">' + esc(def.desc) + '</p>' +
                  '<div style="font-size:12px;padding:8px;background:rgba(6,10,19,0.6);border-radius:6px;margin-bottom:10px;">' + statSummary + '</div>' +
                '</div>' +
                (nextConf
                  ? '<button class="btn ' + (canBuy ? 'btn-gold' : '') + '" style="width:100%;" data-upgrade-facility="' + esc(club.id) + '|' + fk + '"' + (!canBuy ? ' disabled' : '') + '>Sv.' + (curLvl + 1) + ' Geliştir · ' + fmtMoney(nextConf.cost) + '</button>'
                  : '<button class="btn" style="width:100%;" disabled>✓ Dünya Standartı (Maks.)</button>') +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* =========================================================================
   * EKRAN 8: AJANS GELİŞTİRME, PERSONEL (AVUKAT & FİNANS) & FİNANSAL YATIRIMLAR
   * ========================================================================= */
  function renderAgency(root) {
    var fin = FA26.Economy.getAgencyWeeklyFinances(state);
    var keys = Object.keys(FA26.Data.UPGRADES);
    var invMap = FA26.Investments.ensureInvestmentsMap(state);
    var advisor = FA26.Investments.getFinanceAdvisorInsight(state);

    var html = '' +
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">Ajans, Uzman Personel &amp; Finansal Yatırımlar</h1>' +
          '<p class="page-subtitle">Avukat ile kriz hasarını kes, Finans Danışmanı ile yatırımlarını büyüt ve transfer komisyonu dışında pasif gelir ağı kur.</p>' +
        '</div>' +
        '<button class="btn" style="border-color:rgba(168,85,247,0.45);color:var(--purple-bright);" data-nav="market">◆ Kulüp Hisse Borsası →</button>' +
      '</div>' +

      '<div class="grid-4" style="margin-bottom:18px;">' +
        '<div class="kpi-card"><div class="kpi-label">Haftalık Toplam Gelir</div><div class="kpi-value emerald tabular">+' + fmtMoney(fin.totalIncome) + '</div><div class="kpi-sub">Maaş ' + fmtMoney(fin.clientWageCut) + ' · Yatırım/Kulüp ' + fmtMoney(fin.passiveInvestmentIncome + fin.stockDividends + fin.clubOwnerIncome) + '</div></div>' +
        '<div class="kpi-card" style="--kpi-accent:var(--crimson);"><div class="kpi-label">Haftalık Sabit Gider</div><div class="kpi-value crimson tabular">-' + fmtMoney(fin.totalExpense) + '</div><div class="kpi-sub">Ofis, Gözlemci, Avukat, Finans, PR &amp; Sağlık</div></div>' +
        '<div class="kpi-card ice-accent"><div class="kpi-label">Haftalık Net Bakiye</div><div class="kpi-value tabular ' + (fin.net >= 0 ? 'emerald' : 'crimson') + '">' + (fin.net >= 0 ? '+' : '') + fmtMoney(fin.net) + '</div><div class="kpi-sub">Büyüdükçe sabit ofis &amp; personel giderleri artar</div></div>' +
        '<div class="kpi-card gold-accent"><div class="kpi-label">Kariyer Komisyon Geliri</div><div class="kpi-value gold tabular">' + fmtMoney(state.agency.totalCommissions) + '</div><div class="kpi-sub">' + state.agency.completedTransfers + ' tamamlanan transfer anlaşması</div></div>' +
      '</div>' +

      /* 6 Departman & Uzman Personel (Avukat + Finans Danışmanı dahil) */
      '<div class="grid-3" style="margin-bottom:20px;">' +
        keys.map(function (k) {
          var def = FA26.Data.UPGRADES[k];
          var curLvl = state.agency.upgrades[k] || 1;
          var curConf = def.levels[curLvl - 1];
          var nextConf = curLvl < 5 ? def.levels[curLvl] : null;
          var canAfford = nextConf && state.agency.cash >= nextConf.cost;

          var pips = '';
          for (var p = 1; p <= 5; p++) {
            pips += '<span class="level-pip ' + (p <= curLvl ? 'filled' : '') + '"></span>';
          }

          var perkLine = '';
          if (k === 'legal') perkLine = 'Kriz Hasar Kalkanı: <strong>%' + Math.round(curConf.crisisShield * 100) + '</strong>' + (curLvl >= 2 ? ' · <span class="gold">Özel Hukuk Seçeneği Açık</span>' : ' · Sv.2\'de Özel Hukuk Seçeneği');
          else if (k === 'finance') perkLine = 'Yatırım Getirisi: <strong>' + curConf.returnBoost.toFixed(2) + 'x</strong> · Risk Kalkanı: <strong>%' + Math.round(curConf.riskShield * 100) + '</strong>';
          else if (k === 'office') perkLine = 'Oyuncu Kapasitesi: <strong>' + curConf.maxClients + ' Oyuncu</strong>';
          else if (k === 'scouting') perkLine = 'Haftalık Gözlemci Puanı: <strong>' + curConf.scoutPoints + ' GP</strong>';
          else if (k === 'media') perkLine = 'Değer Bonusu: <strong>+' + Math.round((curConf.valueMult - 1) * 100) + '%</strong>';
          else if (k === 'medical') perkLine = 'Sakatlık Koruması: <strong>%' + Math.round(curConf.injuryReduce * 100) + '</strong>';

          return '<div class="upgrade-card">' +
            '<div>' +
              '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
                '<span style="font-size:18px;">' + def.icon + '</span>' +
                '<div class="level-pips">' + pips + '</div>' +
              '</div>' +
              '<div style="font-size:15px;font-weight:800;">' + esc(def.name) + '</div>' +
              '<div style="font-size:12px;color:var(--emerald-bright);font-weight:700;margin-top:2px;">Sv.' + curLvl + ' — ' + esc(curConf.title) + '</div>' +
              '<p style="font-size:12px;color:var(--text-secondary);margin:8px 0;">' + esc(def.desc) + '</p>' +
              '<div style="font-size:11.5px;color:var(--ice-bright);margin-bottom:10px;">' + perkLine + '</div>' +
            '</div>' +
            '<div style="padding-top:10px;border-top:1px solid var(--border-subtle);">' +
              '<div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:8px;">' +
                '<span class="muted">Mevcut Sabit Gider:</span><span class="crimson tabular" style="font-weight:700;">-' + fmtMoney(curConf.weeklyUpkeep) + '/hf</span>' +
              '</div>' +
              (nextConf
                ? '<div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:10px;">' +
                    '<span class="muted">Sonraki (' + esc(nextConf.title) + '):</span><span class="gold tabular" style="font-weight:700;">-' + fmtMoney(nextConf.weeklyUpkeep) + '/hf</span>' +
                  '</div>' +
                  '<button class="btn ' + (canAfford ? 'btn-primary' : '') + '" style="width:100%;" data-buy-upgrade="' + k + '"' + (!canAfford ? ' disabled' : '') + '>Yükselt · ' + fmtMoney(nextConf.cost) + '</button>'
                : '<button class="btn" style="width:100%;" disabled>✓ Maksimum Seviye</button>') +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>' +

      /* FİNANSAL YATIRIMLAR & FİNANS DANIŞMANI RİSK UYARISI */
      '<div class="panel" style="margin-bottom:20px;">' +
        '<div class="panel-header">' +
          '<h2 class="panel-title">₺ Finansal Yatırımlar (Pasif &amp; Riskli Gelir Araçları)</h2>' +
          '<span class="badge badge-' + advisor.tone + '">' + esc(advisor.title) + '</span>' +
        '</div>' +
        '<div class="panel-body">' +
          '<div class="director-quote" style="margin-top:0;margin-bottom:14px;border-left-color:var(--' + (advisor.tone === 'crimson' ? 'crimson' : advisor.tone === 'gold' ? 'gold' : 'emerald') + ');">' +
            '<strong>Finans Danışmanı Notu:</strong> ' + esc(advisor.text) +
          '</div>' +
          '<div class="grid-2">' +
            FA26.Data.INVESTMENTS.map(function (def) {
              var pos = invMap[def.id] || { invested: 0, currentValue: 0, totalDividends: 0, lastYieldPct: 0 };
              var pnl = pos.currentValue - pos.invested;
              var step1 = def.minInvest;
              var step2 = def.minInvest * 3;
              return '<div class="upgrade-card" style="gap:10px;">' +
                '<div>' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                    '<span style="font-size:14.5px;font-weight:800;">' + esc(def.name) + '</span>' +
                    '<span class="badge badge-' + def.riskTone + '">' + esc(def.risk) + '</span>' +
                  '</div>' +
                  '<p style="font-size:12px;color:var(--text-secondary);margin:6px 0 10px;">' + esc(def.desc) + '</p>' +
                  '<div class="client-stats-strip tabular">' +
                    '<div class="mini-stat"><span class="mini-stat-lbl">Bakiye</span><span class="mini-stat-val emerald">' + fmtMoney(pos.currentValue) + '</span></div>' +
                    '<div class="mini-stat"><span class="mini-stat-lbl">Kâr/Zarar</span><span class="mini-stat-val ' + (pnl >= 0 ? 'emerald' : 'crimson') + '">' + (pnl >= 0 ? '+' : '') + fmtMoney(pnl) + '</span></div>' +
                    '<div class="mini-stat"><span class="mini-stat-lbl">Top. Getiri</span><span class="mini-stat-val ice">+' + fmtMoney(pos.totalDividends) + '</span></div>' +
                    '<div class="mini-stat"><span class="mini-stat-lbl">Son Hf.</span><span class="mini-stat-val ' + (pos.lastYieldPct >= 0 ? 'emerald' : 'crimson') + '">' + (pos.lastYieldPct >= 0 ? '+' : '') + pos.lastYieldPct + '%</span></div>' +
                  '</div>' +
                '</div>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;">' +
                  '<div style="display:flex;gap:6px;">' +
                    '<button class="btn btn-sm btn-primary" data-invest="' + def.id + '|' + step1 + '"' + (state.agency.cash < step1 ? ' disabled' : '') + '>+' + fmtMoney(step1) + '</button>' +
                    '<button class="btn btn-sm btn-ice" data-invest="' + def.id + '|' + step2 + '"' + (state.agency.cash < step2 ? ' disabled' : '') + '>+' + fmtMoney(step2) + '</button>' +
                  '</div>' +
                  '<button class="btn btn-sm btn-danger" data-withdraw="' + def.id + '"' + (pos.currentValue <= 0 ? ' disabled' : '') + '>Bozdur / Çek</button>' +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>' +

      /* Nakit Akışı Geçmişi */
      '<div class="panel">' +
        '<div class="panel-header"><h2 class="panel-title">Son Haftalar Nakit Akışı Raporu</h2></div>' +
        '<div class="panel-body tight"><div class="data-table-wrap"><table class="data-table">' +
          '<thead><tr><th>Dönem</th><th class="num-col">Gelir</th><th class="num-col">Sabit Gider</th><th class="num-col">Haftalık Net</th><th class="num-col">Dönem Sonu Nakit</th></tr></thead><tbody>' +
          state.agency.financeHistory.slice().reverse().slice(0, 10).map(function (fh) {
            return '<tr>' +
              '<td class="tabular">Sezon ' + fh.season + ' · Hafta ' + fh.week + '</td>' +
              '<td class="num-col emerald">+' + fmtMoney(fh.income) + '</td>' +
              '<td class="num-col crimson">-' + fmtMoney(fh.expense) + '</td>' +
              '<td class="num-col ' + (fh.net >= 0 ? 'emerald' : 'crimson') + '" style="font-weight:700;">' + (fh.net >= 0 ? '+' : '') + fmtMoney(fh.net) + '</td>' +
              '<td class="num-col" style="font-weight:800;">' + fmtMoney(fh.cash) + '</td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div></div>' +
      '</div>';

    root.innerHTML = html;
  }

  /* =========================================================================
   * EKRAN 9: KAYIT / AYARLAR
   * ========================================================================= */
  function renderSettings(root) {
    var metas = FA26.Storage.getSlotMetas();
    var slots = [1, 2, 3];
    var startCountryConf = getStartCountryConf(state.agency.startCountry);
    var curTheme = FA26.Graphics.getAgencyTheme(state.agency.agencyColor);

    var html = '' +
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">Kayıt Yönetimi &amp; Ayarlar</h1>' +
          '<p class="page-subtitle">Oyun her hafta ilerlemesinde tarayıcı belleğine (localStorage + IndexedDB) otomatik kaydedilir. Kariyerini JSON dosyası olarak dışa/içe aktarabilirsin.</p>' +
        '</div>' +
        '<button id="btn-open-new-career-wizard" class="btn btn-gold">★ Yeni Kariyer Kur</button>' +
      '</div>' +

      '<div class="grid-2" style="margin-bottom:18px;">' +
        /* Manuel Kayıt Slotları */
        '<div class="panel">' +
          '<div class="panel-header"><h2 class="panel-title">Kayıt Slotları</h2></div>' +
          '<div class="panel-body" style="display:flex;flex-direction:column;gap:10px;">' +
            slots.map(function (sId) {
              var m = metas[sId];
              return '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;background:rgba(8,13,25,0.7);border:1px solid var(--border-subtle);border-radius:8px;">' +
                '<div style="display:flex;align-items:center;gap:10px;min-width:0;">' +
                  (m ? FA26.Graphics.renderAgencyEmblem({ agencyColor: m.agencyColor, agencyShort: m.agencyShort, agencyName: m.agencyName }, 32) : '') +
                  '<div style="min-width:0;">' +
                    '<div style="font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Slot ' + sId + (m ? (' — ' + esc(m.agencyName)) : ' — Boş') + '</div>' +
                    '<div class="muted" style="font-size:11.5px;overflow-wrap:anywhere;">' +
                      (m ? ('Menajer: ' + esc(m.managerName || 'Deniz Kaya') + ' · S' + m.season + ' H' + m.week + ' · ' + fmtMoney(m.cash) + ' · ' + esc(m.savedAt)) : 'Henüz kayıt yapılmadı.') +
                    '</div>' +
                  '</div>' +
                '</div>' +
                '<div style="display:flex;gap:6px;flex-shrink:0;">' +
                  '<button class="btn btn-sm btn-primary" data-save-slot="' + sId + '">Kaydet</button>' +
                  (m ? '<button class="btn btn-sm btn-ice" data-load-slot="' + sId + '">Yükle</button>' : '') +
                  (m ? '<button class="btn btn-sm btn-danger" data-del-slot="' + sId + '">Sil</button>' : '') +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +

        /* JSON Dışa/İçe Aktarım & Aktif Kariyer Kimliği */
        '<div style="display:flex;flex-direction:column;gap:16px;">' +
          '<div class="panel">' +
            '<div class="panel-header"><h2 class="panel-title">JSON Kayıt İndir / Yükle</h2></div>' +
            '<div class="panel-body">' +
              '<p class="muted" style="margin-top:0;font-size:12.5px;">Kariyerini başka bir bilgisayara taşımak veya yedeklemek için JSON dosyasını indirip istediğin zaman geri yükleyebilirsin.</p>' +
              '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
                '<button id="btn-export-json" class="btn btn-gold">⬇ JSON Kayıt İndir</button>' +
                '<button id="btn-import-json-trigger" class="btn btn-ice">⬆ JSON Kayıt Yükle</button>' +
                '<input id="inp-import-json" type="file" accept=".json,application/json" class="hidden" />' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="panel">' +
            '<div class="panel-header">' +
              '<h2 class="panel-title">Aktif Kariyer Kimliği &amp; Tercihler</h2>' +
              '<span class="badge badge-ice">' + esc(curTheme.name) + '</span>' +
            '</div>' +
            '<div class="panel-body">' +
              '<div style="display:flex;align-items:center;gap:14px;padding:12px;background:rgba(8,13,25,0.7);border:1px solid var(--border-subtle);border-radius:8px;margin-bottom:14px;">' +
                FA26.Graphics.renderAgencyEmblem(state.agency, 48) +
                '<div style="min-width:0;flex:1;">' +
                  '<div style="font-size:15.5px;font-weight:900;overflow-wrap:anywhere;">' + esc(state.agency.name) + ' <span class="badge badge-muted">' + esc(state.agency.agencyShort || 'APS') + '</span></div>' +
                  '<div style="display:flex;align-items:center;gap:8px;margin-top:4px;font-size:12px;color:var(--text-secondary);flex-wrap:wrap;">' +
                    '<span>Menajer: <strong class="ice">' + esc(state.agency.managerName || 'Deniz Kaya') + '</strong></span>' +
                    '<span>·</span>' +
                    '<span style="display:inline-flex;align-items:center;gap:5px;">' + FA26.Graphics.renderFlag(startCountryConf.code, 16) + esc(startCountryConf.name) + ' (' + esc(startCountryConf.leagueShort) + ')</span>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
                '<label style="display:flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer;">' +
                  '<input id="chk-autosave" type="checkbox"' + (state.settings.autoSave ? ' checked' : '') + ' /> Haftalık Otomatik Kayıt' +
                '</label>' +
                '<button id="btn-new-career-panel" class="btn btn-gold">★ Yeni Kariyer Kur</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    root.innerHTML = html;

    var expBtn = $('btn-export-json');
    if (expBtn) {
      expBtn.addEventListener('click', function () {
        if (FA26.Storage.exportToJSON(state)) showToast('JSON kayıt dosyası indirildi.', 'gold');
        else showToast('Dışa aktarma başarısız oldu.', 'crimson');
      });
    }

    var impTrigger = $('btn-import-json-trigger');
    var impFile = $('inp-import-json');
    if (impTrigger && impFile) {
      impTrigger.addEventListener('click', function () { impFile.click(); });
      impFile.addEventListener('change', function () {
        var file = impFile.files && impFile.files[0];
        if (!file) return;
        FA26.Storage.importFromJSON(file, function (res) {
          if (!res.ok) {
            showToast(res.message, 'crimson');
            return;
          }
          enterCareer(res.state, 'JSON kaydı başarıyla yüklendi! (' + res.state.agency.name + ')', '', true);
        });
      });
    }

    var chkAuto = $('chk-autosave');
    if (chkAuto) {
      chkAuto.addEventListener('change', function () {
        state.settings.autoSave = chkAuto.checked;
        persistAuto();
        showToast('Otomatik kayıt ' + (chkAuto.checked ? 'açıldı.' : 'kapatıldı.'), 'ice');
      });
    }

    function openNewCareerFromSettings() {
      ui.pendingSavedState = state;
      ui.setupForm = {
        managerName: '',
        agencyName: 'Anatolia Pro Sports',
        agencyShort: 'APS',
        shortEdited: false,
        agencyColor: 'emerald',
        startCountry: 'TR'
      };
      showStartScreen('setup', true);
    }

    var wizBtn = $('btn-open-new-career-wizard');
    if (wizBtn) wizBtn.addEventListener('click', openNewCareerFromSettings);
    var panelNewBtn = $('btn-new-career-panel');
    if (panelNewBtn) panelNewBtn.addEventListener('click', openNewCareerFromSettings);
  }

  /* =========================================================================
   * MODALLAR: OYUNCU PROFİLİ, KULÜP İNCELEME, KULÜPLERE ÖNER, AJANSA KAT
   * ========================================================================= */
  function openModal(html) {
    $('modal-container').innerHTML = html;
    $('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    $('modal-backdrop').classList.add('hidden');
    $('modal-container').innerHTML = '';
  }

  function openPlayerModal(playerId) {
    var p = state.players[playerId];
    if (!p) return;
    var club = p.clubId ? state.clubs[p.clubId] : null;
    var isClient = state.agency.clientIds.indexOf(p.id) !== -1;
    var countryObj = FA26.Data.COUNTRIES[p.country] || { name: p.country };
    var posObj = FA26.Data.POSITIONS[p.pos] || { label: p.pos, code: p.pos };

    var attrsList = [
      ['Hız', p.attrs.pac],
      ['Şut', p.attrs.sho],
      ['Pas', p.attrs.pas],
      ['Dribling', p.attrs.dri],
      ['Savunma', p.attrs.def],
      ['Fizik', p.attrs.phy]
    ];

    var traitsBlock = '';
    if (isClient || p.scoutLevel >= 2) {
      traitsBlock = (p.traits && p.traits.length)
        ? p.traits.map(function (tid) {
            var td = FA26.Data.TRAITS[tid];
            return td ? '<div style="padding:8px 10px;background:rgba(8,13,25,0.7);border:1px solid var(--border-subtle);border-radius:6px;">' +
              '<span class="badge badge-' + td.tone + '">' + esc(td.name) + '</span>' +
              '<div style="font-size:11.5px;color:var(--text-secondary);margin-top:4px;">' + esc(td.desc) + '</div>' +
            '</div>' : '';
          }).join('')
        : '<div class="muted" style="font-size:12px;">Özel bir gizli karakter özelliği bulunmuyor.</div>';
    } else {
      traitsBlock = '<div style="padding:10px;background:rgba(8,13,25,0.7);border-radius:6px;font-size:12px;color:var(--text-secondary);">' +
        'Gizli karakter özellikleri henüz açılmadı. Tam rapor için oyuncuyu gözlemle (Gözlemci Seviyesi: ' + p.scoutLevel + '/2).' +
      '</div>';
    }

    var html = '' +
      '<div class="modal-head">' +
        '<div style="display:flex;align-items:center;gap:10px;">' +
          FA26.Graphics.renderFlag(p.country, 22) +
          '<span style="font-size:17px;font-weight:800;">' + esc(p.name) + '</span>' +
          posBadgeHtml(p.pos) +
          (isClient ? '<span class="badge badge-gold">★ AJANS OYUNCUSU</span>' : '') +
        '</div>' +
        '<button class="btn btn-sm btn-ghost" data-close-modal="1">✕ Kapat</button>' +
      '</div>' +
      '<div class="modal-body">' +
        '<div style="display:flex;gap:18px;flex-wrap:wrap;margin-bottom:18px;">' +
          '<div class="portrait-frame large">' + FA26.Graphics.renderPlayerPortrait(p, club, 104) + '</div>' +
          '<div style="flex:1;min-width:240px;">' +
            '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">' +
              '<span class="ovr-pill ' + ovrClass(p.ovr) + '" style="font-size:15px;height:30px;min-width:40px;">' + p.ovr + '</span>' +
              '<span class="muted">POT:</span> ' + formatPotDisplay(p) +
              rolePillHtml(p) +
              '<span class="badge badge-muted">' + p.age + ' Yaş · ' + esc(countryObj.name) + ' · ' + esc(posObj.label) + '</span>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">' +
              clubMiniHtml(p.clubId, 26) +
              (club ? FA26.Graphics.renderClubKit(club, 28) : '') +
            '</div>' +
            '<div class="grid-4" style="gap:8px;">' +
              '<div class="neg-control"><span class="mini-stat-lbl">Piyasa Değeri</span><span class="emerald tabular" style="font-weight:800;">' + fmtMoney(p.value) + '</span></div>' +
              '<div class="neg-control"><span class="mini-stat-lbl">Haftalık Maaş</span><span class="ice tabular" style="font-weight:800;">' + fmtMoney(p.wage) + '</span></div>' +
              '<div class="neg-control"><span class="mini-stat-lbl">Sözleşme Bitiş</span><span class="tabular" style="font-weight:700;">' + contractText(p) + '</span></div>' +
              '<div class="neg-control"><span class="mini-stat-lbl">Serbest Kalma</span><span class="tabular" style="font-weight:700;">' + (p.releaseClause > 0 ? fmtMoney(p.releaseClause) : 'Yok') + '</span></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="grid-2" style="margin-bottom:18px;">' +
          '<div>' +
            '<div style="font-size:11.5px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:10px;">Teknik &amp; Fiziksel Öznitelikler</div>' +
            '<div class="attr-grid">' +
              attrsList.map(function (it) {
                var col = it[1] >= 80 ? '#10b981' : it[1] >= 70 ? '#38bdf8' : it[1] >= 60 ? '#f59e0b' : '#94a3b8';
                return '<div class="attr-row"><div class="attr-head"><span>' + it[0] + '</span><span class="tabular" style="color:' + col + ';">' + it[1] + '</span></div>' +
                  '<div class="bar-track"><div class="bar-fill" style="width:' + it[1] + '%;background:' + col + ';"></div></div></div>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div>' +
            '<div style="font-size:11.5px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:10px;">Sezon İstatistikleri &amp; Durum</div>' +
            '<div class="client-stats-strip tabular" style="margin-bottom:10px;">' +
              '<div class="mini-stat"><span class="mini-stat-lbl">Maç / 11</span><span class="mini-stat-val">' + p.stats.apps + ' / ' + p.stats.starts + '</span></div>' +
              '<div class="mini-stat"><span class="mini-stat-lbl">Dakika</span><span class="mini-stat-val">' + p.stats.minutes + '\'</span></div>' +
              '<div class="mini-stat"><span class="mini-stat-lbl">Gol / Ast</span><span class="mini-stat-val emerald">' + p.stats.goals + ' / ' + p.stats.assists + '</span></div>' +
              '<div class="mini-stat"><span class="mini-stat-lbl">Ort. Puan</span><span class="mini-stat-val ice">' + avgRatingText(p) + '</span></div>' +
            '</div>' +
            '<div style="margin-bottom:10px;">' + renderPsychBars(p) + '</div>' +
            '<div class="client-stats-strip tabular">' +
              '<div class="mini-stat"><span class="mini-stat-lbl">Kondisyon</span><span class="mini-stat-val">' + p.fitness + '%</span></div>' +
              '<div class="mini-stat"><span class="mini-stat-lbl">Sezon OVR</span><span class="mini-stat-val ' + (p.seasonOvrDelta > 0 ? 'emerald' : p.seasonOvrDelta < 0 ? 'crimson' : '') + '">' + (p.seasonOvrDelta >= 0 ? '+' : '') + p.seasonOvrDelta + '</span></div>' +
              '<div class="mini-stat"><span class="mini-stat-lbl">Sakatlık</span><span class="mini-stat-val">' + (p.injuryWeeks > 0 ? (p.injuryWeeks + ' hf') : 'Sağlıklı') + '</span></div>' +
              '<div class="mini-stat"><span class="mini-stat-lbl">Rol</span><span class="mini-stat-val">' + (p.roleStatus === 'starter' ? 'İlk 11' : p.roleStatus === 'rotation' ? 'Rot.' : 'Yedek') + '</span></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div style="margin-bottom:18px;">' +
          '<div style="font-size:11.5px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px;">Gizli Karakter Özellikleri</div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;">' + traitsBlock + '</div>' +
        '</div>' +

        '<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end;padding-top:12px;border-top:1px solid var(--border-subtle);">' +
          (isClient
            ? '<button class="btn btn-danger" data-release-client="' + esc(p.id) + '">Temsilciliği Sonlandır</button>' +
              '<button class="btn" data-pr-boost="' + esc(p.id) + '">★ Medya / PR Desteği (€20B)</button>' +
              (p.clubId ? '<button class="btn btn-gold" data-renew-player="' + esc(p.id) + '">Sözleşme Yenileme Masası</button>' : '') +
              '<button class="btn btn-primary" data-pitch-player="' + esc(p.id) + '">⇄ Kulüplere Öner (Transfer / Kiralık)</button>'
            : (p.scoutLevel < 2 ? '<button class="btn btn-ice" data-scout-player="' + esc(p.id) + '">◎ Detaylı Gözlemle (-1 GP)</button>' : '') +
              '<button class="btn btn-primary" data-open-sign="' + esc(p.id) + '">+ Ajansa Kat (Temsilcilik Teklifi)</button>') +
        '</div>' +
      '</div>';

    openModal(html);
  }

  function openClubModal(clubId) {
    var cl = state.clubs[clubId];
    if (!cl) return;
    var lg = FA26.Simulation.findLeague(state, cl.leagueId);
    var roster = cl.rosterIds.map(function (id) { return state.players[id]; }).filter(Boolean);
    roster.sort(function (a, b) { return b.ovr - a.ovr; });

    var html = '' +
      '<div class="modal-head">' +
        '<div style="display:flex;align-items:center;gap:12px;">' +
          FA26.Graphics.renderClubCrest(cl, 36) +
          '<div>' +
            '<div style="font-size:17px;font-weight:800;">' + esc(cl.name) + '</div>' +
            '<div style="font-size:12px;color:var(--text-secondary);">' + esc(lg ? lg.name : '') + ' · ' + esc(cl.stadiumName) + ' (' + cl.stadiumCapacity.toLocaleString('tr-TR') + ')</div>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
          trustBadgeHtml(cl.id) +
          '<button class="btn btn-sm" style="border-color:rgba(168,85,247,0.45);color:var(--purple-bright);" data-jump-stock="' + esc(cl.id) + '">◆ Hisse / Borsa</button>' +
          '<button class="btn btn-sm btn-ghost" data-close-modal="1">✕ Kapat</button>' +
        '</div>' +
      '</div>' +
      '<div class="modal-body">' +
        '<div style="display:flex;align-items:center;gap:14px;margin-bottom:16px;flex-wrap:wrap;">' +
          FA26.Graphics.renderClubKit(cl, 54) +
          '<div class="grid-4" style="flex:1;min-width:260px;gap:8px;">' +
            '<div class="neg-control"><span class="mini-stat-lbl">İtibar</span><span class="gold tabular" style="font-weight:800;">' + cl.reputation + '/100</span></div>' +
            '<div class="neg-control"><span class="mini-stat-lbl">Taktik</span><span class="ice" style="font-weight:800;">' + esc(cl.tactic) + '</span></div>' +
            '<div class="neg-control"><span class="mini-stat-lbl">Transfer Bütçesi</span><span class="emerald tabular" style="font-weight:800;">' + fmtMoney(cl.transferBudget) + '</span></div>' +
            '<div class="neg-control"><span class="mini-stat-lbl">Haftalık Maaş Büt.</span><span class="tabular" style="font-weight:800;">' + fmtMoney(cl.wageBudget) + '</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="data-table-wrap"><table class="data-table">' +
          '<thead><tr><th>Oyuncu</th><th>Mevki</th><th class="center-col">Yaş</th><th class="center-col">OVR</th><th class="center-col">POT</th><th>Rol</th><th class="num-col">Değer</th><th class="num-col">İşlem</th></tr></thead><tbody>' +
          roster.map(function (p) {
            var isClient = state.agency.clientIds.indexOf(p.id) !== -1;
            return '<tr class="clickable ' + (isClient ? 'highlight-row' : '') + '" data-open-player="' + esc(p.id) + '">' +
              '<td style="font-weight:700;">' + FA26.Graphics.renderFlag(p.country, 16) + ' ' + (isClient ? '<span class="gold">★</span> ' : '') + esc(p.name) + '</td>' +
              '<td>' + posBadgeHtml(p.pos) + '</td>' +
              '<td class="center-col tabular">' + p.age + '</td>' +
              '<td class="center-col"><span class="ovr-pill ' + ovrClass(p.ovr) + '">' + p.ovr + '</span></td>' +
              '<td class="center-col">' + formatPotDisplay(p) + '</td>' +
              '<td>' + rolePillHtml(p) + '</td>' +
              '<td class="num-col emerald">' + fmtMoney(p.value) + '</td>' +
              '<td class="num-col">' +
                (isClient ? '<span class="badge badge-gold">Ajansında</span>' : '<button class="btn btn-sm btn-primary" data-open-sign="' + esc(p.id) + '">+ Kat</button>') +
              '</td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div>' +
      '</div>';

    openModal(html);
  }

  function openPitchClubModal(playerId) {
    var p = state.players[playerId];
    if (!p) return;
    var win = FA26.Simulation.getTransferWindowStatus(state.week);
    var clients = state.agency.clientIds.map(function (id) { return state.players[id]; }).filter(Boolean);
    var clubs = FA26.Simulation.findInterestedClubs(state, p.id);
    var canTransfer = win.open || !p.clubId;

    var html = '' +
      '<div class="modal-head">' +
        '<div style="font-size:16px;font-weight:800;">⇄ Kulüplere Öner — İlgilenen Kulüpler</div>' +
        '<button class="btn btn-sm btn-ghost" data-close-modal="1">✕ Kapat</button>' +
      '</div>' +
      '<div class="modal-body">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap;">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<label class="muted" style="font-size:12px;font-weight:700;">OYUNCUN:</label>' +
            '<select id="pitch-player-sel" class="select">' +
              clients.map(function (c) {
                return '<option value="' + esc(c.id) + '"' + (c.id === p.id ? ' selected' : '') + '>' + esc(c.name) + ' (' + c.ovr + '/' + c.pot + ' · ' + FA26.Data.POSITIONS[c.pos].code + ')</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          (!canTransfer
            ? '<span class="badge badge-crimson">Transfer Penceresi Kapalı (Hafta 1-6 Yaz, Hafta 19-22 Kış)</span>'
            : '<span class="badge badge-emerald">Transfer Masası Açık — Hemen Görüşme Başlat</span>') +
        '</div>' +

        (clubs.length === 0
          ? '<div class="empty-state">Şu an bütçesi ve kadro yapısı uygun kulüp bulunamadı.</div>'
          : '<div class="data-table-wrap"><table class="data-table">' +
              '<thead><tr><th>Kulüp</th><th>Lig</th><th>Tahmini Oynama Rolü</th><th class="num-col">Bütçe</th><th class="num-col">Masa Aç</th></tr></thead><tbody>' +
              clubs.map(function (item) {
                return '<tr>' +
                  '<td>' + clubMiniHtml(item.club.id, 22) + '</td>' +
                  '<td class="muted">' + esc(item.league ? item.league.shortName : '') + '</td>' +
                  '<td><span class="badge badge-' + item.role.tone + '">' + esc(item.role.label) + '</span></td>' +
                  '<td class="num-col tabular">' + fmtMoney(item.club.transferBudget) + '</td>' +
                  '<td class="num-col" style="white-space:nowrap;">' +
                    '<button class="btn btn-sm btn-primary" data-start-neg="' + esc(p.id) + '|' + esc(item.club.id) + '|transfer"' + (!canTransfer ? ' disabled' : '') + '>Transfer</button> ' +
                    (p.clubId ? '<button class="btn btn-sm btn-ice" data-start-neg="' + esc(p.id) + '|' + esc(item.club.id) + '|loan"' + (!canTransfer ? ' disabled' : '') + '>Kiralık</button>' : '') +
                  '</td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>') +
      '</div>';

    openModal(html);

    var sel = $('pitch-player-sel');
    if (sel) {
      sel.addEventListener('change', function () {
        openPitchClubModal(sel.value);
      });
    }
  }

  function openSignAgencyModal(playerId) {
    var p = state.players[playerId];
    if (!p) return;
    var club = p.clubId ? state.clubs[p.clubId] : null;
    var recBonus = FA26.Simulation.getRecommendedSigningBonus(p);
    var maxBonus = Math.min(state.agency.cash, Math.max(recBonus * 3, 150000));
    var startBonus = Math.min(recBonus, state.agency.cash);

    var html = '' +
      '<div class="modal-head">' +
        '<div style="font-size:16px;font-weight:800;">★ Temsilcilik Sözleşmesi Teklif Et</div>' +
        '<button class="btn btn-sm btn-ghost" data-close-modal="1">✕ Kapat</button>' +
      '</div>' +
      '<div class="modal-body">' +
        '<div style="display:flex;align-items:center;gap:14px;margin-bottom:16px;">' +
          '<div class="portrait-frame">' + FA26.Graphics.renderPlayerPortrait(p, club, 68) + '</div>' +
          '<div>' +
            '<div style="font-size:16px;font-weight:800;">' + esc(p.name) + ' ' + posBadgeHtml(p.pos) + '</div>' +
            '<div style="margin-top:4px;display:flex;gap:8px;align-items:center;">' +
              '<span class="ovr-pill ' + ovrClass(p.ovr) + '">' + p.ovr + '</span>' +
              formatPotDisplay(p) +
              '<span class="muted">' + p.age + ' yaş · Değer: ' + fmtMoney(p.value) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="neg-control" style="margin-bottom:14px;">' +
          '<div class="neg-control-top">' +
            '<label for="sign-bonus-range">İmza Teşviki (Ajans Kasandan Ödenir — Mevcut Nakit: ' + fmtMoney(state.agency.cash) + ')</label>' +
            '<span id="sign-bonus-val" class="neg-val gold tabular">' + fmtMoney(startBonus) + '</span>' +
          '</div>' +
          '<input id="sign-bonus-range" type="range" min="0" max="' + maxBonus + '" step="5000" value="' + startBonus + '" />' +
          '<div class="muted" style="font-size:11.5px;">Önerilen imza teşviki: ' + fmtMoney(recBonus) + ' · Ajans İtibarın: ' + Math.round(state.agency.reputation) + '/100</div>' +
        '</div>' +

        '<div style="display:flex;justify-content:flex-end;gap:10px;">' +
          '<button class="btn" data-close-modal="1">Vazgeç</button>' +
          '<button id="btn-confirm-sign" class="btn btn-primary">✓ Temsilcilik Teklifini Sun</button>' +
        '</div>' +
      '</div>';

    openModal(html);

    var rngEl = $('sign-bonus-range');
    var valEl = $('sign-bonus-val');
    if (rngEl && valEl) {
      rngEl.addEventListener('input', function () {
        valEl.textContent = fmtMoney(Number(rngEl.value));
      });
    }
    var confBtn = $('btn-confirm-sign');
    if (confBtn) {
      confBtn.addEventListener('click', function () {
        var bonus = rngEl ? Number(rngEl.value) : 0;
        var res = FA26.Simulation.signPlayerToAgency(state, p.id, bonus);
        persistAuto();
        updateChrome();
        if (res.ok) {
          closeModal();
          renderMain();
          showToast(res.message, '');
        } else {
          showToast(res.message, 'crimson');
        }
      });
    }
  }

  /* KRİZ KARTI KARAR MODALI (Rongorongo Tarzı Karar Ağacı) */
  function openCrisisModal(crisisId) {
    var crisis = (state.activeCrises || []).find(function (c) { return c.id === crisisId; });
    if (!crisis) return;
    var evDef = FA26.Data.EVENTS.find(function (e) { return e.id === crisis.eventId; });
    if (!evDef) return;

    var p = state.players[crisis.playerId];
    var cl = crisis.clubId ? state.clubs[crisis.clubId] : null;
    var legalLvl = (state.agency.upgrades && state.agency.upgrades.legal) || 1;
    var legalConf = FA26.Data.UPGRADES.legal.levels[legalLvl - 1];

    var html = '' +
      '<div class="modal-head" style="background:linear-gradient(90deg,rgba(127,29,29,0.45),rgba(15,23,42,0.95));">' +
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<span class="badge badge-crimson">⚡ ACİL KRİZ KARTI</span>' +
          '<span class="badge badge-gold">' + esc(crisis.badge) + '</span>' +
          (legalConf.crisisShield > 0 ? '<span class="badge badge-emerald">⚖ Avukat Hasar Kalkanı: -%' + Math.round(legalConf.crisisShield * 100) + '</span>' : '') +
        '</div>' +
        '<button class="btn btn-sm btn-ghost" data-close-modal="1">✕ Sonra Bak</button>' +
      '</div>' +
      '<div class="modal-body">' +
        '<div style="display:flex;gap:16px;align-items:flex-start;margin-bottom:16px;flex-wrap:wrap;">' +
          (p ? '<div class="portrait-frame">' + FA26.Graphics.renderPlayerPortrait(p, cl, 68) + '</div>' : '') +
          '<div style="flex:1;min-width:240px;">' +
            '<h3 style="margin:0 0 6px;font-size:17px;font-weight:800;">' + esc(crisis.title) + '</h3>' +
            '<p style="margin:0 0 10px;color:var(--text-secondary);font-size:13px;line-height:1.5;">' + esc(crisis.narrative) + '</p>' +
            '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px;">' +
              (cl ? clubMiniHtml(cl.id, 20) : '') +
              (cl ? trustBadgeHtml(cl.id) : '') +
            '</div>' +
            (p ? renderPsychBars(p) : '') +
          '</div>' +
        '</div>' +

        '<div style="font-size:11.5px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:10px;">Kararını Seç — Menajer ' + esc(state.agency.managerName || 'Deniz Kaya') + ' (' + esc(state.agency.name) + ')</div>' +
        '<div style="display:flex;flex-direction:column;gap:9px;">' +
          evDef.choices.map(function (ch, idx) {
            var lockedLegal = ch.requiresLegal && legalLvl < ch.requiresLegal;
            var needCash = ch.effects && ch.effects.cash < 0 ? Math.abs(ch.effects.cash) : 0;
            var noCash = needCash > state.agency.cash;
            var disabled = lockedLegal || noCash;
            var isLegalOpt = !!ch.requiresLegal;

            return '<button class="crisis-choice-btn ' + (isLegalOpt ? 'legal-choice' : '') + '" data-resolve-crisis="' + esc(crisis.id) + '|' + idx + '"' + (disabled ? ' disabled' : '') + '>' +
              '<div style="display:flex;justify-content:space-between;align-items:center;width:100%;gap:8px;">' +
                '<span style="font-size:13.5px;font-weight:800;color:var(--text-primary);">' + (isLegalOpt ? '⚖ ' : '▸ ') + esc(ch.label) + '</span>' +
                (lockedLegal ? '<span class="badge badge-gold">Kilitli · Avukat Sv.' + ch.requiresLegal + ' Gerekli</span>'
                  : noCash ? '<span class="badge badge-crimson">Nakit Yetersiz (-' + fmtMoney(needCash) + ')</span>'
                  : (isLegalOpt ? '<span class="badge badge-gold">Özel Hukuk Hamlesi</span>' : '')) +
              '</div>' +
              '<span style="font-size:11.5px;color:var(--text-secondary);">' + esc(ch.hint) + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +
      '</div>';

    openModal(html);
  }

  /* =========================================================================
   * GLOBAL ARAMA PALETİ (/ veya Ctrl+K)
   * ========================================================================= */
  function openGlobalSearch() {
    $('search-backdrop').classList.remove('hidden');
    var inp = $('global-search-input');
    inp.value = '';
    ui.searchSelectedIdx = 0;
    updateSearchResults('');
    setTimeout(function () { inp.focus(); }, 20);
  }

  function closeGlobalSearch() {
    $('search-backdrop').classList.add('hidden');
  }

  function updateSearchResults(query) {
    var q = (query || '').trim().toLowerCase();
    var matches = [];

    /* Kulüplerde ara */
    var cKeys = Object.keys(state.clubs);
    for (var c = 0; c < cKeys.length; c++) {
      var cl = state.clubs[cKeys[c]];
      if (!q || cl.name.toLowerCase().indexOf(q) !== -1 || cl.shortName.toLowerCase().indexOf(q) !== -1) {
        matches.push({ kind: 'club', id: cl.id, score: cl.reputation + (q && cl.name.toLowerCase().indexOf(q) === 0 ? 50 : 0), obj: cl });
      }
    }

    /* Oyuncularda ara */
    var pKeys = Object.keys(state.players);
    for (var p = 0; p < pKeys.length; p++) {
      var pl = state.players[pKeys[p]];
      var posCode = (FA26.Data.POSITIONS[pl.pos] && FA26.Data.POSITIONS[pl.pos].code.toLowerCase()) || '';
      if (!q ||
          pl.name.toLowerCase().indexOf(q) !== -1 ||
          pl.pos.toLowerCase() === q ||
          posCode === q) {
        var isClient = state.agency.clientIds.indexOf(pl.id) !== -1;
        matches.push({ kind: 'player', id: pl.id, score: pl.ovr + (isClient ? 40 : 0), obj: pl });
      }
    }

    matches.sort(function (a, b) { return b.score - a.score; });
    ui.searchMatches = matches.slice(0, 14);
    ui.searchSelectedIdx = 0;
    renderSearchMatches();
  }

  function renderSearchMatches() {
    var container = $('global-search-results');
    if (!ui.searchMatches.length) {
      container.innerHTML = '<div class="empty-state" style="padding:20px;">Eşleşen oyuncu veya kulüp bulunamadı.</div>';
      return;
    }

    container.innerHTML = ui.searchMatches.map(function (m, idx) {
      var selCls = idx === ui.searchSelectedIdx ? 'selected' : '';
      if (m.kind === 'club') {
        var lg = FA26.Simulation.findLeague(state, m.obj.leagueId);
        return '<div class="search-result-row ' + selCls + '" data-search-pick="' + idx + '">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            FA26.Graphics.renderClubCrest(m.obj, 24) +
            '<div><div style="font-weight:700;">' + esc(m.obj.name) + '</div><div class="muted" style="font-size:11.5px;">Kulüp · ' + esc(lg ? lg.shortName : '') + '</div></div>' +
          '</div>' +
          '<span class="badge badge-ice">Güç ' + m.obj.reputation + '</span>' +
        '</div>';
      }
      var pl = m.obj;
      var cl = pl.clubId ? state.clubs[pl.clubId] : null;
      return '<div class="search-result-row ' + selCls + '" data-search-pick="' + idx + '">' +
        '<div style="display:flex;align-items:center;gap:10px;">' +
          FA26.Graphics.renderFlag(pl.country, 18) +
          posBadgeHtml(pl.pos) +
          '<div><div style="font-weight:700;">' + esc(pl.name) + '</div><div class="muted" style="font-size:11.5px;">' + (cl ? esc(cl.name) : 'Serbest Oyuncu') + ' · ' + pl.age + ' yaş</div></div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:6px;"><span class="ovr-pill ' + ovrClass(pl.ovr) + '">' + pl.ovr + '</span>' + formatPotDisplay(pl) + '</div>' +
      '</div>';
    }).join('');
  }

  function executeSearchPick(idx) {
    var item = ui.searchMatches[idx];
    if (!item) return;
    closeGlobalSearch();
    if (item.kind === 'club') openClubModal(item.id);
    else openPlayerModal(item.id);
  }

  /* =========================================================================
   * MERKEZİ OLAY YÖNETİMİ & KLAVYE KISAYOLLARI
   * ========================================================================= */
  function bindGlobalEvents() {
    /* Üst bar ve sol menü */
    $('btn-advance-week').addEventListener('click', handleAdvanceWeek);
    $('btn-global-search').addEventListener('click', openGlobalSearch);

    document.querySelectorAll('.nav-item[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-tab'));
      });
    });

    /* Modal kapatma (arka plan tıklama) */
    $('modal-backdrop').addEventListener('click', function (e) {
      if (e.target === $('modal-backdrop')) closeModal();
    });

    /* Arama paleti */
    $('search-backdrop').addEventListener('click', function (e) {
      if (e.target === $('search-backdrop')) closeGlobalSearch();
    });
    $('global-search-input').addEventListener('input', function (e) {
      updateSearchResults(e.target.value);
    });
    $('global-search-input').addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        ui.searchSelectedIdx = Math.min(ui.searchMatches.length - 1, ui.searchSelectedIdx + 1);
        renderSearchMatches();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        ui.searchSelectedIdx = Math.max(0, ui.searchSelectedIdx - 1);
        renderSearchMatches();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeSearchPick(ui.searchSelectedIdx);
      }
    });

    /* Delegasyon: Dinamik buton ve satır tıklamaları */
    document.addEventListener('click', function (e) {
      var target = e.target;

      var searchPick = target.closest('[data-search-pick]');
      if (searchPick) {
        executeSearchPick(Number(searchPick.getAttribute('data-search-pick')));
        return;
      }

      if (target.closest('[data-close-modal]')) {
        closeModal();
        return;
      }

      var navEl = target.closest('[data-nav]');
      if (navEl) {
        closeModal();
        switchTab(navEl.getAttribute('data-nav'));
        return;
      }

      var newsFil = target.closest('[data-news-filter]');
      if (newsFil) {
        ui.newsFilter = newsFil.getAttribute('data-news-filter');
        renderMain();
        return;
      }

      var cView = target.closest('[data-clients-view]');
      if (cView) {
        ui.clientsView = cView.getAttribute('data-clients-view');
        renderMain();
        return;
      }

      var scoutBtn = target.closest('[data-scout-player]');
      if (scoutBtn) {
        e.stopPropagation();
        var pid = scoutBtn.getAttribute('data-scout-player');
        var sRes = FA26.Simulation.scoutPlayer(state, pid);
        persistAuto();
        updateChrome();
        if (!$('modal-backdrop').classList.contains('hidden')) openPlayerModal(pid);
        renderMain();
        showToast(sRes.message, sRes.ok ? 'ice' : 'crimson');
        return;
      }

      var signOpenBtn = target.closest('[data-open-sign]');
      if (signOpenBtn) {
        e.stopPropagation();
        openSignAgencyModal(signOpenBtn.getAttribute('data-open-sign'));
        return;
      }

      var pitchBtn = target.closest('[data-pitch-player]');
      if (pitchBtn) {
        e.stopPropagation();
        openPitchClubModal(pitchBtn.getAttribute('data-pitch-player'));
        return;
      }

      var renewBtn = target.closest('[data-renew-player]');
      if (renewBtn) {
        e.stopPropagation();
        var rPid = renewBtn.getAttribute('data-renew-player');
        var rp = state.players[rPid];
        if (rp && rp.clubId) {
          var cdR = FA26.Simulation.checkNegotiationCooldown(state, rPid, 'renewal');
          if (!cdR.ok) {
            showToast(cdR.message, 'gold');
            return;
          }
          var neg = FA26.Simulation.createNegotiation(state, rPid, rp.clubId, 'renewal', 'outgoing');
          if (!neg) return;
          ui.selectedNegId = neg.id;
          closeModal();
          persistAuto();
          switchTab('transfers');
          showToast(rp.name + ' için sözleşme yenileme masası açıldı!', 'gold');
        }
        return;
      }

      var startNegBtn = target.closest('[data-start-neg]');
      if (startNegBtn) {
        var parts = startNegBtn.getAttribute('data-start-neg').split('|');
        var cdT = FA26.Simulation.checkNegotiationCooldown(state, parts[0], parts[2]);
        if (!cdT.ok) {
          showToast(cdT.message, 'gold');
          return;
        }
        var newNeg = FA26.Simulation.createNegotiation(state, parts[0], parts[1], parts[2], 'outgoing');
        if (newNeg) {
          ui.selectedNegId = newNeg.id;
          closeModal();
          persistAuto();
          switchTab('transfers');
          showToast('Pazarlık masası açıldı!', '');
        }
        return;
      }

      var selNeg = target.closest('[data-select-neg]');
      if (selNeg) {
        ui.selectedNegId = selNeg.getAttribute('data-select-neg');
        renderMain();
        return;
      }

      var accNeg = target.closest('[data-neg-accept]');
      if (accNeg) {
        var aRes = FA26.Simulation.acceptCurrentOffer(state, accNeg.getAttribute('data-neg-accept'));
        persistAuto();
        updateChrome();
        renderMain();
        showToast(aRes.message, aRes.ok ? '' : 'crimson');
        return;
      }

      var rejNeg = target.closest('[data-neg-reject]');
      if (rejNeg) {
        FA26.Simulation.rejectNegotiation(state, rejNeg.getAttribute('data-neg-reject'));
        persistAuto();
        updateChrome();
        renderMain();
        showToast('Pazarlık masasından kalktın.', 'gold');
        return;
      }

      var prBtn = target.closest('[data-pr-boost]');
      if (prBtn) {
        var prPid = prBtn.getAttribute('data-pr-boost');
        var prRes = FA26.Simulation.boostClientMedia(state, prPid);
        persistAuto();
        updateChrome();
        if (prRes.ok) openPlayerModal(prPid);
        renderMain();
        showToast(prRes.message, prRes.ok ? '' : 'crimson');
        return;
      }

      var relBtn = target.closest('[data-release-client]');
      if (relBtn) {
        var relPid = relBtn.getAttribute('data-release-client');
        var relP = state.players[relPid];
        FA26.Simulation.releaseClient(state, relPid);
        closeModal();
        persistAuto();
        updateChrome();
        renderMain();
        showToast((relP ? relP.name : 'Oyuncu') + ' ile temsilcilik sözleşmesi sonlandırıldı.', 'gold');
        return;
      }

      var buyUp = target.closest('[data-buy-upgrade]');
      if (buyUp) {
        var uRes = FA26.Simulation.purchaseUpgrade(state, buyUp.getAttribute('data-buy-upgrade'));
        persistAuto();
        updateChrome();
        renderMain();
        showToast(uRes.message, uRes.ok ? '' : 'crimson');
        return;
      }

      var lgTierBtn = target.closest('[data-lg-tier]');
      if (lgTierBtn) {
        ui.leagueTier = Number(lgTierBtn.getAttribute('data-lg-tier'));
        renderMain();
        return;
      }

      var lgSel = target.closest('[data-select-league]');
      if (lgSel) {
        ui.selectedLeagueId = lgSel.getAttribute('data-select-league');
        renderMain();
        return;
      }

      var lgSub = target.closest('[data-lg-sub]');
      if (lgSub) {
        ui.leagueSubTab = lgSub.getAttribute('data-lg-sub');
        renderMain();
        return;
      }

      /* Kriz Kartı Aç / Çöz */
      var openCr = target.closest('[data-open-crisis]');
      if (openCr) {
        openCrisisModal(openCr.getAttribute('data-open-crisis'));
        return;
      }

      var resCr = target.closest('[data-resolve-crisis]');
      if (resCr) {
        var cParts = resCr.getAttribute('data-resolve-crisis').split('|');
        var cRes = FA26.Events.resolveCrisis(state, cParts[0], Number(cParts[1]));
        if (!cRes.ok) {
          showToast(cRes.message, 'crimson');
          return;
        }
        closeModal();
        persistAuto();
        updateChrome();
        renderMain();
        showToast(cRes.outcome + (cRes.summary ? ' (' + cRes.summary + ')' : ''), cRes.shieldApplied ? 'gold' : '');
        return;
      }

      /* Borsa & Başkanlık Etkileşimleri */
      var mSub = target.closest('[data-market-sub]');
      if (mSub) {
        ui.marketSubTab = mSub.getAttribute('data-market-sub');
        renderMain();
        return;
      }

      var mFil = target.closest('[data-market-filter]');
      if (mFil) {
        ui.marketFilter = mFil.getAttribute('data-market-filter');
        renderMain();
        return;
      }

      var selSt = target.closest('[data-select-stock]');
      if (selSt) {
        ui.selectedStockClubId = selSt.getAttribute('data-select-stock');
        renderMain();
        return;
      }

      var jumpSt = target.closest('[data-jump-stock]');
      if (jumpSt) {
        ui.selectedStockClubId = jumpSt.getAttribute('data-jump-stock');
        ui.marketSubTab = 'stocks';
        closeModal();
        switchTab('market');
        return;
      }

      var buySt = target.closest('[data-buy-stock]');
      if (buySt) {
        var bParts = buySt.getAttribute('data-buy-stock').split('|');
        var bRes = FA26.Investments.buyClubShares(state, bParts[0], Number(bParts[1]));
        persistAuto();
        updateChrome();
        renderMain();
        showToast(bRes.message, bRes.ok ? '' : 'crimson');
        return;
      }

      var sellSt = target.closest('[data-sell-stock]');
      if (sellSt) {
        var slParts = sellSt.getAttribute('data-sell-stock').split('|');
        var slRes = FA26.Investments.sellClubShares(state, slParts[0], Number(slParts[1]));
        persistAuto();
        updateChrome();
        renderMain();
        showToast(slRes.message, slRes.ok ? 'gold' : 'crimson');
        return;
      }

      var tkBtn = target.closest('[data-takeover-club]');
      if (tkBtn) {
        var tkCid = tkBtn.getAttribute('data-takeover-club');
        var tkRes = FA26.Investments.takeoverClub(state, tkCid);
        if (tkRes.ok) {
          ui.selectedOwnedClubId = tkCid;
          ui.marketSubTab = 'presidency';
        }
        persistAuto();
        updateChrome();
        renderMain();
        showToast(tkRes.message, tkRes.ok ? 'gold' : 'crimson');
        return;
      }

      var mngOwned = target.closest('[data-manage-owned]');
      if (mngOwned) {
        ui.selectedOwnedClubId = mngOwned.getAttribute('data-manage-owned');
        ui.marketSubTab = 'presidency';
        renderMain();
        return;
      }

      var selOwned = target.closest('[data-select-owned]');
      if (selOwned) {
        ui.selectedOwnedClubId = selOwned.getAttribute('data-select-owned');
        renderMain();
        return;
      }

      var upFac = target.closest('[data-upgrade-facility]');
      if (upFac) {
        var fParts = upFac.getAttribute('data-upgrade-facility').split('|');
        var fRes = FA26.Investments.upgradeClubFacility(state, fParts[0], fParts[1]);
        persistAuto();
        updateChrome();
        renderMain();
        showToast(fRes.message, fRes.ok ? 'gold' : 'crimson');
        return;
      }

      var injBud = target.closest('[data-inject-budget]');
      if (injBud) {
        var iParts = injBud.getAttribute('data-inject-budget').split('|');
        var iRes = FA26.Investments.injectClubBudget(state, iParts[0], Number(iParts[1]));
        persistAuto();
        updateChrome();
        renderMain();
        showToast(iRes.message, iRes.ok ? 'ice' : 'crimson');
        return;
      }

      /* Finansal Yatırımlar (Yatır / Bozdur) */
      var invBtn = target.closest('[data-invest]');
      if (invBtn) {
        var ivParts = invBtn.getAttribute('data-invest').split('|');
        var ivRes = FA26.Investments.investInVehicle(state, ivParts[0], Number(ivParts[1]));
        persistAuto();
        updateChrome();
        renderMain();
        showToast(ivRes.message, ivRes.ok ? '' : 'crimson');
        return;
      }

      var wdrBtn = target.closest('[data-withdraw]');
      if (wdrBtn) {
        var wdRes = FA26.Investments.withdrawFromVehicle(state, wdrBtn.getAttribute('data-withdraw'));
        persistAuto();
        updateChrome();
        renderMain();
        showToast(wdRes.message, wdRes.ok ? 'gold' : 'crimson');
        return;
      }

      var fixWk = target.closest('[data-fix-week]');
      if (fixWk) {
        ui.leagueFixtureWeek = Number(fixWk.getAttribute('data-fix-week'));
        renderMain();
        return;
      }

      var watchBtn = target.closest('[data-watch-fixture]');
      if (watchBtn) {
        ui.matchFixtureId = watchBtn.getAttribute('data-watch-fixture');
        switchTab('match');
        return;
      }

      var saveSlotBtn = target.closest('[data-save-slot]');
      if (saveSlotBtn) {
        var sid = saveSlotBtn.getAttribute('data-save-slot');
        FA26.Storage.saveSlot(sid, state);
        renderMain();
        showToast('Slot ' + sid + ' kaydedildi!', '');
        return;
      }

      var loadSlotBtn = target.closest('[data-load-slot]');
      if (loadSlotBtn) {
        var lid = loadSlotBtn.getAttribute('data-load-slot');
        FA26.Storage.loadSlot(lid, function (loaded) {
          if (!loaded) { showToast('Kayıt yüklenemedi.', 'crimson'); return; }
          enterCareer(loaded, 'Slot ' + lid + ' yüklendi! (' + loaded.agency.name + ')', 'ice', true);
        });
        return;
      }

      var delSlotBtn = target.closest('[data-del-slot]');
      if (delSlotBtn) {
        var did = delSlotBtn.getAttribute('data-del-slot');
        FA26.Storage.deleteSlot(did);
        renderMain();
        showToast('Slot ' + did + ' silindi.', 'gold');
        return;
      }

      /* Kulüp veya Oyuncu Profili Açma */
      var openClub = target.closest('[data-open-club]');
      if (openClub) {
        e.stopPropagation();
        openClubModal(openClub.getAttribute('data-open-club'));
        return;
      }

      var openPlayer = target.closest('[data-open-player]');
      if (openPlayer) {
        openPlayerModal(openPlayer.getAttribute('data-open-player'));
        return;
      }
    });

    /* Başlangıç ekranından JSON Kayıt Yükleme */
    var startJsonInput = $('start-import-json-input');
    if (startJsonInput) {
      startJsonInput.addEventListener('change', function () {
        var file = startJsonInput.files && startJsonInput.files[0];
        startJsonInput.value = '';
        if (!file) return;
        FA26.Storage.importFromJSON(file, function (res) {
          if (!res.ok) {
            showToast(res.message, 'crimson');
            return;
          }
          enterCareer(res.state, 'JSON kaydı başarıyla yüklendi! (' + res.state.agency.name + ')', '', true);
        });
      });
    }

    /* Klavye Kısayolları: Space (Hafta İlerlet), 1-9 (Sekmeler), / veya Ctrl+K (Arama), Esc (Kapat) */
    document.addEventListener('keydown', function (e) {
      if (ui.startVisible || !state) return;
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      var inInput = tag === 'input' || tag === 'textarea' || tag === 'select';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openGlobalSearch();
        return;
      }

      if (e.key === 'Escape') {
        if (!$('search-backdrop').classList.contains('hidden')) {
          closeGlobalSearch();
          return;
        }
        if (!$('modal-backdrop').classList.contains('hidden')) {
          closeModal();
          return;
        }
      }

      if (inInput) return;

      if (e.key === '/') {
        e.preventDefault();
        openGlobalSearch();
        return;
      }

      var modalOpen = !$('modal-backdrop').classList.contains('hidden') || !$('search-backdrop').classList.contains('hidden');
      if (modalOpen) return;

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        handleAdvanceWeek();
        return;
      }

      var tabMap = {
        '1': 'dashboard',
        '2': 'clients',
        '3': 'scout',
        '4': 'transfers',
        '5': 'leagues',
        '6': 'match',
        '7': 'market',
        '8': 'agency',
        '9': 'settings'
      };
      if (tabMap[e.key]) {
        e.preventDefault();
        switchTab(tabMap[e.key]);
      }
    });

    global.addEventListener('resize', function () {
      if (activeTab === 'match' && ui.matchRenderer) {
        ui.matchRenderer.resize();
      }
      if (activeTab === 'market' && ui.marketSubTab === 'stocks' && FA26.Charts && state && state.stocks && ui.selectedStockClubId) {
        var stObj = state.stocks[ui.selectedStockClubId];
        if (stObj) FA26.Charts.renderStockChart($('stock-price-canvas'), stObj.history, { avgBuyPrice: stObj.avgBuyPrice });
      }
    });
  }

  /* =========================================================================
   * BAŞLANGIÇ & YENİ KARİYER KURULUM EKRANI
   * ========================================================================= */
  function getStartCountryConf(code) {
    var list = (FA26.Data && FA26.Data.START_COUNTRIES) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].code === code) return list[i];
    }
    return list[0] || { code: 'TR', name: 'Türkiye', leagueId: 'tr', leagueShort: 'Süper Lig', tier2DefaultStock: 'tr2_bursa' };
  }

  function resetSessionUI(targetState) {
    ui.newsFilter = 'all';
    ui.clientsView = 'cards';
    ui.scoutSearch = '';
    ui.scoutLeague = 'all';
    ui.scoutPos = 'all';
    ui.scoutMaxAge = '24';
    ui.scoutSpecial = 'all';
    ui.scoutSort = 'pot';
    ui.selectedNegId = null;
    ui.leagueTier = 1;
    ui.leagueSubTab = 'table';
    ui.leagueFixtureWeek = targetState ? targetState.week : 1;
    ui.marketSubTab = 'stocks';
    ui.marketFilter = 'all';
    ui.marketSearch = '';
    ui.selectedOwnedClubId = null;
    ui.matchFixtureId = null;
    ui.matchResultCache = {};
    ui.searchSelectedIdx = 0;
    ui.searchMatches = [];

    var startConf = getStartCountryConf(targetState && targetState.agency && targetState.agency.startCountry);
    ui.selectedLeagueId = startConf.leagueId || 'tr';
    if (startConf.tier2DefaultStock && targetState && targetState.clubs && targetState.clubs[startConf.tier2DefaultStock]) {
      ui.selectedStockClubId = startConf.tier2DefaultStock;
    } else {
      ui.selectedStockClubId = 'tr2_bursa';
    }

    var toastBox = $('toast-container');
    if (toastBox) toastBox.innerHTML = '';
  }

  function showStartScreen(mode, fromInGame) {
    if (ui.matchRenderer) {
      ui.matchRenderer.destroy();
      ui.matchRenderer = null;
    }
    closeModal();
    closeGlobalSearch();
    ui.startVisible = true;
    ui.startMode = mode || (ui.pendingSavedState ? 'continue' : 'setup');
    ui.startFromInGame = !!fromInGame;

    var shell = $('app-shell');
    var startEl = $('start-screen');
    if (shell) shell.classList.add('hidden');
    if (startEl) startEl.classList.remove('hidden');
    renderStartScreen();
  }

  function enterCareer(targetState, toastMsg, toastTone, shouldPersist, preserveSession) {
    if (ui.matchRenderer) {
      ui.matchRenderer.destroy();
      ui.matchRenderer = null;
    }
    closeModal();
    closeGlobalSearch();
    state = targetState;
    FA26.State = state;
    ui.pendingSavedState = state;

    if (!preserveSession) {
      resetSessionUI(state);
    }

    if (shouldPersist) {
      persistAuto();
    }

    ui.startVisible = false;
    ui.startFromInGame = false;
    var startEl = $('start-screen');
    var shell = $('app-shell');
    if (startEl) {
      startEl.classList.add('hidden');
      startEl.innerHTML = '';
    }
    if (shell) shell.classList.remove('hidden');

    if (!preserveSession) {
      activeTab = 'dashboard';
    }
    updateChrome();
    renderMain();
    if (toastMsg) showToast(toastMsg, toastTone || '');
  }

  function updateSetupLivePreview() {
    var f = ui.setupForm;
    var dispAgency = (f.agencyName || '').trim() || 'Anatolia Pro Sports';
    var dispMgr = (f.managerName || '').trim() || 'Deniz Kaya';
    var dispShort = FA26.Graphics.sanitizeAgencyShort(f.agencyShort, dispAgency);
    var theme = FA26.Graphics.getAgencyTheme(f.agencyColor);
    var country = getStartCountryConf(f.startCountry);

    var ring = $('setup-preview-emblem');
    if (ring) {
      ring.innerHTML = FA26.Graphics.renderAgencyEmblem({
        agencyColor: f.agencyColor,
        agencyShort: dispShort,
        agencyName: dispAgency
      }, 68);
    }
    var topEmb = $('setup-top-emblem');
    if (topEmb) {
      topEmb.innerHTML = FA26.Graphics.renderAgencyEmblem({
        agencyColor: f.agencyColor,
        agencyShort: dispShort,
        agencyName: dispAgency
      }, 38);
    }
    var agEl = $('setup-preview-agency');
    if (agEl) agEl.textContent = dispAgency;
    var mgrEl = $('setup-preview-manager');
    if (mgrEl) mgrEl.textContent = 'Menajer: ' + dispMgr;
    var cntEl = $('setup-preview-country');
    if (cntEl) cntEl.innerHTML = FA26.Graphics.renderFlag(country.code, 18) + '<span>' + esc(country.name) + ' · ' + esc(country.leagueShort) + '</span>';
    var thEl = $('setup-preview-theme');
    if (thEl) thEl.textContent = theme.name + ' (' + dispShort + ')';
    var card = $('setup-preview-card');
    if (card) card.style.setProperty('--preview-glow', theme.glow);
  }

  function renderStartScreen() {
    var root = $('start-screen');
    if (!root) return;

    /* MOD A: KAYITLI KARİYER HIZLI DEVAM KARTI */
    if (ui.startMode === 'continue' && ui.pendingSavedState) {
      var sv = ui.pendingSavedState;
      var svCountry = getStartCountryConf(sv.agency.startCountry);
      var svMgr = sv.agency.managerName || 'Deniz Kaya';
      var svDate = FA26.Simulation.getWeekDateLabel(sv.season, sv.week);

      root.innerHTML = '' +
        '<div class="start-shell continue-shell">' +
          '<div class="start-top-bar">' +
            '<div class="start-brand-row">' +
              FA26.Graphics.renderAgencyEmblem(sv.agency, 40) +
              '<div>' +
                '<div class="start-kicker">★ FOOTBALL AGENT 2026</div>' +
                '<h1 class="start-title">Kariyerine Hoş Geldin</h1>' +
                '<p class="start-subtitle">Kaldığın yerden tek tıkla devam et veya yeni bir temsilcilik kariyeri başlat.</p>' +
              '</div>' +
            '</div>' +
            '<span class="badge badge-emerald">OTOMATİK KAYIT HAZIR</span>' +
          '</div>' +

          '<div class="continue-body">' +
            '<div class="continue-career-card">' +
              '<div class="continue-career-head">' +
                '<div class="continue-career-id">' +
                  FA26.Graphics.renderAgencyEmblem(sv.agency, 56) +
                  '<div style="min-width:0;">' +
                    '<div class="continue-agency-name">' + esc(sv.agency.name) + '</div>' +
                    '<div class="continue-manager-row">' +
                      '<span>Menajer: <strong class="ice">' + esc(svMgr) + '</strong></span>' +
                      '<span>·</span>' +
                      '<span style="display:inline-flex;align-items:center;gap:5px;">' + FA26.Graphics.renderFlag(svCountry.code, 16) + esc(svCountry.name) + '</span>' +
                    '</div>' +
                  '</div>' +
                '</div>' +
                '<span class="badge badge-gold">' + esc(sv.agency.agencyShort || 'APS') + '</span>' +
              '</div>' +

              '<div class="continue-stats-grid tabular">' +
                '<div class="continue-stat-box">' +
                  '<div class="continue-stat-lbl">Sezon / Hafta</div>' +
                  '<div class="continue-stat-val">S' + sv.season + '/' + String(sv.season + 1).slice(2) + ' · H' + sv.week + '</div>' +
                '</div>' +
                '<div class="continue-stat-box">' +
                  '<div class="continue-stat-lbl">Ajans Nakdi</div>' +
                  '<div class="continue-stat-val ' + (sv.agency.cash >= 0 ? 'emerald' : 'crimson') + '">' + fmtMoney(sv.agency.cash) + '</div>' +
                '</div>' +
                '<div class="continue-stat-box">' +
                  '<div class="continue-stat-lbl">Ajans İtibarı</div>' +
                  '<div class="continue-stat-val gold">' + Math.round(sv.agency.reputation) + ' / 100</div>' +
                '</div>' +
                '<div class="continue-stat-box">' +
                  '<div class="continue-stat-lbl">Portföy</div>' +
                  '<div class="continue-stat-val ice">' + sv.agency.clientIds.length + ' Oyuncu</div>' +
                '</div>' +
              '</div>' +

              '<div style="font-size:11.5px;color:var(--text-muted);display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
                '<span>Tarih: ' + esc(svDate) + '</span>' +
                '<span>' + sv.agency.completedTransfers + ' transfer · ' + (sv.agency.ownedClubIds || []).length + ' kulüp başkanlığı</span>' +
              '</div>' +
            '</div>' +

            '<button id="btn-continue-career" class="btn btn-primary btn-start-cta" type="button">▶ Kariyere Devam Et</button>' +

            '<div class="continue-secondary-row">' +
              '<button id="btn-goto-new-career" class="btn btn-gold" type="button">+ Yeni Kariyer Başlat</button>' +
              '<button id="btn-start-import-json" class="btn btn-ice" type="button">⬆ JSON Kayıt Yükle</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      $('btn-continue-career').addEventListener('click', function () {
        enterCareer(ui.pendingSavedState, 'Hoş geldin ' + (ui.pendingSavedState.agency.managerName || 'Menajer') + '!', '', false);
      });
      $('btn-goto-new-career').addEventListener('click', function () {
        ui.startMode = 'setup';
        renderStartScreen();
      });
      $('btn-start-import-json').addEventListener('click', function () {
        var inp = $('start-import-json-input');
        if (inp) inp.click();
      });
      return;
    }

    /* MOD B: YENİ KARİYER KURULUM FORMU */
    var f = ui.setupForm;
    var themes = FA26.Data.AGENCY_THEMES || [];
    var countries = FA26.Data.START_COUNTRIES || [];
    var canGoBack = !!(ui.startFromInGame && state) || !!ui.pendingSavedState;
    var backLabel = (ui.startFromInGame && state) ? '← Mevcut Kariyere Dön' : '← Kayıtlı Kariyere Dön';

    root.innerHTML = '' +
      '<div class="start-shell">' +
        '<div class="start-top-bar">' +
          '<div class="start-brand-row">' +
            '<div id="setup-top-emblem" style="display:flex;align-items:center;flex-shrink:0;">' +
              FA26.Graphics.renderAgencyEmblem({ agencyColor: f.agencyColor, agencyShort: f.agencyShort, agencyName: f.agencyName }, 38) +
            '</div>' +
            '<div>' +
              '<div class="start-kicker">★ PC FUTBOL MENAJERLİĞİ &amp; TEMSİLCİLİK</div>' +
              '<h1 class="start-title">Football Agent 2026 — Yeni Kariyer</h1>' +
              '<p class="start-subtitle">Menajer kimliğini, ajans markanı ve başlangıç ligini seç; hemen masaya otur.</p>' +
            '</div>' +
          '</div>' +
          '<div class="start-top-actions">' +
            (canGoBack ? '<button id="btn-setup-back" class="btn btn-sm" type="button">' + backLabel + '</button>' : '') +
            '<button id="btn-setup-import-json" class="btn btn-sm btn-ice" type="button">⬆ JSON Kayıt Yükle</button>' +
          '</div>' +
        '</div>' +

        '<div class="setup-layout">' +
          /* Sol Sütun: 4 Kişiselleştirme Alanı */
          '<div class="setup-form-col">' +
            /* 1 & 2: Menajer Adı & Ajans Adı */
            '<div class="setup-row-2">' +
              '<div class="setup-field">' +
                '<div class="setup-label-row">' +
                  '<label class="setup-label" for="setup-manager-name">1. Menajer Adı</label>' +
                  '<span class="setup-hint">Boşsa: Deniz Kaya</span>' +
                '</div>' +
                '<input id="setup-manager-name" class="input" type="text" maxlength="32" placeholder="Adın Soyadın" value="' + esc(f.managerName) + '" autocomplete="off" />' +
              '</div>' +
              '<div class="setup-field">' +
                '<div class="setup-label-row">' +
                  '<label class="setup-label" for="setup-agency-name">2. Ajans Adı</label>' +
                  '<span class="setup-hint">Marka başlığın</span>' +
                '</div>' +
                '<input id="setup-agency-name" class="input" type="text" maxlength="36" placeholder="Anatolia Pro Sports" value="' + esc(f.agencyName) + '" autocomplete="off" />' +
              '</div>' +
            '</div>' +

            /* 3: Renk Teması & Arma Kısaltması */
            '<div class="theme-short-row">' +
              '<div class="setup-field">' +
                '<div class="setup-label-row">' +
                  '<span class="setup-label">3. Ajans Renk Teması &amp; Kalkan</span>' +
                  '<span class="setup-hint">5 modern stil</span>' +
                '</div>' +
                '<div class="theme-swatch-grid">' +
                  themes.map(function (t) {
                    var act = t.id === f.agencyColor ? ' active' : '';
                    return '<button type="button" class="theme-swatch' + act + '" data-pick-theme="' + esc(t.id) + '" style="--swatch-c1:' + t.c1 + ';--swatch-glow:' + t.glow + ';">' +
                      '<span class="theme-swatch-dot" style="background:linear-gradient(135deg,' + t.c1 + ',' + t.c2 + ');"></span>' +
                      '<span>' + esc(t.shortLabel) + '</span>' +
                    '</button>';
                  }).join('') +
                '</div>' +
              '</div>' +
              '<div class="setup-field">' +
                '<div class="setup-label-row">' +
                  '<label class="setup-label" for="setup-agency-short">Arma (2-3)</label>' +
                '</div>' +
                '<input id="setup-agency-short" class="input short-code-input" type="text" maxlength="3" placeholder="APS" value="' + esc(f.agencyShort) + '" autocomplete="off" />' +
              '</div>' +
            '</div>' +

            /* 4: Başlangıç Ülkesi */
            '<div class="setup-field">' +
              '<div class="setup-label-row">' +
                '<span class="setup-label">4. Başlangıç Ülkesi</span>' +
                '<span class="setup-hint">Başlangıç oyuncularının merkezi</span>' +
              '</div>' +
              '<div class="country-grid">' +
                countries.map(function (c) {
                  var act = c.code === f.startCountry ? ' active' : '';
                  return '<button type="button" class="country-option' + act + '" data-pick-country="' + esc(c.code) + '">' +
                    FA26.Graphics.renderFlag(c.code, 22) +
                    '<div style="min-width:0;">' +
                      '<div class="country-option-name">' + esc(c.name) + '</div>' +
                      '<div class="country-option-league">' + esc(c.leagueShort) + '</div>' +
                    '</div>' +
                  '</button>';
                }).join('') +
              '</div>' +
            '</div>' +

            '<div class="setup-balance-note">' +
              '<strong>Dengeli Başlangıç:</strong> İlk 3 ajans oyuncun seçtiğin ülkenin 1. liginden gelir; başlangıç bütçesi (<strong class="emerald">€250.000</strong>), ajans itibarı (<strong class="gold">28/100</strong>) ve 12 liglik makro ekonomi tüm ülkelerde sabit kalır.' +
            '</div>' +
          '</div>' +

          /* Sağ Sütun: Canlı Yayın Kimlik Önizlemesi & Başlat CTA */
          '<div id="setup-preview-card" class="setup-preview-card">' +
            '<div class="preview-emblem-stage">' +
              '<div id="setup-preview-emblem" class="preview-emblem-ring"></div>' +
              '<div id="setup-preview-agency" class="preview-agency-title"></div>' +
              '<div id="setup-preview-manager" class="preview-manager-pill"></div>' +
            '</div>' +

            '<div class="preview-facts tabular">' +
              '<div class="preview-fact-box" style="grid-column:span 2;">' +
                '<div class="preview-fact-lbl">Başlangıç Merkezi</div>' +
                '<div id="setup-preview-country" class="preview-fact-val"></div>' +
              '</div>' +
              '<div class="preview-fact-box" style="grid-column:span 2;">' +
                '<div class="preview-fact-lbl">Tema &amp; Arma Stili</div>' +
                '<div id="setup-preview-theme" class="preview-fact-val gold"></div>' +
              '</div>' +
              '<div class="preview-fact-box">' +
                '<div class="preview-fact-lbl">Başlangıç Nakdi</div>' +
                '<div class="preview-fact-val emerald">€250.000</div>' +
              '</div>' +
              '<div class="preview-fact-box">' +
                '<div class="preview-fact-lbl">İtibar · Portföy</div>' +
                '<div class="preview-fact-val ice">28 · 3 Oyuncu</div>' +
              '</div>' +
            '</div>' +

            '<button id="btn-start-career-submit" class="btn btn-primary btn-start-cta" type="button">▶ Kariyeri Başlat</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    updateSetupLivePreview();

    /* Form dinleyicileri */
    var mgrInput = $('setup-manager-name');
    var agInput = $('setup-agency-name');
    var shortInput = $('setup-agency-short');

    if (mgrInput) {
      mgrInput.addEventListener('input', function () {
        ui.setupForm.managerName = mgrInput.value;
        updateSetupLivePreview();
      });
    }

    if (agInput) {
      agInput.addEventListener('input', function () {
        ui.setupForm.agencyName = agInput.value;
        if (!ui.setupForm.shortEdited) {
          var autoShort = FA26.Graphics.deriveAgencyShort(agInput.value || 'Anatolia Pro Sports');
          ui.setupForm.agencyShort = autoShort;
          if (shortInput) shortInput.value = autoShort;
        }
        updateSetupLivePreview();
      });
    }

    if (shortInput) {
      shortInput.addEventListener('input', function () {
        var val = shortInput.value.replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü]/g, '').toLocaleUpperCase('tr-TR').slice(0, 3);
        shortInput.value = val;
        ui.setupForm.agencyShort = val;
        ui.setupForm.shortEdited = val.length > 0;
        updateSetupLivePreview();
      });
    }

    root.querySelectorAll('[data-pick-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.setupForm.agencyColor = btn.getAttribute('data-pick-theme');
        root.querySelectorAll('[data-pick-theme]').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        updateSetupLivePreview();
      });
    });

    root.querySelectorAll('[data-pick-country]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.setupForm.startCountry = btn.getAttribute('data-pick-country');
        root.querySelectorAll('[data-pick-country]').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        updateSetupLivePreview();
      });
    });

    var backBtn = $('btn-setup-back');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        if (ui.startFromInGame && state) {
          enterCareer(state, null, '', false, true);
        } else if (ui.pendingSavedState) {
          ui.startMode = 'continue';
          renderStartScreen();
        }
      });
    }

    var impBtn = $('btn-setup-import-json');
    if (impBtn) {
      impBtn.addEventListener('click', function () {
        var inp = $('start-import-json-input');
        if (inp) inp.click();
      });
    }

    var submitBtn = $('btn-start-career-submit');
    if (submitBtn) {
      submitBtn.addEventListener('click', function () {
        var finalAgency = (ui.setupForm.agencyName || '').trim() || 'Anatolia Pro Sports';
        var finalManager = (ui.setupForm.managerName || '').trim() || 'Deniz Kaya';
        var finalShort = FA26.Graphics.sanitizeAgencyShort(ui.setupForm.agencyShort, finalAgency);
        var newWorld = FA26.Generator.generateWorld({
          managerName: finalManager,
          agencyName: finalAgency,
          agencyShort: finalShort,
          agencyColor: ui.setupForm.agencyColor,
          startCountry: ui.setupForm.startCountry
        });
        enterCareer(newWorld, finalAgency + ' kuruldu! Başarılar ' + finalManager + '!', 'gold', true);
      });
    }
  }

  /* UYGULAMA BAŞLATICI */
  function boot() {
    bindGlobalEvents();
    FA26.Storage.loadAuto(function (saved) {
      if (saved) {
        ui.pendingSavedState = saved;
        showStartScreen('continue', false);
      } else {
        ui.pendingSavedState = null;
        showStartScreen('setup', false);
      }
    });
  }

  FA26.App = {
    boot: boot,
    switchTab: switchTab,
    showStartScreen: showStartScreen,
    getState: function () { return state; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
