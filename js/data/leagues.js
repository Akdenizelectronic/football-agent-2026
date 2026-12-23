/* Football Agent 2026 — 2 Kademeli Lig (12 Lig, 178 Kulüp), Personel, Yatırımlar & Tesis Verileri */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});
  FA26.Data = FA26.Data || {};

  FA26.Data.AGENCY_THEMES = [
    {
      id: 'emerald',
      name: 'Zümrüt & Buz',
      shortLabel: 'Zümrüt',
      c1: '#10b981',
      c2: '#0284c7',
      c3: '#6ee7b7',
      bg: '#0b1726',
      glow: 'rgba(16, 185, 129, 0.34)',
      shield: 'classic'
    },
    {
      id: 'gold',
      name: 'Şampiyon Altını',
      shortLabel: 'Altın',
      c1: '#f59e0b',
      c2: '#b45309',
      c3: '#fde68a',
      bg: '#161108',
      glow: 'rgba(245, 158, 11, 0.34)',
      shield: 'hex'
    },
    {
      id: 'ice',
      name: 'Buz Mavisi & Gece',
      shortLabel: 'Buz',
      c1: '#38bdf8',
      c2: '#1d4ed8',
      c3: '#bae6fd',
      bg: '#091529',
      glow: 'rgba(56, 189, 248, 0.34)',
      shield: 'modern'
    },
    {
      id: 'crimson',
      name: 'Yakut & Karbon',
      shortLabel: 'Yakut',
      c1: '#ef4444',
      c2: '#991b1b',
      c3: '#fca5a5',
      bg: '#190b10',
      glow: 'rgba(239, 68, 68, 0.34)',
      shield: 'iberian'
    },
    {
      id: 'purple',
      name: 'Kraliyet Moru',
      shortLabel: 'Kraliyet',
      c1: '#a855f7',
      c2: '#6d28d9',
      c3: '#e9d5ff',
      bg: '#140c24',
      glow: 'rgba(168, 85, 247, 0.34)',
      shield: 'crest'
    }
  ];

  FA26.Data.START_COUNTRIES = [
    {
      code: 'TR',
      name: 'Türkiye',
      leagueId: 'tr',
      leagueShort: 'Süper Lig',
      tier2DefaultStock: 'tr2_bursa',
      starterClubs: { mid: 'tr_goz', giant: 'tr_aslan', showcase: 'tr_firtina', foreignBuyer: 'de_scf' }
    },
    {
      code: 'EN',
      name: 'İngiltere',
      leagueId: 'en',
      leagueShort: 'Premier Lig',
      tier2DefaultStock: 'en2_lee',
      starterClubs: { mid: 'en_bha', giant: 'en_manc', showcase: 'en_whu', foreignBuyer: 'es_rso' }
    },
    {
      code: 'ES',
      name: 'İspanya',
      leagueId: 'es',
      leagueShort: 'La Liga',
      tier2DefaultStock: 'es2_alm',
      starterClubs: { mid: 'es_gir', giant: 'es_rmd', showcase: 'es_bet', foreignBuyer: 'it_bol' }
    },
    {
      code: 'IT',
      name: 'İtalya',
      leagueId: 'it',
      leagueShort: 'Serie A',
      tier2DefaultStock: 'it2_sas',
      starterClubs: { mid: 'it_bol', giant: 'it_int', showcase: 'it_fio', foreignBuyer: 'de_vfb' }
    },
    {
      code: 'DE',
      name: 'Almanya',
      leagueId: 'de',
      leagueShort: 'Bundesliga',
      tier2DefaultStock: 'de2_hsv',
      starterClubs: { mid: 'de_scf', giant: 'de_bay', showcase: 'de_sge', foreignBuyer: 'en_bha' }
    },
    {
      code: 'FR',
      name: 'Fransa',
      leagueId: 'fr',
      leagueShort: 'Ligue 1',
      tier2DefaultStock: 'fr2_lor',
      starterClubs: { mid: 'fr_len', giant: 'fr_psg', showcase: 'fr_nic', foreignBuyer: 'es_vil' }
    }
  ];

  FA26.Data.COUNTRIES = {
    TR: { name: 'Türkiye', skinWeights: [0.35, 0.45, 0.18, 0.02, 0.0], hairDark: 0.82 },
    EN: { name: 'İngiltere', skinWeights: [0.55, 0.25, 0.08, 0.07, 0.05], hairDark: 0.45 },
    ES: { name: 'İspanya', skinWeights: [0.32, 0.48, 0.18, 0.02, 0.0], hairDark: 0.84 },
    IT: { name: 'İtalya', skinWeights: [0.34, 0.48, 0.16, 0.02, 0.0], hairDark: 0.82 },
    DE: { name: 'Almanya', skinWeights: [0.62, 0.26, 0.08, 0.03, 0.01], hairDark: 0.48 },
    FR: { name: 'Fransa', skinWeights: [0.40, 0.22, 0.14, 0.14, 0.10], hairDark: 0.72 },
    BR: { name: 'Brezilya', skinWeights: [0.18, 0.30, 0.28, 0.16, 0.08], hairDark: 0.88 },
    AR: { name: 'Arjantin', skinWeights: [0.36, 0.44, 0.18, 0.02, 0.0], hairDark: 0.82 },
    PT: { name: 'Portekiz', skinWeights: [0.30, 0.46, 0.18, 0.04, 0.02], hairDark: 0.85 },
    NL: { name: 'Hollanda', skinWeights: [0.56, 0.22, 0.10, 0.08, 0.04], hairDark: 0.45 },
    BE: { name: 'Belçika', skinWeights: [0.52, 0.24, 0.10, 0.09, 0.05], hairDark: 0.56 },
    HR: { name: 'Hırvatistan', skinWeights: [0.55, 0.38, 0.07, 0.0, 0.0], hairDark: 0.65 },
    RS: { name: 'Sırbistan', skinWeights: [0.50, 0.42, 0.08, 0.0, 0.0], hairDark: 0.72 },
    NO: { name: 'Norveç', skinWeights: [0.76, 0.20, 0.03, 0.01, 0.0], hairDark: 0.28 },
    NG: { name: 'Nijerya', skinWeights: [0.0, 0.0, 0.06, 0.38, 0.56], hairDark: 0.98 },
    SN: { name: 'Senegal', skinWeights: [0.0, 0.0, 0.05, 0.35, 0.60], hairDark: 0.98 },
    MA: { name: 'Fas', skinWeights: [0.12, 0.38, 0.38, 0.10, 0.02], hairDark: 0.94 },
    UY: { name: 'Uruguay', skinWeights: [0.34, 0.45, 0.18, 0.03, 0.0], hairDark: 0.84 },
    CO: { name: 'Kolombiya', skinWeights: [0.16, 0.34, 0.32, 0.12, 0.06], hairDark: 0.92 },
    JP: { name: 'Japonya', skinWeights: [0.36, 0.52, 0.12, 0.0, 0.0], hairDark: 0.97 },
    KR: { name: 'Güney Kore', skinWeights: [0.40, 0.50, 0.10, 0.0, 0.0], hairDark: 0.97 },
    US: { name: 'ABD', skinWeights: [0.46, 0.24, 0.14, 0.10, 0.06], hairDark: 0.62 }
  };

  FA26.Data.POSITIONS = {
    GK:  { code: 'KL',  label: 'Kaleci',            group: 'gk',  weights: { pac: 0.08, sho: 0.06, pas: 0.18, dri: 0.12, def: 0.36, phy: 0.20 } },
    CB:  { code: 'STP', label: 'Stoper',            group: 'def', weights: { pac: 0.14, sho: 0.04, pas: 0.14, dri: 0.08, def: 0.38, phy: 0.22 } },
    LB:  { code: 'SLB', label: 'Sol Bek',           group: 'def', weights: { pac: 0.22, sho: 0.06, pas: 0.18, dri: 0.16, def: 0.24, phy: 0.14 } },
    RB:  { code: 'SĞB', label: 'Sağ Bek',           group: 'def', weights: { pac: 0.22, sho: 0.06, pas: 0.18, dri: 0.16, def: 0.24, phy: 0.14 } },
    CDM: { code: 'ÖL',  label: 'Ön Libero',         group: 'mid', weights: { pac: 0.12, sho: 0.08, pas: 0.24, dri: 0.14, def: 0.24, phy: 0.18 } },
    CM:  { code: 'MO',  label: 'Merkez Orta Saha',  group: 'mid', weights: { pac: 0.14, sho: 0.14, pas: 0.28, dri: 0.20, def: 0.12, phy: 0.12 } },
    CAM: { code: 'OOS', label: 'Ofansif Orta Saha', group: 'mid', weights: { pac: 0.16, sho: 0.22, pas: 0.28, dri: 0.24, def: 0.04, phy: 0.06 } },
    LW:  { code: 'SLK', label: 'Sol Kanat',         group: 'att', weights: { pac: 0.26, sho: 0.22, pas: 0.16, dri: 0.26, def: 0.03, phy: 0.07 } },
    RW:  { code: 'SĞK', label: 'Sağ Kanat',         group: 'att', weights: { pac: 0.26, sho: 0.22, pas: 0.16, dri: 0.26, def: 0.03, phy: 0.07 } },
    ST:  { code: 'SF',  label: 'Santrfor',          group: 'att', weights: { pac: 0.20, sho: 0.34, pas: 0.10, dri: 0.18, def: 0.03, phy: 0.15 } }
  };

  FA26.Data.POSITION_LIST = ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'];

  FA26.Data.TRAITS = {
    big_match: {
      id: 'big_match',
      name: 'Büyük Maç Oyuncusu',
      tone: 'gold',
      desc: 'Derbi ve üst sıra karşılaşmalarında soğukkanlı kalır, kritik anlarda ekstra performans verir.'
    },
    hardworking: {
      id: 'hardworking',
      name: 'Çalışkan',
      tone: 'emerald',
      desc: 'Düzenli oynadığında %28 daha hızlı gelişir, 30 yaş sonrası düşüşe direnir.'
    },
    injury_prone: {
      id: 'injury_prone',
      name: 'Sakatlığa Yatkın',
      tone: 'crimson',
      desc: 'Yoğun maç temposunda sakatlanma riski yüksektir; sağlık ekibi desteği önemlidir.'
    },
    loyal: {
      id: 'loyal',
      name: 'Sadık',
      tone: 'ice',
      desc: 'Kulübüne ve ajansına bağlıdır; sözleşme yenileme görüşmelerinde daha yapıcıdır.'
    },
    greedy: {
      id: 'greedy',
      name: 'Paragöz',
      tone: 'gold',
      desc: 'Yüksek maaş ve büyük sözleşme peşindedir; zengin kulüplere gitmeye çabuk ikna olur.'
    },
    media_fragile: {
      id: 'media_fragile',
      name: 'Medyaya Dayanıksız',
      tone: 'crimson',
      desc: 'Baskı altında ve formsuzlukta mutluluğu hızla düşer; Medya/PR departmanı etkisini azaltır.'
    }
  };

  FA26.Data.TACTICS = {
    '4-3-3': {
      name: '4-3-3 Hücum Baskısı',
      attMod: 1.06, midMod: 1.00, defMod: 0.95, tempo: 1.07,
      slots: ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CM', 'LW', 'ST', 'RW'],
      coords: [
        [0.06, 0.50], [0.22, 0.14], [0.20, 0.38], [0.20, 0.62], [0.22, 0.86],
        [0.40, 0.50], [0.52, 0.30], [0.52, 0.70], [0.76, 0.16], [0.82, 0.50], [0.76, 0.84]
      ]
    },
    '4-2-3-1': {
      name: '4-2-3-1 Dengeli Kontrol',
      attMod: 1.02, midMod: 1.04, defMod: 1.00, tempo: 1.00,
      slots: ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'LW', 'CAM', 'RW', 'ST'],
      coords: [
        [0.06, 0.50], [0.22, 0.14], [0.20, 0.38], [0.20, 0.62], [0.22, 0.86],
        [0.39, 0.38], [0.39, 0.62], [0.64, 0.16], [0.62, 0.50], [0.64, 0.84], [0.83, 0.50]
      ]
    },
    '4-4-2': {
      name: '4-4-2 Direkt Kontra',
      attMod: 1.04, midMod: 0.96, defMod: 1.02, tempo: 1.04,
      slots: ['GK', 'LB', 'CB', 'CB', 'RB', 'LW', 'CM', 'CM', 'RW', 'ST', 'ST'],
      coords: [
        [0.06, 0.50], [0.21, 0.14], [0.19, 0.38], [0.19, 0.62], [0.21, 0.86],
        [0.48, 0.14], [0.46, 0.39], [0.46, 0.61], [0.48, 0.86], [0.79, 0.38], [0.79, 0.62]
      ]
    },
    '3-5-2': {
      name: '3-5-2 Kanat Baskısı',
      attMod: 1.03, midMod: 1.06, defMod: 0.96, tempo: 1.03,
      slots: ['GK', 'CB', 'CB', 'CB', 'LB', 'CDM', 'CM', 'CAM', 'RB', 'ST', 'ST'],
      coords: [
        [0.06, 0.50], [0.20, 0.25], [0.18, 0.50], [0.20, 0.75],
        [0.48, 0.10], [0.40, 0.50], [0.54, 0.34], [0.60, 0.62], [0.48, 0.90], [0.80, 0.37], [0.80, 0.63]
      ]
    },
    '5-3-2': {
      name: '5-3-2 Katı Savunma',
      attMod: 0.93, midMod: 0.98, defMod: 1.10, tempo: 0.92,
      slots: ['GK', 'LB', 'CB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CM', 'ST', 'ST'],
      coords: [
        [0.06, 0.50], [0.24, 0.10], [0.19, 0.31], [0.17, 0.50], [0.19, 0.69], [0.24, 0.90],
        [0.42, 0.50], [0.50, 0.29], [0.50, 0.71], [0.78, 0.38], [0.78, 0.62]
      ]
    }
  };

  /* AJANS DEPARTMANLARI & UZMAN PERSONEL (Avukat + Finans Danışmanı dahil 6 departman) */
  FA26.Data.UPGRADES = {
    office: {
      id: 'office',
      name: 'Ajans Ofisi & İtibar Merkezi',
      icon: '🏛',
      desc: 'Temsil edebileceğin maksimum oyuncu kapasitesini artırır ve haftalık itibar kazandırır.',
      levels: [
        { level: 1, title: 'Butik Ofis',        cost: 0,       weeklyUpkeep: 3500,  maxClients: 6,  repBonus: 0 },
        { level: 2, title: 'Şehir Merkezi',     cost: 180000,  weeklyUpkeep: 8500,  maxClients: 9,  repBonus: 1 },
        { level: 3, title: 'Plaza Katı',        cost: 550000,  weeklyUpkeep: 18500, maxClients: 13, repBonus: 2 },
        { level: 4, title: 'Avrupa Genel Mrk.', cost: 1450000, weeklyUpkeep: 36000, maxClients: 18, repBonus: 3 },
        { level: 5, title: 'Küresel Dev Ajans', cost: 3500000, weeklyUpkeep: 68000, maxClients: 25, repBonus: 5 }
      ]
    },
    scouting: {
      id: 'scouting',
      name: 'Gözlemci Ağı & Veri Analitiği',
      icon: '◎',
      desc: 'Haftalık gözlemci puanını artırır, 90+ wonderkidleri erken tespit eder ve gizli özellikleri açar.',
      levels: [
        { level: 1, title: 'Yerel Gözlemci',    cost: 0,       weeklyUpkeep: 2500,  scoutPoints: 4,  autoReveal: 1 },
        { level: 2, title: 'Bölgesel Ekip',     cost: 140000,  weeklyUpkeep: 6500,  scoutPoints: 6,  autoReveal: 2 },
        { level: 3, title: 'Avrupa Ağı',        cost: 420000,  weeklyUpkeep: 14000, scoutPoints: 9,  autoReveal: 4 },
        { level: 4, title: 'Veri Laboratuvarı', cost: 1100000, weeklyUpkeep: 28000, scoutPoints: 13, autoReveal: 6 },
        { level: 5, title: 'Küresel Radar',     cost: 2600000, weeklyUpkeep: 52000, scoutPoints: 18, autoReveal: 10 }
      ]
    },
    legal: {
      id: 'legal',
      name: 'Avukat & Hukuk Departmanı',
      icon: '⚖',
      desc: 'Kriz kartlarında özel hukuki hamleleri açar, kriz hasarını %60\'a kadar düşürür ve pazarlık sabrını artırır.',
      levels: [
        { level: 1, title: 'Serbest Avukat',      cost: 0,       weeklyUpkeep: 1500,  patienceBonus: 0,  commBonus: 0, crisisShield: 0.00 },
        { level: 2, title: 'Kriz & Sözleşme Av.', cost: 150000,  weeklyUpkeep: 5000,  patienceBonus: 8,  commBonus: 1, crisisShield: 0.20 },
        { level: 3, title: 'Spor Hukuku Bürosu',  cost: 460000,  weeklyUpkeep: 12000, patienceBonus: 15, commBonus: 2, crisisShield: 0.35 },
        { level: 4, title: 'FIFA Akredite Hukuk', cost: 1200000, weeklyUpkeep: 24000, patienceBonus: 22, commBonus: 3, crisisShield: 0.48 },
        { level: 5, title: 'Elit Hukuk Konsors.', cost: 2800000, weeklyUpkeep: 46000, patienceBonus: 30, commBonus: 4, crisisShield: 0.60 }
      ]
    },
    finance: {
      id: 'finance',
      name: 'Finans Danışmanı & Portföy',
      icon: '₺',
      desc: 'Finansal yatırımların getirisini artırır, yüksek riskli fonlarda kayıp kalkanı ve anlık risk uyarısı sunar.',
      levels: [
        { level: 1, title: 'Serbest Muhasebeci',  cost: 0,       weeklyUpkeep: 1200,  returnBoost: 1.00, riskShield: 0.00, warningLevel: 0 },
        { level: 2, title: 'Yatırım Analisti',    cost: 160000,  weeklyUpkeep: 4800,  returnBoost: 1.12, riskShield: 0.18, warningLevel: 1 },
        { level: 3, title: 'Portföy Yöneticisi',  cost: 480000,  weeklyUpkeep: 11500, returnBoost: 1.24, riskShield: 0.34, warningLevel: 2 },
        { level: 4, title: 'Özel Bankacılık Ek.', cost: 1250000, weeklyUpkeep: 23500, returnBoost: 1.36, riskShield: 0.48, warningLevel: 3 },
        { level: 5, title: 'Küresel Fon Direkt.', cost: 2900000, weeklyUpkeep: 45000, returnBoost: 1.50, riskShield: 0.62, warningLevel: 4 }
      ]
    },
    media: {
      id: 'media',
      name: 'Medya & Marka Yönetimi',
      icon: '★',
      desc: 'Oyuncularının piyasa değerini destekler, mutluluğu yüksek tutar ve Medyaya Dayanıksız oyuncuları korur.',
      levels: [
        { level: 1, title: 'Sosyal Medya Desteği',cost: 0,       weeklyUpkeep: 1000,  valueMult: 1.00, moraleShield: 0.15 },
        { level: 2, title: 'Basın Danışmanı',     cost: 120000,  weeklyUpkeep: 4200,  valueMult: 1.04, moraleShield: 0.35 },
        { level: 3, title: 'PR & İmaj Ajansı',    cost: 380000,  weeklyUpkeep: 10500, valueMult: 1.08, moraleShield: 0.55 },
        { level: 4, title: 'Sponsorluk Masası',   cost: 980000,  weeklyUpkeep: 22000, valueMult: 1.12, moraleShield: 0.75 },
        { level: 5, title: 'Küresel Yıldız PR',   cost: 2400000, weeklyUpkeep: 42000, valueMult: 1.17, moraleShield: 0.92 }
      ]
    },
    medical: {
      id: 'medical',
      name: 'Performans & Sağlık Ekibi',
      icon: '✚',
      desc: 'Oyuncularının sakatlanma riskini azaltır, sakatlıktan dönüşü hızlandırır ve genç gelişimine destek olur.',
      levels: [
        { level: 1, title: 'Anlaşmalı Fizyo.',     cost: 0,       weeklyUpkeep: 1000,  injuryReduce: 0.00, devBoost: 1.00 },
        { level: 2, title: 'Bireysel Kondisyoner', cost: 130000,  weeklyUpkeep: 4500,  injuryReduce: 0.15, devBoost: 1.06 },
        { level: 3, title: 'Spor Kliniği Ort.',    cost: 410000,  weeklyUpkeep: 11000, injuryReduce: 0.30, devBoost: 1.12 },
        { level: 4, title: 'Biyomekanik Lab.',     cost: 1050000, weeklyUpkeep: 23000, injuryReduce: 0.45, devBoost: 1.18 },
        { level: 5, title: 'Elit Performans Ens.', cost: 2500000, weeklyUpkeep: 44000, injuryReduce: 0.60, devBoost: 1.25 }
      ]
    }
  };

  /* FİNANSAL YATIRIM ARAÇLARI (Transfer Komisyonu Dışında Gelir & Risk Yönetimi) */
  FA26.Data.INVESTMENTS = [
    {
      id: 'real_estate',
      name: 'Ticari Gayrimenkul Portföyü',
      risk: 'Düşük Risk',
      riskTone: 'emerald',
      minInvest: 100000,
      weeklyYieldMean: 0.0055,
      weeklyVol: 0.003,
      capitalDrift: 0.0018,
      desc: 'Stadyum çevresi ticari mülkler ve rezidanslar. Düzenli haftalık kira geliri ve düşük değer kaybı riski.'
    },
    {
      id: 'broadcast_rights',
      name: 'Yayın Hakları Ortaklığı',
      risk: 'Orta Risk',
      riskTone: 'ice',
      minInvest: 250000,
      weeklyYieldMean: 0.0085,
      weeklyVol: 0.014,
      capitalDrift: 0.0022,
      desc: 'Dijital maç yayın ve spor medyası fonu. Lig maç haftalarında yüksek temettü, sezon sonu prim getirisi.'
    },
    {
      id: 'academy_sponsor',
      name: 'Altyapı Akademisi Sponsorluğu',
      risk: 'Orta-Yüksek Risk',
      riskTone: 'gold',
      minInvest: 200000,
      weeklyYieldMean: 0.0065,
      weeklyVol: 0.016,
      capitalDrift: 0.0025,
      desc: 'Bağımsız futbol okullarına sermaye desteği. Gelirin yanında her sezon 2 ekstra gözlemlenmiş genç yetenek raporu açar.'
    },
    {
      id: 'sportstech_fund',
      name: 'Spor Teknolojisi Girişim Fonu',
      risk: 'Yüksek Risk',
      riskTone: 'crimson',
      minInvest: 150000,
      weeklyYieldMean: 0.0135,
      weeklyVol: 0.042,
      capitalDrift: 0.0045,
      desc: 'Yapay zeka veri analitiği ve giyilebilir teknoloji girişimleri. Sert dalgalanır; Finans Danışmanı ile dev getiri sağlar!'
    }
  ];

  /* KULÜP BAŞKANLIĞI TESİS YÜKSELTMELERİ (Satın Alınan Kulüplerde) */
  FA26.Data.CLUB_FACILITIES = {
    stadium: {
      id: 'stadium',
      name: 'Stadyum Kapasitesi & Tribün',
      icon: '🏟',
      desc: 'Stadyum kapasitesini, maç günü bilet gelirini ve iç saha atmosfer avantajını yükseltir.',
      levels: [
        { level: 1, title: 'Standart Stadyum',   cost: 0,       capAdd: 0,     weeklyRevenue: 35000,  homeBoost: 0.00 },
        { level: 2, title: 'VIP & Loca Yenileme',cost: 850000,  capAdd: 4500,  weeklyRevenue: 78000,  homeBoost: 0.015 },
        { level: 3, title: 'Modern Arena Geniş.',cost: 2200000, capAdd: 7500,  weeklyRevenue: 145000, homeBoost: 0.03 },
        { level: 4, title: 'Elit UEFA Stadyumu', cost: 4800000, capAdd: 10000, weeklyRevenue: 240000, homeBoost: 0.045 },
        { level: 5, title: 'Kıta Çapında Dev',   cost: 9500000, capAdd: 14000, weeklyRevenue: 390000, homeBoost: 0.06 }
      ]
    },
    training: {
      id: 'training',
      name: 'Antrenman Tesisleri',
      icon: '⚡',
      desc: 'Kulüpteki tüm futbolcuların haftalık gelişim hızını, formunu ve kondisyon toparlanmasını artırır.',
      levels: [
        { level: 1, title: 'Temel İdman Sahası', cost: 0,       devMult: 1.00, fitRecover: 0 },
        { level: 2, title: 'Modern Çim & Salon', cost: 650000,  devMult: 1.15, fitRecover: 2 },
        { level: 3, title: 'Performans Kampüsü', cost: 1700000, devMult: 1.30, fitRecover: 4 },
        { level: 4, title: 'Spor Bilimi Merkezi',cost: 3800000, devMult: 1.44, fitRecover: 6 },
        { level: 5, title: 'Dünya Standartı Üs', cost: 7500000, devMult: 1.60, fitRecover: 8 }
      ]
    },
    academy: {
      id: 'academy',
      name: 'Genç Yetenek (Scout) Akademisi',
      icon: '★',
      desc: 'Her sezon kulüp altyapısından çıkan regen oyuncuların potansiyel ortalamasını ve wonderkid şansını yükseltir; çıkan gençleri otomatik tam gözlemler.',
      levels: [
        { level: 1, title: 'Yerel Altyapı',      cost: 0,       potBonus: 0,  wkChance: 0.02 },
        { level: 2, title: 'Bölge Akademisi',    cost: 600000,  potBonus: 3,  wkChance: 0.06 },
        { level: 3, title: 'Ulusal Futbol Okulu',cost: 1600000, potBonus: 6,  wkChance: 0.12 },
        { level: 4, title: 'Avrupa Yetenek Üssü',cost: 3600000, potBonus: 9,  wkChance: 0.20 },
        { level: 5, title: 'Altın Jenerasyon',   cost: 7200000, potBonus: 12, wkChance: 0.32 }
      ]
    }
  };

  /* 6 ÜLKE × 2 KADEME = 12 LİG, 178 KULÜP */
  FA26.Data.LEAGUES = [
    /* ===================== 1. KADEME LİGLER (106 Kulüp) ===================== */
    {
      id: 'tr', tier: 1, pairLeagueId: 'tr2', relegateCount: 2, promoteCount: 0,
      name: 'Türkiye Süper Ligi', shortName: 'Süper Lig', country: 'TR',
      prestige: 77, accent: '#ef4444', foreignRatio: 0.46,
      clubs: [
        ['tr_aslan',  'Galata Aslanları SK',   'GAL', 84, 82, 52600, 'Boğaz Aslan Arena',       '4-2-3-1', ['#a90432', '#fdb912', '#ffffff']],
        ['tr_kanarya','Kadıköy Kanarya SK',    'KDK', 83, 81, 50500, 'Anadolu Feneri Stadı',    '4-3-3',   ['#0b2265', '#ffdd00', '#ffffff']],
        ['tr_kartal', 'Boğaziçi Kartalları',   'BGK', 80, 74, 42500, 'Dolmabahçe Park',         '4-2-3-1', ['#111827', '#f8fafc', '#dc2626']],
        ['tr_firtina','Karadeniz Fırtınası',   'KDF', 77, 68, 40800, 'Akyazı Rüzgar Stadı',     '4-3-3',   ['#7c1034', '#38bdf8', '#ffffff']],
        ['tr_basak',  'İstanbul Başak FK',     'İBF', 75, 67, 17300, 'Kuzey İstanbul Arena',    '4-2-3-1', ['#ea580c', '#1e3a8a', '#ffffff']],
        ['tr_goz',    'İzmir Körfez SK',       'İZK', 73, 60, 20000, 'Gürsel Körfez Park',      '3-5-2',   ['#d97706', '#b91c1c', '#fef08a']],
        ['tr_samsun', 'Samsun Kuzey FK',       'SMK', 72, 58, 33900, '19 Mayıs Liman Arena',    '4-2-3-1', ['#dc2626', '#f8fafc', '#111827']],
        ['tr_eyup',   'Haliç Altınboynuz FK',  'HLÇ', 72, 59, 15200, 'Haliç Kıyısı Stadı',      '4-3-3',   ['#6d28d9', '#f59e0b', '#ffffff']],
        ['tr_kasim',  'Kasımpaşa Tersane SK',  'KTS', 71, 56, 14200, 'Tersane Stadı',           '4-4-2',   ['#1d4ed8', '#f8fafc', '#93c5fd']],
        ['tr_antalya','Akdeniz Güneşi FK',     'AKG', 70, 54, 32500, 'Antalya Güneş Arena',     '4-2-3-1', ['#e11d48', '#ffffff', '#1e293b']],
        ['tr_konya',  'Anadolu Kartalı SK',    'ANK', 70, 55, 42000, 'Selçuklu Arena',          '4-4-2',   ['#15803d', '#ffffff', '#bbf7d0']],
        ['tr_alanya', 'Alanya Kalesi FK',      'ALK', 69, 51, 10800, 'Toros Kalesi Stadı',      '4-2-3-1', ['#f97316', '#16a34a', '#ffffff']],
        ['tr_rize',   'Çaykent Yeşilçay SK',   'ÇYK', 69, 53, 15300, 'Doğu Karadeniz Park',     '4-4-2',   ['#16a34a', '#2563eb', '#ffffff']],
        ['tr_gazi',   'Gazi Kale FK',          'GZK', 68, 50, 33500, 'Şahinbey Arena',          '5-3-2',   ['#991b1b', '#111827', '#f8fafc']],
        ['tr_kayseri','Erciyes Yıldızı SK',    'ERC', 68, 49, 32800, 'Erciyes Kış Arena',       '4-2-3-1', ['#dc2626', '#facc15', '#ffffff']],
        ['tr_sivas',  'Yiğidolar Sivas FK',    'YİĞ', 67, 48, 27500, '4 Eylül Yayla Stadı',     '5-3-2',   ['#dc2626', '#ffffff', '#64748b']],
        ['tr_adana',  'Çukurova Demir SK',     'ÇKD', 67, 46, 33000, 'Seyhan Güney Arena',      '4-3-3',   ['#1e3a8a', '#38bdf8', '#ffffff']],
        ['tr_bodrum', 'Ege Yarımada FK',       'EGY', 66, 47, 11400, 'Halikarnas Park',         '5-3-2',   ['#047857', '#f8fafc', '#fbbf24']]
      ]
    },
    {
      id: 'en', tier: 1, pairLeagueId: 'en2', relegateCount: 2, promoteCount: 0,
      name: 'İngiltere Premier Ligi', shortName: 'Premier Lig', country: 'EN',
      prestige: 96, accent: '#38bdf8', foreignRatio: 0.64,
      clubs: [
        ['en_manc',   'Manchester Skyblues',   'MNS', 95, 98, 53400, 'Eastlands Arena',         '4-3-3',   ['#38bdf8', '#0c4a6e', '#ffffff']],
        ['en_ars',    'North London Gunners',  'NLG', 92, 92, 60700, 'Highbury New Park',       '4-3-3',   ['#dc2626', '#ffffff', '#facc15']],
        ['en_liv',    'Mersey Reds FC',        'MRS', 93, 91, 61200, 'Mersey Kop Stadium',      '4-3-3',   ['#b91c1c', '#fef2f2', '#f59e0b']],
        ['en_che',    'West London Blues',     'WLB', 88, 94, 40300, 'Fulham Bridge',           '4-2-3-1', ['#1d4ed8', '#ffffff', '#fbbf24']],
        ['en_manu',   'Red Devils Manchester', 'RDM', 89, 93, 74300, 'Trafford Theatre',        '4-2-3-1', ['#dc2626', '#111827', '#facc15']],
        ['en_tot',    'Tottenham Lilywhites',  'TTL', 86, 87, 62800, 'White Lane Arena',        '4-3-3',   ['#f8fafc', '#1e293b', '#38bdf8']],
        ['en_new',    'Tyne Magpies United',   'TMU', 85, 91, 52300, 'St. Tyne Park',           '4-3-3',   ['#0f172a', '#f8fafc', '#14b8a6']],
        ['en_avl',    'Birmingham Lions FC',   'BML', 84, 83, 42700, 'Midlands Villa Ground',   '4-4-2',   ['#7f1d1d', '#38bdf8', '#fbbf24']],
        ['en_bha',    'South Coast Seagulls',  'SCS', 80, 77, 31800, 'Sussex Coast Arena',      '4-2-3-1', ['#2563eb', '#ffffff', '#facc15']],
        ['en_whu',    'East London Hammers',   'ELH', 79, 78, 62500, 'Stratford Bowl',          '4-2-3-1', ['#7c2d12', '#38bdf8', '#ffffff']],
        ['en_nfo',    'Sherwood Forest FC',    'SHF', 78, 74, 30400, 'Trent City Ground',       '4-2-3-1', ['#dc2626', '#ffffff', '#991b1b']],
        ['en_ful',    'Thames Cottagers FC',   'THC', 77, 72, 25700, 'Riverside Cottage',       '4-2-3-1', ['#f8fafc', '#111827', '#dc2626']],
        ['en_bre',    'West Bees Athletic',    'WBA', 77, 71, 17250, 'Hounslow Community',      '3-5-2',   ['#dc2626', '#ffffff', '#0f172a']],
        ['en_cry',    'South London Eagles',   'SLE', 76, 70, 25400, 'Croydon Park',            '3-5-2',   ['#1d4ed8', '#dc2626', '#facc15']],
        ['en_bou',    'Dorset Cherries AFC',   'DCA', 76, 69, 11300, 'Dean Coast Park',         '4-2-3-1', ['#b91c1c', '#111827', '#fbbf24']],
        ['en_eve',    'Mersey Toffees FC',     'MTF', 76, 71, 52800, 'Bramley Dock Arena',      '4-4-2',   ['#1e40af', '#ffffff', '#93c5fd']],
        ['en_wol',    'Black Country Wolves',  'BCW', 75, 68, 31750, 'Molineux West',           '5-3-2',   ['#f59e0b', '#111827', '#ffffff']],
        ['en_lei',    'East Midlands Foxes',   'EMF', 74, 67, 32260, 'King Crown Stadium',      '4-2-3-1', ['#1d4ed8', '#fbbf24', '#ffffff']]
      ]
    },
    {
      id: 'es', tier: 1, pairLeagueId: 'es2', relegateCount: 2, promoteCount: 0,
      name: 'İspanya La Liga', shortName: 'La Liga', country: 'ES',
      prestige: 92, accent: '#f59e0b', foreignRatio: 0.44,
      clubs: [
        ['es_rmd',    'Real Castilia CF',      'RCS', 96, 97, 81000, 'Estadio Chamartín',       '4-3-3',   ['#f8fafc', '#eab308', '#1e3a8a']],
        ['es_bar',    'FC Katalonya',          'KAT', 94, 89, 99300, 'Nou Estadi Blaugrana',    '4-3-3',   ['#1d4ed8', '#b91c1c', '#facc15']],
        ['es_atm',    'Atlético Metropolitano','ATM', 89, 86, 70400, 'Estadio Metropolitano',   '5-3-2',   ['#dc2626', '#ffffff', '#1e3a8a']],
        ['es_ath',    'Bilbao Leones AC',      'BLA', 84, 78, 53300, 'San Mamés Norte',         '4-2-3-1', ['#dc2626', '#ffffff', '#111827']],
        ['es_rso',    'Donostia Real SD',      'DRD', 82, 76, 39300, 'Anoeta Arena',            '4-3-3',   ['#2563eb', '#ffffff', '#38bdf8']],
        ['es_vil',    'Vila Amarilla CF',      'VAM', 82, 77, 23500, 'Estadio Cerámica',        '4-4-2',   ['#facc15', '#1e3a8a', '#ffffff']],
        ['es_bet',    'Sevilla Verdiblancos',  'SVB', 80, 74, 60700, 'Heliópolis Arena',        '4-2-3-1', ['#16a34a', '#ffffff', '#fbbf24']],
        ['es_gir',    'Girona Katalan FC',     'GIR', 79, 73, 14600, 'Montilivi Park',          '4-3-3',   ['#e11d48', '#ffffff', '#1e293b']],
        ['es_sev',    'Nervión Sevilla FC',    'NSV', 79, 73, 43800, 'Estadio Nervión',         '4-2-3-1', ['#f8fafc', '#dc2626', '#f59e0b']],
        ['es_val',    'Turia Murciélagos CF',  'TMC', 78, 70, 49400, 'Mestalla Sol',            '4-4-2',   ['#f8fafc', '#f97316', '#111827']],
        ['es_cel',    'Vigo Atlántico RC',     'VAT', 76, 65, 24800, 'Balaídos Costa',          '3-5-2',   ['#38bdf8', '#ffffff', '#dc2626']],
        ['es_osa',    'Pamplona Rojillos CA',  'PMR', 75, 64, 23500, 'El Sadar Arena',          '4-2-3-1', ['#b91c1c', '#1e3a8a', '#ffffff']],
        ['es_mal',    'Palma Balear RCD',      'PBL', 75, 64, 26000, 'Son Moix Palma',          '5-3-2',   ['#dc2626', '#111827', '#facc15']],
        ['es_ray',    'Vallecas Rayo CF',      'VRC', 74, 61, 14700, 'Estadio Vallecas',        '4-2-3-1', ['#ffffff', '#dc2626', '#111827']],
        ['es_get',    'Madrid Sur Azulones',   'MSA', 74, 62, 16500, 'Coliseum Sur',            '5-3-2',   ['#1d4ed8', '#f8fafc', '#dc2626']],
        ['es_ala',    'Vitoria Alava CD',      'VAL', 72, 59, 19800, 'Mendizorrotza Park',      '4-4-2',   ['#2563eb', '#ffffff', '#0f172a']],
        ['es_lpa',    'Canarias Amarillas UD', 'CAM', 72, 59, 32400, 'Gran Canaria Arena',      '4-3-3',   ['#facc15', '#2563eb', '#ffffff']],
        ['es_esp',    'Barcelona Pericos RC',  'BPR', 73, 62, 40000, 'Cornellà Prat',           '4-4-2',   ['#2563eb', '#ffffff', '#60a5fa']]
      ]
    },
    {
      id: 'it', tier: 1, pairLeagueId: 'it2', relegateCount: 2, promoteCount: 0,
      name: 'İtalya Serie A', shortName: 'Serie A', country: 'IT',
      prestige: 88, accent: '#10b981', foreignRatio: 0.54,
      clubs: [
        ['it_int',    'Milano Nerazzurri FC',  'MNZ', 92, 87, 75800, 'Meazza Nord Arena',       '3-5-2',   ['#1d4ed8', '#0f172a', '#fbbf24']],
        ['it_mil',    'Milano Rossoneri AC',   'MRS', 89, 85, 75800, 'San Siro Sud',            '4-2-3-1', ['#dc2626', '#111827', '#f8fafc']],
        ['it_juv',    'Torino Bianconeri FC',  'TBN', 90, 88, 41500, 'Piemonte Stadium',        '4-2-3-1', ['#f8fafc', '#111827', '#f59e0b']],
        ['it_nap',    'Napoli Azzurri SSC',    'NAZ', 87, 83, 54700, 'Stadio Vesuvio',          '4-3-3',   ['#0ea5e9', '#ffffff', '#0369a1']],
        ['it_ata',    'Bergamo Dea Calcio',    'BDC', 86, 80, 24950, 'Lombardia Arena',         '3-5-2',   ['#1e3a8a', '#111827', '#38bdf8']],
        ['it_rom',    'Roma Giallorossi AS',   'RGR', 84, 79, 70600, 'Olimpico Tevere',         '3-5-2',   ['#991b1b', '#f59e0b', '#ffffff']],
        ['it_laz',    'Roma Biancocelesti',    'RBC', 83, 76, 70600, 'Olimpico Aquila',         '4-2-3-1', ['#7dd3fc', '#ffffff', '#1e3a8a']],
        ['it_fio',    'Firenze Viola ACF',     'FVL', 81, 75, 43100, 'Stadio Toscana',          '4-2-3-1', ['#7e22ce', '#ffffff', '#c084fc']],
        ['it_bol',    'Bologna Rossoblù FC',   'BRB', 80, 72, 36400, 'Dall\'Ara Emilia',        '4-2-3-1', ['#b91c1c', '#1e3a8a', '#ffffff']],
        ['it_tor',    'Torino Granata FC',     'TGR', 77, 68, 28100, 'Stadio Grande Torino',    '3-5-2',   ['#881337', '#ffffff', '#fda4af']],
        ['it_udi',    'Friuli Bianconeri',     'FBN', 75, 64, 25100, 'Stadio Friuli',           '3-5-2',   ['#111827', '#ffffff', '#fbbf24']],
        ['it_gen',    'Genova Grifone CFC',    'GGF', 75, 65, 33200, 'Luigi Marassi',           '5-3-2',   ['#b91c1c', '#1e3a8a', '#fbbf24']],
        ['it_com',    'Lago Como 1907',        'LCM', 74, 72, 13600, 'Sinigaglia Lake',         '4-2-3-1', ['#2563eb', '#ffffff', '#38bdf8']],
        ['it_par',    'Parma Crociati 1913',   'PRC', 74, 65, 22350, 'Ennio Tardini Park',      '4-2-3-1', ['#f8fafc', '#facc15', '#1e3a8a']],
        ['it_cag',    'Sardegna Cagliari',     'SCG', 73, 61, 16400, 'Isola Unipol Arena',      '4-4-2',   ['#b91c1c', '#1e3a8a', '#ffffff']],
        ['it_ver',    'Verona Scaligeri HC',   'VSC', 72, 60, 31000, 'Bentegodi Arena',         '4-2-3-1', ['#1d4ed8', '#facc15', '#ffffff']],
        ['it_emp',    'Empoli Azzurri FC',     'EMP', 72, 59, 16280, 'Castellani Park',         '3-5-2',   ['#2563eb', '#ffffff', '#93c5fd']],
        ['it_lec',    'Salento Giallorossi',   'SGR', 71, 58, 31500, 'Via del Mare Arena',      '4-3-3',   ['#facc15', '#dc2626', '#1e3a8a']]
      ]
    },
    {
      id: 'de', tier: 1, pairLeagueId: 'de2', relegateCount: 2, promoteCount: 0,
      name: 'Almanya Bundesliga', shortName: 'Bundesliga', country: 'DE',
      prestige: 87, accent: '#e11d48', foreignRatio: 0.50,
      clubs: [
        ['de_bay',    'FC Bavyera Münih',      'BVM', 94, 94, 75000, 'Isar Arena',              '4-2-3-1', ['#dc2626', '#ffffff', '#1d4ed8']],
        ['de_lev',    'Rheinland 04 Werkself', 'RHW', 89, 85, 30200, 'Rhein Arena',             '3-5-2',   ['#dc2626', '#111827', '#facc15']],
        ['de_bvb',    'Ruhr Schwarzgelb BV',   'RSG', 88, 86, 81365, 'Westfalen Gelbe Wand',    '4-2-3-1', ['#facc15', '#111827', '#ffffff']],
        ['de_rbl',    'Saksonya Boğaları RB',  'SKB', 86, 86, 47000, 'Leipzig Zentral Arena',   '4-4-2',   ['#f8fafc', '#e11d48', '#1e3a8a']],
        ['de_sge',    'Main Adler Frankfurt',  'MAF', 83, 79, 58000, 'Waldstadion Main',        '3-5-2',   ['#111827', '#dc2626', '#ffffff']],
        ['de_vfb',    'Schwaben Stuttgart VfB','SWB', 82, 77, 60000, 'Neckar Arena',            '4-4-2',   ['#f8fafc', '#dc2626', '#facc15']],
        ['de_scf',    'Karaorman Freiburg SC', 'KRF', 79, 71, 34700, 'Schwarzwald Park',        '4-2-3-1', ['#dc2626', '#111827', '#ffffff']],
        ['de_wol',    'Niedersachsen Wölfe',   'NSW', 78, 76, 30000, 'Allerwerk Arena',         '4-2-3-1', ['#22c55e', '#ffffff', '#14532d']],
        ['de_bmg',    'Niederrhein Fohlen',    'NRF', 78, 72, 54000, 'Borussia Nordpark',       '4-2-3-1', ['#f8fafc', '#111827', '#16a34a']],
        ['de_wer',    'Weser Bremen SV',       'WBR', 77, 69, 42100, 'Weser Stadion',           '3-5-2',   ['#15803d', '#ffffff', '#fbbf24']],
        ['de_mai',    'Rheinhessen 05 Mainz',  'RHM', 76, 67, 33300, 'Mewa Rhein Arena',        '3-5-2',   ['#dc2626', '#ffffff', '#f59e0b']],
        ['de_uni',    'Doğu Berlin Union FC',  'DBU', 76, 68, 22012, 'Alte Försterei Nord',     '5-3-2',   ['#dc2626', '#facc15', '#ffffff']],
        ['de_hof',    'Kraichgau 1899 TSG',    'KRG', 76, 70, 30150, 'Sinsheim Arena',          '3-5-2',   ['#2563eb', '#ffffff', '#38bdf8']],
        ['de_aug',    'Fuggerstadt Augsburg',  'FGA', 74, 64, 30660, 'Lechfeld Arena',          '5-3-2',   ['#f8fafc', '#16a34a', '#dc2626']],
        ['de_hei',    'Ostalb 1846 FCH',       'OAB', 73, 61, 15000, 'Brenztal Park',           '4-2-3-1', ['#dc2626', '#1e3a8a', '#ffffff']],
        ['de_stp',    'Hamburg Kiez FC',       'HKZ', 73, 63, 29546, 'Millerntor Hafen',        '5-3-2',   ['#78350f', '#f8fafc', '#dc2626']],
        ['de_boc',    'Revier Blau-Weiß VfL',  'RBW', 71, 59, 26000, 'Ruhrstadion Ost',         '4-4-2',   ['#1d4ed8', '#ffffff', '#60a5fa']],
        ['de_kie',    'Ostsee Störche KSV',    'OSS', 70, 58, 15034, 'Kieler Förde Arena',      '5-3-2',   ['#2563eb', '#dc2626', '#ffffff']]
      ]
    },
    {
      id: 'fr', tier: 1, pairLeagueId: 'fr2', relegateCount: 2, promoteCount: 0,
      name: 'Fransa Ligue 1', shortName: 'Ligue 1', country: 'FR',
      prestige: 83, accent: '#a855f7', foreignRatio: 0.52,
      clubs: [
        ['fr_psg',    'Paris Saint-Lumière',   'PSL', 93, 98, 48500, 'Parc de la Seine',        '4-3-3',   ['#1e3a8a', '#dc2626', '#ffffff']],
        ['fr_mon',    'AS Principauté Monaco', 'APM', 84, 82, 18500, 'Stade Riviera',           '4-2-3-1', ['#dc2626', '#ffffff', '#f59e0b']],
        ['fr_om',     'Olympique Phocéen',     'OPH', 84, 81, 67394, 'Stade Vélodrome Sud',     '4-2-3-1', ['#f8fafc', '#38bdf8', '#1e3a8a']],
        ['fr_lil',    'Nord Dogues LOSC',      'NDL', 82, 76, 50186, 'Stade Flandre',           '4-2-3-1', ['#dc2626', '#1e3a8a', '#ffffff']],
        ['fr_ol',     'Olympique Rhône',       'ORH', 81, 77, 59186, 'Parc des Lumières',       '4-3-3',   ['#f8fafc', '#1d4ed8', '#dc2626']],
        ['fr_nic',    'Côte d\'Azur Aiglons',  'CAA', 80, 75, 36178, 'Riviera Allianz Park',    '3-5-2',   ['#dc2626', '#111827', '#ffffff']],
        ['fr_len',    'Artois Sang et Or RC',  'ASO', 79, 72, 38223, 'Stade Bollaert Nord',     '3-5-2',   ['#facc15', '#dc2626', '#111827']],
        ['fr_ren',    'Bretagne Rouge SRFC',   'BTR', 78, 73, 29778, 'Roazhon Parc',            '4-3-3',   ['#b91c1c', '#111827', '#ffffff']],
        ['fr_bre',    'Finistère Pirates SB',  'FPS', 77, 65, 15220, 'Stade Atlantique',        '4-3-3',   ['#dc2626', '#ffffff', '#1e293b']],
        ['fr_str',    'Alsace Bleu Racing',    'ABR', 76, 70, 26109, 'Meinau Rhin',             '4-2-3-1', ['#2563eb', '#ffffff', '#60a5fa']],
        ['fr_tou',    'Occitanie Violet TFC',  'OVT', 75, 65, 33150, 'Stadium Garonne',         '3-5-2',   ['#7e22ce', '#ffffff', '#c084fc']],
        ['fr_rei',    'Champagne Stade RC',    'CSR', 75, 64, 21029, 'Auguste Delaune',         '4-3-3',   ['#dc2626', '#ffffff', '#fbbf24']],
        ['fr_nan',    'Loire Canaris FC',      'LCN', 74, 62, 35322, 'Stade Beaujoire',         '4-4-2',   ['#facc15', '#16a34a', '#ffffff']],
        ['fr_aux',    'Bourgogne AJ Auxerre',  'BGA', 72, 59, 18541, 'Abbé-Deschamps',          '5-3-2',   ['#f8fafc', '#2563eb', '#93c5fd']],
        ['fr_monp',   'Languedoc Hérault SC',  'LHS', 72, 60, 22000, 'Stade Mosson',            '4-2-3-1', ['#1e3a8a', '#f97316', '#ffffff']],
        ['fr_ste',    'Forez Verts ASSE',      'FVS', 73, 62, 41965, 'Chaudron Vert',           '4-3-3',   ['#15803d', '#ffffff', '#86efac']]
      ]
    },

    /* ===================== 2. KADEME LİGLER (72 Kulüp — Küme Düşme / Yükselme) ===================== */
    {
      id: 'tr2', tier: 2, pairLeagueId: 'tr', relegateCount: 0, promoteCount: 2,
      name: 'Türkiye 1. Lig (2. Kademe)', shortName: 'TR 1. Lig', country: 'TR',
      prestige: 62, accent: '#f97316', foreignRatio: 0.28,
      clubs: [
        ['tr2_bursa', 'Bursa Yeşil Timsah',   'BYT', 66, 48, 43300, 'Timsah Park Arena',      '4-2-3-1', ['#16a34a', '#ffffff', '#22c55e']],
        ['tr2_koc',   'Kocaeli Körfez SK',    'KKF', 66, 49, 34800, 'İzmit Körfez Stadı',     '4-3-3',   ['#15803d', '#111827', '#f8fafc']],
        ['tr2_sak',   'Sakarya Yeşil-Siyah',  'SYS', 65, 46, 28100, 'Adapazarı Park',         '4-4-2',   ['#16a34a', '#111827', '#bbf7d0']],
        ['tr2_esk',   'Eskişehir Şimşek FK',  'EŞK', 64, 44, 32500, 'Porsuk Yeni Arena',      '4-2-3-1', ['#dc2626', '#111827', '#f8fafc']],
        ['tr2_ank',   'Ankara Başkent SK',    'ABK', 65, 45, 20500, 'Eryaman Başkent Stadı',  '4-4-2',   ['#dc2626', '#111827', '#facc15']],
        ['tr2_erz',   'Palandöken Mavi FK',   'PMV', 64, 42, 21900, 'Kazım Karabekir Park',   '5-3-2',   ['#2563eb', '#ffffff', '#38bdf8']],
        ['tr2_cor',   'Çorum Anadolu FK',     'ÇAF', 64, 43, 15000, 'Hitit Şehir Stadı',      '4-2-3-1', ['#dc2626', '#111827', '#ffffff']],
        ['tr2_bolu',  'Bolu Abant SK',        'BAB', 63, 40, 11000, 'Köroğlu Arena',          '4-4-2',   ['#dc2626', '#ffffff', '#94a3b8']],
        ['tr2_band',  'Bandırma Liman FK',    'BLF', 63, 41, 12700, 'Marmara Liman Park',     '4-3-3',   ['#991b1b', '#ffffff', '#facc15']],
        ['tr2_man',   'Manisa Spil FK',       'MSP', 62, 40, 16500, 'Spil Dağı Stadı',        '4-2-3-1', ['#111827', '#ffffff', '#10b981']],
        ['tr2_urfa',  'Şanlıurfa Göbeklitepe','ŞGT', 62, 39, 28900, '11 Nisan Güney Arena',   '5-3-2',   ['#15803d', '#facc15', '#ffffff']],
        ['tr2_pend',  'Pendik Sahil SK',      'PSK', 63, 42, 9500,  'Doğu Sahil Stadı',       '4-2-3-1', ['#dc2626', '#ffffff', '#1e3a8a']]
      ]
    },
    {
      id: 'en2', tier: 2, pairLeagueId: 'en', relegateCount: 0, promoteCount: 2,
      name: 'İngiltere Championship', shortName: 'Championship', country: 'EN',
      prestige: 79, accent: '#0284c7', foreignRatio: 0.45,
      clubs: [
        ['en2_lee',   'Yorkshire Whites FC',  'YKW', 75, 66, 37600, 'Elland North Ground',    '4-2-3-1', ['#f8fafc', '#facc15', '#1d4ed8']],
        ['en2_bur',   'Lancashire Clarets',   'LCL', 74, 65, 21900, 'Turf Moor North',        '4-4-2',   ['#7f1d1d', '#38bdf8', '#ffffff']],
        ['en2_shu',   'Steel City Blades',    'SCB', 74, 63, 32050, 'Bramall Steel Park',     '3-5-2',   ['#dc2626', '#ffffff', '#111827']],
        ['en2_sun',   'Wearside Black Cats',  'WBC', 73, 62, 48700, 'Stadium of Wear',        '4-3-3',   ['#dc2626', '#ffffff', '#111827']],
        ['en2_nor',   'Norfolk Canaries FC',  'NFC', 72, 60, 27300, 'Carrow Yellow Ground',   '4-2-3-1', ['#facc15', '#16a34a', '#ffffff']],
        ['en2_wba',   'Midlands Baggies FC',  'MBG', 72, 60, 26850, 'Hawthorns West',         '4-4-2',   ['#1e3a8a', '#ffffff', '#93c5fd']],
        ['en2_mid',   'Teesside Boro FC',     'TSB', 71, 58, 34700, 'Riverside Tees Arena',   '4-2-3-1', ['#dc2626', '#ffffff', '#1e293b']],
        ['en2_cov',   'West Midlands Sky',    'WMS', 71, 57, 32600, 'Coventry Sky Arena',     '3-5-2',   ['#38bdf8', '#ffffff', '#0c4a6e']],
        ['en2_wat',   'Hertford Hornets FC',  'HHT', 71, 58, 22200, 'Vicarage Park',          '4-3-3',   ['#facc15', '#111827', '#dc2626']],
        ['en2_bri',   'Bristol Robins City',  'BRC', 70, 55, 27000, 'Ashton Gate South',      '4-2-3-1', ['#dc2626', '#ffffff', '#f59e0b']],
        ['en2_mil',   'Thames Dock Lions',    'TDL', 69, 54, 20100, 'South Bermondsey Den',   '5-3-2',   ['#1e3a8a', '#f8fafc', '#94a3b8']],
        ['en2_swa',   'South Wales Swans',    'SWS', 69, 54, 21088, 'Swansea Bay Arena',      '4-3-3',   ['#f8fafc', '#111827', '#14b8a6']]
      ]
    },
    {
      id: 'es2', tier: 2, pairLeagueId: 'es', relegateCount: 0, promoteCount: 2,
      name: 'İspanya Segunda División', shortName: 'La Liga 2', country: 'ES',
      prestige: 75, accent: '#d97706', foreignRatio: 0.30,
      clubs: [
        ['es2_alm',   'Almería Rojiblancos',  'ALR', 73, 62, 18300, 'Estadio Mediterráneo',   '4-2-3-1', ['#dc2626', '#ffffff', '#1e3a8a']],
        ['es2_gra',   'Granada Nazaríes CF',  'GNZ', 72, 60, 19300, 'Los Cármenes Sur',       '4-3-3',   ['#dc2626', '#ffffff', '#facc15']],
        ['es2_cad',   'Cádiz Submarino CF',   'CSB', 72, 58, 20700, 'Mirandilla Costa',       '4-4-2',   ['#facc15', '#1d4ed8', '#ffffff']],
        ['es2_lev',   'Levante Granotas UD',  'LGR', 72, 58, 26350, 'Ciutat de València',     '4-2-3-1', ['#1e3a8a', '#b91c1c', '#facc15']],
        ['es2_elc',   'Elche Franjiverdes',   'EFV', 71, 56, 31388, 'Martínez Valero Arena',  '4-3-3',   ['#f8fafc', '#16a34a', '#111827']],
        ['es2_san',   'Santander Racing CF',  'SRC', 71, 55, 22222, 'El Sardinero Norte',     '4-2-3-1', ['#16a34a', '#ffffff', '#111827']],
        ['es2_ovi',   'Asturias Oviedo Real', 'AOR', 70, 55, 30500, 'Carlos Tartiere Park',   '4-4-2',   ['#1d4ed8', '#ffffff', '#facc15']],
        ['es2_zar',   'Zaragoza Maños Real',  'ZMR', 70, 56, 33600, 'La Romareda Nueva',      '4-2-3-1', ['#f8fafc', '#2563eb', '#facc15']],
        ['es2_gij',   'Gijón Sporting Costa', 'GSC', 70, 54, 29371, 'El Molinón Norte',       '4-3-3',   ['#dc2626', '#ffffff', '#1e3a8a']],
        ['es2_eib',   'Eibar Armeros SD',     'EAS', 69, 53, 8164,  'Ipurua Estadio',         '4-4-2',   ['#1e3a8a', '#b91c1c', '#ffffff']],
        ['es2_mal',   'Málaga Boquerones CF', 'MBQ', 69, 54, 30044, 'La Rosaleda Sol',        '4-2-3-1', ['#38bdf8', '#ffffff', '#1d4ed8']],
        ['es2_ten',   'Tenerife Isla CD',     'TIC', 68, 52, 22824, 'Heliodoro Canarias',     '5-3-2',   ['#f8fafc', '#1d4ed8', '#38bdf8']]
      ]
    },
    {
      id: 'it2', tier: 2, pairLeagueId: 'it', relegateCount: 0, promoteCount: 2,
      name: 'İtalya Serie B', shortName: 'Serie B', country: 'IT',
      prestige: 73, accent: '#059669', foreignRatio: 0.34,
      clubs: [
        ['it2_sas',   'Emilia Neroverdi US',  'ENV', 73, 63, 21584, 'Mapei Emilia Arena',     '4-3-3',   ['#16a34a', '#111827', '#ffffff']],
        ['it2_pal',   'Sicilia Rosanero FC',  'SRN', 72, 62, 36365, 'Renzo Barbera Park',     '4-2-3-1', ['#ec4899', '#111827', '#f8fafc']],
        ['it2_sam',   'Liguria Blucerchiati', 'LBC', 72, 60, 33200, 'Marassi Blu Arena',      '3-5-2',   ['#1d4ed8', '#ffffff', '#dc2626']],
        ['it2_cre',   'Lombardia Grigiorossi','LGR', 71, 58, 15191, 'Giovanni Zini Park',     '3-5-2',   ['#94a3b8', '#dc2626', '#111827']],
        ['it2_pis',   'Toscana Nerazzurri',   'TNZ', 71, 57, 14000, 'Arena Garibaldi',        '4-2-3-1', ['#1d4ed8', '#111827', '#ffffff']],
        ['it2_spe',   'Liguria Aquilotti',    'LAQ', 70, 56, 11968, 'Alberto Picco Park',     '3-5-2',   ['#f8fafc', '#111827', '#f59e0b']],
        ['it2_sal',   'Campania Granata US',  'CGR', 70, 56, 29739, 'Stadio Arechi Sud',      '4-4-2',   ['#881337', '#ffffff', '#fbbf24']],
        ['it2_bar',   'Puglia Galletti SSC',  'PGL', 70, 55, 58270, 'San Nicola Arena',       '4-2-3-1', ['#f8fafc', '#dc2626', '#111827']],
        ['it2_bre',   'Brescia Rondinelle',   'BRR', 69, 53, 19550, 'Mario Rigamonti',        '4-3-3',   ['#2563eb', '#ffffff', '#93c5fd']],
        ['it2_cat',   'Calabria Giallorossi', 'CGL', 69, 52, 14650, 'Nicola Ceravolo',        '4-4-2',   ['#facc15', '#dc2626', '#ffffff']],
        ['it2_ces',   'Romagna Cavallucci',   'RCV', 68, 52, 20194, 'Dino Manuzzi Park',      '3-5-2',   ['#f8fafc', '#111827', '#38bdf8']],
        ['it2_mod',   'Modena Canarini FC',   'MDC', 68, 51, 21151, 'Alberto Braglia',        '5-3-2',   ['#facc15', '#1d4ed8', '#ffffff']]
      ]
    },
    {
      id: 'de2', tier: 2, pairLeagueId: 'de', relegateCount: 0, promoteCount: 2,
      name: 'Almanya 2. Bundesliga', shortName: '2. Bundesliga', country: 'DE',
      prestige: 74, accent: '#be123c', foreignRatio: 0.36,
      clubs: [
        ['de2_hsv',   'Elbe Rothosen HSV',    'ERH', 74, 65, 57000, 'Volkspark Nord Arena',   '4-3-3',   ['#2563eb', '#ffffff', '#111827']],
        ['de2_koe',   'Rhein Domstadt 1.FC',  'RDS', 74, 64, 50000, 'Müngersdorf Arena',      '4-2-3-1', ['#dc2626', '#ffffff', '#facc15']],
        ['de2_s04',   'Ruhr Knappen 04 FC',   'RKN', 73, 62, 62271, 'AufSchalke West Arena',  '4-2-3-1', ['#1d4ed8', '#ffffff', '#93c5fd']],
        ['de2_bsc',   'Hauptstadt Hertha SC', 'HHS', 73, 62, 74475, 'Olympia Berlin Arena',   '4-2-3-1', ['#2563eb', '#ffffff', '#1e3a8a']],
        ['de2_f95',   'Rhein Fortuna 95',     'RF9', 72, 60, 54600, 'Düsseldorf Merkur',      '4-4-2',   ['#dc2626', '#ffffff', '#111827']],
        ['de2_h96',   'Niedersachsen 96 SV',  'N96', 72, 59, 49000, 'Maschsee Arena',         '3-5-2',   ['#dc2626', '#111827', '#16a34a']],
        ['de2_ksc',   'Baden Wildpark KSC',   'BWK', 71, 56, 34300, 'BBBank Wildpark',        '4-4-2',   ['#1d4ed8', '#ffffff', '#60a5fa']],
        ['de2_fcn',   'Franken Club 1.FCN',   'FCN', 71, 57, 50000, 'Max-Morlock Arena',      '4-2-3-1', ['#881337', '#ffffff', '#111827']],
        ['de2_fck',   'Pfalz Rote Teufel',    'PRT', 71, 56, 49327, 'Betzenberg Berg',        '3-5-2',   ['#dc2626', '#ffffff', '#111827']],
        ['de2_pad',   'Ostwestfalen SCP 07',  'OWP', 70, 54, 15000, 'Home Deluxe Arena',      '3-5-2',   ['#2563eb', '#111827', '#ffffff']],
        ['de2_mag',   'Elbe Blau-Weiß FCM',   'EBW', 69, 53, 30098, 'Avnet Arena Ost',        '4-3-3',   ['#1d4ed8', '#ffffff', '#38bdf8']],
        ['de2_fur',   'Franken Kleeblatt',    'FKL', 69, 52, 16626, 'Ronhof Park',            '5-3-2',   ['#16a34a', '#ffffff', '#bbf7d0']]
      ]
    },
    {
      id: 'fr2', tier: 2, pairLeagueId: 'fr', relegateCount: 0, promoteCount: 2,
      name: 'Fransa Ligue 2', shortName: 'Ligue 2', country: 'FR',
      prestige: 69, accent: '#7e22ce', foreignRatio: 0.40,
      clubs: [
        ['fr2_lor',   'Bretagne Merlus FCL',  'BML', 72, 60, 18890, 'Stade du Moustoir',      '4-2-3-1', ['#f97316', '#111827', '#ffffff']],
        ['fr2_pfc',   'Paris Capitale FC',    'PCF', 72, 64, 20000, 'Stade Charléty Sud',     '4-3-3',   ['#1e3a8a', '#38bdf8', '#ffffff']],
        ['fr2_met',   'Lorraine Grenats FC',  'LGN', 71, 58, 28786, 'Saint-Symphorien',       '4-2-3-1', ['#881337', '#ffffff', '#fda4af']],
        ['fr2_cae',   'Normandie Malherbe',   'NMH', 70, 56, 20300, 'Michel d\'Ornano',       '4-4-2',   ['#1d4ed8', '#dc2626', '#ffffff']],
        ['fr2_ami',   'Picardie Licornes SC', 'PLC', 69, 54, 12097, 'Crédit Agricole Licorne','4-2-3-1', ['#f8fafc', '#111827', '#94a3b8']],
        ['fr2_gui',   'Armorique En Avant',   'AEA', 69, 54, 19033, 'Stade de Roudourou',     '4-4-2',   ['#dc2626', '#111827', '#ffffff']],
        ['fr2_bas',   'Corse Bleus SC Bastia','CBS', 68, 52, 16078, 'Armand-Cesari Corse',    '3-5-2',   ['#2563eb', '#ffffff', '#93c5fd']],
        ['fr2_cle',   'Auvergne Volcans CF',  'AVC', 68, 53, 13000, 'Gabriel-Montpied',       '4-2-3-1', ['#991b1b', '#1d4ed8', '#ffffff']],
        ['fr2_gre',   'Isère Alpes GF38',     'IAG', 68, 52, 20068, 'Stade des Alpes',        '4-3-3',   ['#2563eb', '#ffffff', '#38bdf8']],
        ['fr2_pau',   'Pyrénées Jaune Pau',   'PJP', 67, 50, 4144,  'Nouste Camp',            '5-3-2',   ['#facc15', '#1d4ed8', '#ffffff']],
        ['fr2_ann',   'Savoie Lac FC Annecy', 'SLA', 67, 50, 15714, 'Parc des Sports Lac',    '4-4-2',   ['#dc2626', '#ffffff', '#1e293b']],
        ['fr2_dun',   'Nord Flandre USL',     'NFL', 67, 51, 5000,  'Stade Marcel-Tribut',    '4-3-3',   ['#38bdf8', '#ffffff', '#1e3a8a']]
      ]
    }
  ];
})(window);
