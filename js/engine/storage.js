/* Football Agent 2026 — Otomatik Kayıt (localStorage + IndexedDB) & JSON Dışa/İçe Aktarım */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});
  var AUTO_KEY = 'FA26_AUTOSAVE_V1';
  var SLOT_PREFIX = 'FA26_SLOT_V1_';
  var META_KEY = 'FA26_SLOTS_META_V1';
  var DB_NAME = 'FA26_StorageDB';
  var STORE_NAME = 'saves';

  function isFileProtocol() {
    try {
      return !!(global.location && global.location.protocol === 'file:');
    } catch (e) {
      return true;
    }
  }

  function openIDB(callback) {
    /* file:// protokolünde opaque origin nedeniyle IndexedDB engellenir/takılabilir; doğrudan localStorage kullan */
    if (isFileProtocol() || !global.indexedDB) {
      callback(null);
      return;
    }
    var settled = false;
    function finish(db) {
      if (settled) return;
      settled = true;
      callback(db || null);
    }
    var timer = setTimeout(function () { finish(null); }, 450);
    try {
      var req = global.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = function (e) { clearTimeout(timer); finish(e.target.result); };
      req.onerror = function () { clearTimeout(timer); finish(null); };
      req.onblocked = function () { clearTimeout(timer); finish(null); };
    } catch (err) {
      clearTimeout(timer);
      finish(null);
    }
  }

  function idbPut(key, serialized) {
    openIDB(function (db) {
      if (!db) return;
      try {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(serialized, key);
      } catch (e) {
        /* sessiz yedekleme hatası */
      }
    });
  }

  function idbGet(key, callback) {
    openIDB(function (db) {
      if (!db) { callback(null); return; }
      try {
        var tx = db.transaction(STORE_NAME, 'readonly');
        var req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = function () { callback(req.result || null); };
        req.onerror = function () { callback(null); };
      } catch (e) {
        callback(null);
      }
    });
  }

  function deriveShortForStorage(name) {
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

  function isValidThemeId(colorId) {
    var list = (FA26.Data && FA26.Data.AGENCY_THEMES) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === colorId) return true;
    }
    return false;
  }

  function isValidStartCountry(code) {
    var list = (FA26.Data && FA26.Data.START_COUNTRIES) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].code === code) return true;
    }
    return false;
  }

  function buildMeta(state) {
    var agName = (state.agency && (state.agency.name || state.agency.agencyName)) || 'Anatolia Pro Sports';
    return {
      agencyName: agName,
      managerName: (state.agency && state.agency.managerName) || 'Deniz Kaya',
      agencyShort: (state.agency && state.agency.agencyShort) || deriveShortForStorage(agName),
      agencyColor: (state.agency && isValidThemeId(state.agency.agencyColor)) ? state.agency.agencyColor : 'emerald',
      startCountry: (state.agency && isValidStartCountry(state.agency.startCountry)) ? state.agency.startCountry : 'TR',
      season: state.season,
      week: state.week,
      cash: state.agency.cash,
      reputation: Math.round(state.agency.reputation),
      clients: state.agency.clientIds.length,
      savedAt: new Date().toLocaleString('tr-TR')
    };
  }

  function validateState(obj) {
    return !!(
      obj &&
      typeof obj === 'object' &&
      obj.agency &&
      Array.isArray(obj.leagues) &&
      obj.clubs &&
      obj.players &&
      typeof obj.season === 'number' &&
      typeof obj.week === 'number'
    );
  }

  function saveAuto(state) {
    try {
      var str = JSON.stringify(state);
      try {
        global.localStorage.setItem(AUTO_KEY, str);
      } catch (lsErr) {
        /* localStorage doluysa IndexedDB yedeği devreye girer */
      }
      idbPut(AUTO_KEY, str);
      return true;
    } catch (e) {
      return false;
    }
  }

  /* v1 -> v2 & Kariyer Kimliği Güvenli Kayıt Göçü (Eski kayıtları kayıpsız yükseltir) */
  function migrateState(state) {
    if (!validateState(state)) return state;

    var rng = FA26.RNG ? FA26.RNG.create((state.rngState || state.seed || 2026) >>> 0) : null;

    var resolvedAgencyName = ((state.agency.name || state.agency.agencyName || 'Anatolia Pro Sports').trim() || 'Anatolia Pro Sports').slice(0, 40);
    state.agency.name = resolvedAgencyName;
    state.agency.agencyName = resolvedAgencyName;
    if (!state.agency.managerName || !String(state.agency.managerName).trim()) {
      state.agency.managerName = 'Deniz Kaya';
    } else {
      state.agency.managerName = String(state.agency.managerName).trim().slice(0, 36);
    }
    if (!state.agency.agencyShort || String(state.agency.agencyShort).trim().length < 2) {
      state.agency.agencyShort = deriveShortForStorage(resolvedAgencyName);
    } else {
      state.agency.agencyShort = String(state.agency.agencyShort).replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü]/g, '').toLocaleUpperCase('tr-TR').slice(0, 3) || deriveShortForStorage(resolvedAgencyName);
    }
    if (!isValidThemeId(state.agency.agencyColor)) {
      state.agency.agencyColor = 'emerald';
    }
    if (!isValidStartCountry(state.agency.startCountry)) {
      state.agency.startCountry = 'TR';
    }

    if (!Array.isArray(state.agency.clientIds)) state.agency.clientIds = [];
    if (!Array.isArray(state.agency.financeHistory)) state.agency.financeHistory = [];
    if (!Array.isArray(state.negotiations)) state.negotiations = [];
    if (!Array.isArray(state.transferLog)) state.transferLog = [];
    if (!Array.isArray(state.news)) state.news = [];
    if (!state.settings) state.settings = { autoSave: true, defaultMatchSpeed: 2 };
    if (state.settings.autoSave == null) state.settings.autoSave = true;
    if (!state.settings.defaultMatchSpeed) state.settings.defaultMatchSpeed = 2;

    if (!state.agency.upgrades) state.agency.upgrades = {};
    if (!state.agency.upgrades.office) state.agency.upgrades.office = 1;
    if (!state.agency.upgrades.scouting) state.agency.upgrades.scouting = 1;
    if (!state.agency.upgrades.legal) state.agency.upgrades.legal = 1;
    if (!state.agency.upgrades.finance) state.agency.upgrades.finance = 1;
    if (!state.agency.upgrades.media) state.agency.upgrades.media = 1;
    if (!state.agency.upgrades.medical) state.agency.upgrades.medical = 1;
    if (!state.agency.investments) state.agency.investments = {};
    if (!Array.isArray(state.agency.ownedClubIds)) state.agency.ownedClubIds = [];

    if (!state.clubTrust) state.clubTrust = {};
    if (!state.stocks) state.stocks = {};
    if (!Array.isArray(state.activeCrises)) state.activeCrises = [];
    if (!Array.isArray(state.crisisHistory)) state.crisisHistory = [];

    /* Mevcut liglere tier ve pairLeagueId bilgilerini işle */
    var existingLeagueIds = {};
    for (var l = 0; l < state.leagues.length; l++) {
      var lg = state.leagues[l];
      existingLeagueIds[lg.id] = true;
      var def = null;
      for (var d = 0; d < FA26.Data.LEAGUES.length; d++) {
        if (FA26.Data.LEAGUES[d].id === lg.id) { def = FA26.Data.LEAGUES[d]; break; }
      }
      if (def) {
        if (!lg.tier) lg.tier = def.tier || 1;
        if (!lg.pairLeagueId) lg.pairLeagueId = def.pairLeagueId || null;
        if (lg.relegateCount == null) lg.relegateCount = def.relegateCount || 0;
        if (lg.promoteCount == null) lg.promoteCount = def.promoteCount || 0;
      }
    }

    /* Eski v1 kaydında eksik olan 2. Kademe ligleri ve kulüpleri oluştur */
    if (FA26.Generator && FA26.Generator.populateLeagueFromDef && rng) {
      for (var ld = 0; ld < FA26.Data.LEAGUES.length; ld++) {
        var lDef = FA26.Data.LEAGUES[ld];
        if (!existingLeagueIds[lDef.id]) {
          FA26.Generator.populateLeagueFromDef(state, lDef, rng);
        }
      }
    }

    /* Kulüplere tesisler, güven puanı ve kalibre lig bütçe tavanı uygula */
    var cKeys = Object.keys(state.clubs);
    for (var c = 0; c < cKeys.length; c++) {
      var cl = state.clubs[cKeys[c]];
      if (!cl.facilities) cl.facilities = { stadium: 1, training: 1, academy: 1 };
      if (cl.ownedByUser == null) cl.ownedByUser = false;
      if (typeof state.clubTrust[cl.id] !== 'number') state.clubTrust[cl.id] = cl.ownedByUser ? 100 : 50;
      if (FA26.Economy && FA26.Economy.getLeagueBudgetBounds) {
        var clLg = null;
        for (var li = 0; li < state.leagues.length; li++) {
          if (state.leagues[li].id === cl.leagueId) { clLg = state.leagues[li]; break; }
        }
        if (clLg) {
          var bnd = FA26.Economy.getLeagueBudgetBounds(clLg);
          if (cl.transferBudget > bnd.max || cl.transferBudget < bnd.min) {
            cl.transferBudget = FA26.Economy.computeTargetTransferBudget(cl, clLg, 1.0);
          }
        }
      }
    }

    /* Oyunculara Mutluluk & Sadakat ekle */
    var pKeys = Object.keys(state.players);
    for (var p = 0; p < pKeys.length; p++) {
      var pl = state.players[pKeys[p]];
      if (pl.marketBuzz == null) pl.marketBuzz = 0;
      if (pl.happiness == null) pl.happiness = pl.morale != null ? pl.morale : 70;
      if (pl.loyalty == null) {
        var baseLoy = 70;
        if (pl.traits && pl.traits.indexOf('loyal') !== -1) baseLoy = 84;
        else if (pl.traits && pl.traits.indexOf('greedy') !== -1) baseLoy = 58;
        pl.loyalty = baseLoy;
      }
    }

    /* Hisse borsası & yatırımları eksiksiz başlat */
    if (FA26.Investments && rng) {
      FA26.Investments.initStockMarket(state, rng);
      FA26.Investments.ensureInvestmentsMap(state);
    }

    if (state.version < 2 && FA26.Events && rng && state.activeCrises.length === 0) {
      FA26.Events.generateWeeklyCrises(state, rng, true);
    }

    state.version = 2;
    return state;
  }

  function loadAuto(callback) {
    try {
      var raw = global.localStorage.getItem(AUTO_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (validateState(parsed)) {
          callback(migrateState(parsed));
          return;
        }
      }
    } catch (e) {
      /* IDB'den dene */
    }

    idbGet(AUTO_KEY, function (idbRaw) {
      if (idbRaw) {
        try {
          var parsed2 = JSON.parse(idbRaw);
          if (validateState(parsed2)) {
            callback(migrateState(parsed2));
            return;
          }
        } catch (err) {
          /* geçersiz */
        }
      }
      callback(null);
    });
  }

  function getSlotMetas() {
    try {
      var raw = global.localStorage.getItem(META_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function setSlotMeta(slotId, meta) {
    try {
      var metas = getSlotMetas();
      if (meta) metas[slotId] = meta;
      else delete metas[slotId];
      global.localStorage.setItem(META_KEY, JSON.stringify(metas));
    } catch (e) {
      /* yoksay */
    }
  }

  function saveSlot(slotId, state) {
    try {
      var key = SLOT_PREFIX + slotId;
      var str = JSON.stringify(state);
      try {
        global.localStorage.setItem(key, str);
      } catch (lsErr) {
        /* IDB'ye yaz */
      }
      idbPut(key, str);
      setSlotMeta(slotId, buildMeta(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadSlot(slotId, callback) {
    var key = SLOT_PREFIX + slotId;
    try {
      var raw = global.localStorage.getItem(key);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (validateState(parsed)) {
          callback(migrateState(parsed));
          return;
        }
      }
    } catch (e) {
      /* IDB'ye düş */
    }

    idbGet(key, function (idbRaw) {
      if (idbRaw) {
        try {
          var parsed2 = JSON.parse(idbRaw);
          if (validateState(parsed2)) {
            callback(migrateState(parsed2));
            return;
          }
        } catch (err) {}
      }
      callback(null);
    });
  }

  function deleteSlot(slotId) {
    var key = SLOT_PREFIX + slotId;
    try { global.localStorage.removeItem(key); } catch (e) {}
    setSlotMeta(slotId, null);
  }

  /* JSON Kayıt İndir */
  function exportToJSON(state) {
    try {
      var payload = JSON.stringify(state, null, 2);
      var blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'football-agent-2026-s' + state.season + '-h' + state.week + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      return true;
    } catch (e) {
      return false;
    }
  }

  /* JSON Kayıt Yükle */
  function importFromJSON(file, callback) {
    if (!file) {
      callback({ ok: false, message: 'Dosya seçilmedi.' });
      return;
    }
    var reader = new FileReader();
    reader.onload = function (ev) {
      try {
        var parsed = JSON.parse(ev.target.result);
        if (!validateState(parsed)) {
          callback({ ok: false, message: 'Geçersiz Football Agent 2026 kayıt dosyası.' });
          return;
        }
        callback({ ok: true, state: migrateState(parsed) });
      } catch (err) {
        callback({ ok: false, message: 'JSON okuma hatası: ' + err.message });
      }
    };
    reader.onerror = function () {
      callback({ ok: false, message: 'Dosya okunamadı.' });
    };
    reader.readAsText(file, 'utf-8');
  }

  FA26.Storage = {
    saveAuto: saveAuto,
    loadAuto: loadAuto,
    saveSlot: saveSlot,
    loadSlot: loadSlot,
    deleteSlot: deleteSlot,
    getSlotMetas: getSlotMetas,
    exportToJSON: exportToJSON,
    importFromJSON: importFromJSON,
    validateState: validateState,
    migrateState: migrateState
  };
})(window);
