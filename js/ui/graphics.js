/* Football Agent 2026 — Prosedürel SVG Kulüp Armaları, Formalar, Bayraklar & Oyuncu Portre Kartları */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});
  var _svgUid = 1;

  function uid(prefix) {
    return prefix + '_' + (_svgUid++);
  }

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* Kulüp Renklerinden Okunaklı Kontrast Metin Rengi Seç */
  function contrastColor(hex) {
    var c = String(hex || '#1e293b').replace('#', '');
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    var r = parseInt(c.substr(0, 2), 16) || 0;
    var g = parseInt(c.substr(2, 2), 16) || 0;
    var b = parseInt(c.substr(4, 2), 16) || 0;
    var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.62 ? '#0f172a' : '#f8fafc';
  }

  /* 1. PROSEDÜREL KESKİN SVG KULÜP ARMASI */
  function renderClubCrest(club, size) {
    var s = size || 32;
    if (!club) {
      return '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '" aria-hidden="true">' +
        '<circle cx="32" cy="32" r="28" fill="#1e293b" stroke="#475569" stroke-width="3"/>' +
        '<text x="32" y="37" text-anchor="middle" fill="#94a3b8" font-size="14" font-weight="800" font-family="system-ui,sans-serif">FA</text>' +
        '</svg>';
    }

    var rng = FA26.RNG.create(club.crestSeed || FA26.RNG.hashString(club.id));
    var c1 = (club.colors && club.colors[0]) || '#1d4ed8';
    var c2 = (club.colors && club.colors[1]) || '#f8fafc';
    var c3 = (club.colors && club.colors[2]) || '#f59e0b';

    var shapeIdx = rng.int(0, 4);
    var patternIdx = rng.int(0, 5);
    var iconIdx = rng.int(0, 5);

    var clipId = uid('crestClip');
    var sheenId = uid('crestSheen');

    var shieldPaths = [
      'M32 4 L56 12 V32 C56 46 45 56 32 61 C19 56 8 46 8 32 V12 Z', /* Klasik kalkan */
      'M32 4 L55 15 L51 44 L32 61 L13 44 L9 15 Z',                  /* Modern altıgen */
      'M32 5 A27 27 0 1 1 31.99 5 Z',                                /* Dairesel arma */
      'M10 8 H54 V34 C54 49 43 57 32 61 C21 57 10 49 10 34 Z',       /* İber / Avrupa kalkanı */
      'M32 4 L56 18 L52 38 C49 50 41 57 32 61 C23 57 15 50 12 38 L8 18 Z' /* Gotik kesim */
    ];
    var shield = shieldPaths[shapeIdx];

    var patternSvg = '';
    if (patternIdx === 0) {
      /* Dikey çizgiler */
      patternSvg =
        '<rect x="0" y="0" width="64" height="64" fill="' + c1 + '"/>' +
        '<rect x="13" y="0" width="9" height="64" fill="' + c2 + '"/>' +
        '<rect x="31" y="0" width="9" height="64" fill="' + c2 + '"/>' +
        '<rect x="49" y="0" width="9" height="64" fill="' + c2 + '"/>';
    } else if (patternIdx === 1) {
      /* Çapraz kuşak (Sash) */
      patternSvg =
        '<rect x="0" y="0" width="64" height="64" fill="' + c1 + '"/>' +
        '<polygon points="-8,52 52,-8 68,8 8,68" fill="' + c2 + '"/>';
    } else if (patternIdx === 2) {
      /* İkiye bölünmüş */
      patternSvg =
        '<rect x="0" y="0" width="32" height="64" fill="' + c1 + '"/>' +
        '<rect x="32" y="0" width="32" height="64" fill="' + c2 + '"/>';
    } else if (patternIdx === 3) {
      /* Dört çeyrek */
      patternSvg =
        '<rect x="0" y="0" width="32" height="32" fill="' + c1 + '"/>' +
        '<rect x="32" y="0" width="32" height="32" fill="' + c2 + '"/>' +
        '<rect x="0" y="32" width="32" height="32" fill="' + c2 + '"/>' +
        '<rect x="32" y="32" width="32" height="32" fill="' + c1 + '"/>';
    } else if (patternIdx === 4) {
      /* V Chevron */
      patternSvg =
        '<rect x="0" y="0" width="64" height="64" fill="' + c1 + '"/>' +
        '<polygon points="0,16 32,42 64,16 64,30 32,56 0,30" fill="' + c2 + '"/>';
    } else {
      /* Yatay bantlar */
      patternSvg =
        '<rect x="0" y="0" width="64" height="64" fill="' + c1 + '"/>' +
        '<rect x="0" y="14" width="64" height="11" fill="' + c2 + '"/>' +
        '<rect x="0" y="38" width="64" height="11" fill="' + c2 + '"/>';
    }

    var iconColor = c3 === c1 ? contrastColor(c1) : c3;
    var iconSvg = '';
    if (iconIdx === 0) {
      /* Taç */
      iconSvg = '<path d="M22 25 L25 16 L32 21 L39 16 L42 25 Z" fill="' + iconColor + '" stroke="#0f172a" stroke-width="1.2"/>';
    } else if (iconIdx === 1) {
      /* Yıldız */
      iconSvg = '<polygon points="32,12 34.8,19 42,19.4 36.4,24 38.2,31 32,27 25.8,31 27.6,24 22,19.4 29.2,19" fill="' + iconColor + '" stroke="#0f172a" stroke-width="1"/>';
    } else if (iconIdx === 2) {
      /* Kanat / Kartal silüeti */
      iconSvg = '<path d="M18 22 C23 15 29 17 32 22 C35 17 41 15 46 22 C41 25 36 25 32 28 C28 25 23 25 18 22 Z" fill="' + iconColor + '" stroke="#0f172a" stroke-width="1"/>';
    } else if (iconIdx === 3) {
      /* Futbol topu ikonu */
      iconSvg = '<circle cx="32" cy="21" r="7.5" fill="#f8fafc" stroke="#0f172a" stroke-width="1.4"/><polygon points="32,16.5 35.5,19 34,23.5 30,23.5 28.5,19" fill="#0f172a"/>';
    } else if (iconIdx === 4) {
      /* Kale burcu */
      iconSvg = '<path d="M23 26 V16 H26 V19 H29 V16 H35 V19 H38 V16 H41 V26 Z" fill="' + iconColor + '" stroke="#0f172a" stroke-width="1.1"/>';
    } else {
      /* Hilal & yıldız / Elmas */
      iconSvg = '<polygon points="32,12 40,21 32,30 24,21" fill="' + iconColor + '" stroke="#0f172a" stroke-width="1.2"/>';
    }

    var bannerBg = '#0b1222';
    var shortTxt = escapeXml((club.shortName || 'CLB').slice(0, 3));

    return (
      '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '" aria-hidden="true">' +
        '<defs>' +
          '<clipPath id="' + clipId + '"><path d="' + shield + '"/></clipPath>' +
          '<linearGradient id="' + sheenId + '" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.32"/>' +
            '<stop offset="48%" stop-color="#ffffff" stop-opacity="0.04"/>' +
            '<stop offset="100%" stop-color="#000000" stop-opacity="0.28"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<g clip-path="url(#' + clipId + ')">' +
          patternSvg +
          '<rect x="6" y="33" width="52" height="14" fill="' + bannerBg + '" opacity="0.9"/>' +
          '<line x1="6" y1="33" x2="58" y2="33" stroke="' + c3 + '" stroke-width="1.4"/>' +
          '<line x1="6" y1="47" x2="58" y2="47" stroke="' + c3 + '" stroke-width="1.4"/>' +
          iconSvg +
          '<text x="32" y="43.5" text-anchor="middle" fill="#f8fafc" font-size="10.5" font-weight="900" letter-spacing="0.6" font-family="system-ui,sans-serif">' + shortTxt + '</text>' +
          '<path d="' + shield + '" fill="url(#' + sheenId + ')"/>' +
        '</g>' +
        '<path d="' + shield + '" fill="none" stroke="' + c3 + '" stroke-width="2.6"/>' +
        '<path d="' + shield + '" fill="none" stroke="rgba(15,23,42,0.55)" stroke-width="0.9"/>' +
      '</svg>'
    );
  }

  /* 2. PROSEDÜREL SVG KULÜP FORMASI */
  function renderClubKit(club, size) {
    var s = size || 44;
    var c1 = (club && club.colors && club.colors[0]) || '#334155';
    var c2 = (club && club.colors && club.colors[1]) || '#e2e8f0';
    var c3 = (club && club.colors && club.colors[2]) || '#f59e0b';
    var clipId = uid('kitClip');
    var bodyPath = 'M20 10 L10 18 L15 28 L21 24 V54 H43 V24 L49 28 L54 18 L44 10 L38 14 C34 17 30 17 26 14 Z';

    return (
      '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '" aria-hidden="true">' +
        '<defs><clipPath id="' + clipId + '"><path d="' + bodyPath + '"/></clipPath></defs>' +
        '<g clip-path="url(#' + clipId + ')">' +
          '<rect x="0" y="0" width="64" height="64" fill="' + c1 + '"/>' +
          '<rect x="26" y="10" width="12" height="46" fill="' + c2 + '" opacity="0.9"/>' +
          '<rect x="10" y="16" width="6" height="14" fill="' + c2 + '" opacity="0.85"/>' +
          '<rect x="48" y="16" width="6" height="14" fill="' + c2 + '" opacity="0.85"/>' +
        '</g>' +
        '<path d="' + bodyPath + '" fill="none" stroke="' + c3 + '" stroke-width="1.8"/>' +
        '<path d="M25 11 C28 16 36 16 39 11" fill="none" stroke="' + c2 + '" stroke-width="2.4"/>' +
      '</svg>'
    );
  }

  /* 3. GERÇEKÇİ STİLİZE SVG OYUNCU PORTRE KARTI */
  var SKIN_PALETTES = [
    { base: '#f5d2b8', shadow: '#dba988', blush: '#e8a58c' }, /* Açık ten */
    { base: '#e5b896', shadow: '#c58f6a', blush: '#d69074' }, /* Buğday / Akdeniz */
    { base: '#c68d63', shadow: '#a06943', blush: '#b47550' }, /* Esmer / Latin */
    { base: '#8f5938', shadow: '#6b3e22', blush: '#7f4c2f' }, /* Koyu kahve */
    { base: '#5c3621', shadow: '#3f2213', blush: '#4f2c1a' }  /* Çok koyu */
  ];

  var HAIR_DARK_COLORS = ['#121216', '#1c1816', '#2a1f1a', '#35261e'];
  var HAIR_LIGHT_COLORS = ['#4f3926', '#755331', '#a67c46', '#c9a35b', '#7c3f26'];

  function renderPlayerPortrait(player, club, size) {
    var w = size || 68;
    var h = Math.round(w * 1.12);
    var seed = (player && player.portraitSeed) || FA26.RNG.hashString(player ? player.id : 'p');
    var rng = FA26.RNG.create(seed);

    var countryMeta = (player && FA26.Data.COUNTRIES[player.country]) || FA26.Data.COUNTRIES.TR;
    var skin = rng.weightedPick(SKIN_PALETTES, countryMeta.skinWeights) || SKIN_PALETTES[1];

    var isDarkHair = rng.chance(countryMeta.hairDark);
    var hairColor = isDarkHair ? rng.pick(HAIR_DARK_COLORS) : rng.pick(HAIR_LIGHT_COLORS);
    if (player && player.age >= 34 && rng.chance(0.35)) {
      hairColor = '#525866';
    }

    var hairStyle = rng.int(0, 7);
    var beardStyle = (player && player.age >= 20) ? rng.weightedPick([0, 1, 2, 3], [48, 28, 16, 8]) : 0;
    var jawWidth = rng.float(21, 24.5);
    var browTilt = rng.float(-1.2, 1.4);

    /* Kart kalitesine göre stüdyo arka plan ışığı */
    var bg1 = '#16233d';
    var bg2 = '#0a101d';
    var rim = '#38bdf8';
    if (player) {
      if (player.pot >= 90 && player.age <= 22 && player.scoutLevel >= 2) {
        bg1 = '#3b1c63'; bg2 = '#0f0c24'; rim = '#c084fc';
      } else if (player.ovr >= 84) {
        bg1 = '#47300d'; bg2 = '#141008'; rim = '#fbbf24';
      } else if (player.ovr >= 76) {
        bg1 = '#0f362d'; bg2 = '#081415'; rim = '#34d399';
      }
    }

    var kit1 = (club && club.colors && club.colors[0]) || '#334155';
    var kit2 = (club && club.colors && club.colors[1]) || '#cbd5e1';
    var kit3 = (club && club.colors && club.colors[2]) || '#10b981';

    var bgId = uid('pbg');
    var glowId = uid('pglow');

    /* Saç Katmanı (Arka & Ön) */
    var hairBack = '';
    var hairFront = '';
    if (hairStyle === 0) {
      /* Kısa modern fade */
      hairFront = '<path d="M27 38 C27 22 36 16 50 16 C64 16 73 22 73 38 C69 29 61 25 50 25 C39 25 31 29 27 38 Z" fill="' + hairColor + '"/>';
    } else if (hairStyle === 1) {
      /* Dalgalı üstten hacimli */
      hairBack = '<ellipse cx="50" cy="30" rx="26" ry="17" fill="' + hairColor + '"/>';
      hairFront = '<path d="M25 39 C24 22 35 13 51 14 C65 14 75 22 75 39 C70 28 63 26 54 27 C43 28 32 28 25 39 Z" fill="' + hairColor + '"/>';
    } else if (hairStyle === 2) {
      /* Yandan taralı klasik */
      hairFront = '<path d="M26 40 C25 22 37 15 51 15 C66 15 74 23 74 39 C70 30 63 26 53 26 C40 26 36 32 26 40 Z" fill="' + hairColor + '"/>';
    } else if (hairStyle === 3) {
      /* Kıvırcık / Kısa afro */
      hairBack =
        '<circle cx="34" cy="24" r="11" fill="' + hairColor + '"/>' +
        '<circle cx="50" cy="19" r="12" fill="' + hairColor + '"/>' +
        '<circle cx="66" cy="24" r="11" fill="' + hairColor + '"/>' +
        '<circle cx="28" cy="34" r="9" fill="' + hairColor + '"/>' +
        '<circle cx="72" cy="34" r="9" fill="' + hairColor + '"/>';
      hairFront = '<path d="M27 36 C33 27 42 25 50 25 C58 25 67 27 73 36 C67 30 60 28 50 28 C40 28 33 30 27 36 Z" fill="' + hairColor + '"/>';
    } else if (hairStyle === 4) {
      /* Çok kısa buzz-cut */
      hairFront = '<path d="M28 38 C29 24 38 19 50 19 C62 19 71 24 72 38 C68 30 61 27 50 27 C39 27 32 30 28 38 Z" fill="' + hairColor + '" opacity="0.82"/>';
    } else if (hairStyle === 5) {
      /* Geriye yatırılmış atletik */
      hairBack = '<path d="M24 44 C22 22 35 13 50 13 C65 13 78 22 76 44 Z" fill="' + hairColor + '"/>';
      hairFront = '<path d="M27 37 C30 23 39 18 50 18 C61 18 70 23 73 37 C68 27 59 23 50 23 C41 23 32 27 27 37 Z" fill="' + hairColor + '"/>';
    } else if (hairStyle === 6) {
      /* Orta uzunluk dalgalı */
      hairBack = '<path d="M22 54 C20 26 32 13 50 13 C68 13 80 26 78 54 L72 56 L28 56 Z" fill="' + hairColor + '"/>';
      hairFront = '<path d="M25 38 C28 22 39 17 50 17 C61 17 72 22 75 38 C67 26 57 25 46 27 C36 29 30 31 25 38 Z" fill="' + hairColor + '"/>';
    } else {
      /* Örgü / Modern kesim */
      hairBack = '<rect x="24" y="20" width="52" height="24" rx="12" fill="' + hairColor + '"/>';
      hairFront =
        '<path d="M28 37 C31 25 39 21 50 21 C61 21 69 25 72 37 C66 29 58 27 50 27 C42 27 34 29 28 37 Z" fill="' + hairColor + '"/>' +
        '<line x1="39" y1="19" x2="41" y2="27" stroke="rgba(255,255,255,0.16)" stroke-width="1.3"/>' +
        '<line x1="50" y1="18" x2="50" y2="27" stroke="rgba(255,255,255,0.16)" stroke-width="1.3"/>' +
        '<line x1="61" y1="19" x2="59" y2="27" stroke="rgba(255,255,255,0.16)" stroke-width="1.3"/>';
    }

    /* Sakal Katmanı */
    var beardSvg = '';
    if (beardStyle === 1) {
      /* Kirli sakal */
      beardSvg = '<path d="M31 54 C33 67 41 74 50 74 C59 74 67 67 69 54 C65 62 58 66 50 66 C42 66 35 62 31 54 Z" fill="' + hairColor + '" opacity="0.28"/>';
    } else if (beardStyle === 2) {
      /* Kısa düzenli sakal */
      beardSvg = '<path d="M30 52 C31 68 40 76 50 76 C60 76 69 68 70 52 C66 60 60 64 50 64 C40 64 34 60 30 52 Z" fill="' + hairColor + '" opacity="0.68"/>' +
        '<path d="M42 61 Q50 58 58 61" fill="none" stroke="' + hairColor + '" stroke-width="2.4" opacity="0.72"/>';
    } else if (beardStyle === 3) {
      /* Top sakal */
      beardSvg = '<path d="M41 61 C42 71 46 75 50 75 C54 75 58 71 59 61 Q50 59 41 61 Z" fill="' + hairColor + '" opacity="0.62"/>';
    }

    var jL = (50 - jawWidth).toFixed(1);
    var jR = (50 + jawWidth).toFixed(1);

    return (
      '<svg viewBox="0 0 100 112" width="' + w + '" height="' + h + '" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="' + bgId + '" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="' + bg1 + '"/>' +
            '<stop offset="100%" stop-color="' + bg2 + '"/>' +
          '</linearGradient>' +
          '<radialGradient id="' + glowId + '" cx="50%" cy="32%" r="55%">' +
            '<stop offset="0%" stop-color="' + rim + '" stop-opacity="0.28"/>' +
            '<stop offset="100%" stop-color="' + rim + '" stop-opacity="0"/>' +
          '</radialGradient>' +
        '</defs>' +

        /* Stüdyo Arka Plan */
        '<rect x="0" y="0" width="100" height="112" fill="url(#' + bgId + ')"/>' +
        '<rect x="0" y="0" width="100" height="112" fill="url(#' + glowId + ')"/>' +

        /* Omuzlar ve Kulüp Forması */
        '<path d="M8 112 C10 92 22 83 37 80 H63 C78 83 90 92 92 112 Z" fill="' + kit1 + '"/>' +
        '<path d="M35 81 L50 96 L65 81 L72 83 L50 104 L28 83 Z" fill="' + kit2 + '" opacity="0.9"/>' +
        '<path d="M22 87 L27 112 H35 L30 84 Z" fill="' + kit2 + '" opacity="0.25"/>' +
        '<path d="M78 87 L73 112 H65 L70 84 Z" fill="' + kit2 + '" opacity="0.25"/>' +
        '<circle cx="67" cy="98" r="4.5" fill="' + kit3 + '" opacity="0.9"/>' +

        /* Boyun ve Çene Gölgesi */
        '<path d="M40 69 H60 V84 C55 89 45 89 40 84 Z" fill="' + skin.base + '"/>' +
        '<path d="M40 69 H60 V77 C54 81 46 81 40 77 Z" fill="' + skin.shadow + '" opacity="0.55"/>' +

        /* Arka Saç */
        hairBack +

        /* Kulaklar */
        '<ellipse cx="' + (50 - jawWidth + 1).toFixed(1) + '" cy="49" rx="3.4" ry="5.5" fill="' + skin.shadow + '"/>' +
        '<ellipse cx="' + (50 + jawWidth - 1).toFixed(1) + '" cy="49" rx="3.4" ry="5.5" fill="' + skin.shadow + '"/>' +

        /* Baş & Yüz Geometrisi */
        '<path d="M' + jL + ' 44 C' + jL + ' 26 36 20 50 20 C64 20 ' + jR + ' 26 ' + jR + ' 44 C' + jR + ' 60 63 74 50 75 C37 74 ' + jL + ' 60 ' + jL + ' 44 Z" fill="' + skin.base + '"/>' +

        /* Yüz Işık & Gölge Modellemesi */
        '<path d="M50 20 C64 20 ' + jR + ' 26 ' + jR + ' 44 C' + jR + ' 60 63 74 50 75 C57 69 65 57 65 44 C65 31 59 23 50 20 Z" fill="' + skin.shadow + '" opacity="0.22"/>' +
        '<ellipse cx="38" cy="54" rx="4.5" ry="2.5" fill="' + skin.blush + '" opacity="0.25"/>' +
        '<ellipse cx="62" cy="54" rx="4.5" ry="2.5" fill="' + skin.blush + '" opacity="0.25"/>' +

        /* Kaşlar */
        '<path d="M34 ' + (42.5 + browTilt).toFixed(1) + ' Q40 40 45 42" fill="none" stroke="' + hairColor + '" stroke-width="2.1" stroke-linecap="round"/>' +
        '<path d="M55 42 Q60 40 66 ' + (42.5 + browTilt).toFixed(1) + '" fill="none" stroke="' + hairColor + '" stroke-width="2.1" stroke-linecap="round"/>' +

        /* Gözler */
        '<ellipse cx="40" cy="46.5" rx="3.5" ry="2.1" fill="#f8fafc"/>' +
        '<ellipse cx="60" cy="46.5" rx="3.5" ry="2.1" fill="#f8fafc"/>' +
        '<circle cx="40.3" cy="46.5" r="1.6" fill="#1e293b"/>' +
        '<circle cx="60.3" cy="46.5" r="1.6" fill="#1e293b"/>' +
        '<circle cx="40.9" cy="45.9" r="0.55" fill="#ffffff"/>' +
        '<circle cx="60.9" cy="45.9" r="0.55" fill="#ffffff"/>' +

        /* Burun */
        '<path d="M50 45 L48.5 55.5 Q50 57 52 55.5" fill="none" stroke="' + skin.shadow + '" stroke-width="1.5" stroke-linecap="round"/>' +

        /* Sakal & Ağız */
        beardSvg +
        '<path d="M43.5 62.5 Q50 65.5 56.5 62.5" fill="none" stroke="#8b4c47" stroke-width="1.8" stroke-linecap="round"/>' +

        /* Ön Saç */
        hairFront +
      '</svg>'
    );
  }

  /* 4. KESKİN SVG ÜLKE BAYRAKLARI */
  function renderFlag(code, width) {
    var w = width || 18;
    var h = Math.round(w * 0.68);
    var inner = '';

    switch (code) {
      case 'TR':
        inner = '<rect width="24" height="16" fill="#dc2626"/>' +
          '<circle cx="9.5" cy="8" r="4" fill="#ffffff"/>' +
          '<circle cx="10.7" cy="8" r="3.2" fill="#dc2626"/>' +
          '<polygon points="14.5,6.2 15.1,7.6 16.6,7.6 15.4,8.5 15.8,9.9 14.5,9 13.2,9.9 13.6,8.5 12.4,7.6 13.9,7.6" fill="#ffffff"/>';
        break;
      case 'EN':
        inner = '<rect width="24" height="16" fill="#ffffff"/>' +
          '<rect x="10" y="0" width="4" height="16" fill="#dc2626"/>' +
          '<rect x="0" y="6" width="24" height="4" fill="#dc2626"/>';
        break;
      case 'ES':
        inner = '<rect width="24" height="16" fill="#dc2626"/>' +
          '<rect x="0" y="4" width="24" height="8" fill="#facc15"/>' +
          '<rect x="5" y="6" width="3" height="4" fill="#b91c1c"/>';
        break;
      case 'IT':
        inner = '<rect width="8" height="16" fill="#16a34a"/><rect x="8" width="8" height="16" fill="#ffffff"/><rect x="16" width="8" height="16" fill="#dc2626"/>';
        break;
      case 'DE':
        inner = '<rect width="24" height="5.3" fill="#111827"/><rect y="5.3" width="24" height="5.4" fill="#dc2626"/><rect y="10.7" width="24" height="5.3" fill="#facc15"/>';
        break;
      case 'FR':
        inner = '<rect width="8" height="16" fill="#1d4ed8"/><rect x="8" width="8" height="16" fill="#ffffff"/><rect x="16" width="8" height="16" fill="#dc2626"/>';
        break;
      case 'BR':
        inner = '<rect width="24" height="16" fill="#16a34a"/><polygon points="12,2 21,8 12,14 3,8" fill="#facc15"/><circle cx="12" cy="8" r="3.2" fill="#1d4ed8"/>';
        break;
      case 'AR':
        inner = '<rect width="24" height="5.3" fill="#38bdf8"/><rect y="5.3" width="24" height="5.4" fill="#ffffff"/><rect y="10.7" width="24" height="5.3" fill="#38bdf8"/><circle cx="12" cy="8" r="1.8" fill="#f59e0b"/>';
        break;
      case 'PT':
        inner = '<rect width="9" height="16" fill="#15803d"/><rect x="9" width="15" height="16" fill="#dc2626"/><circle cx="9" cy="8" r="2.6" fill="#facc15"/>';
        break;
      case 'NL':
        inner = '<rect width="24" height="5.3" fill="#dc2626"/><rect y="5.3" width="24" height="5.4" fill="#ffffff"/><rect y="10.7" width="24" height="5.3" fill="#1d4ed8"/>';
        break;
      case 'BE':
        inner = '<rect width="8" height="16" fill="#111827"/><rect x="8" width="8" height="16" fill="#facc15"/><rect x="16" width="8" height="16" fill="#dc2626"/>';
        break;
      case 'HR':
        inner = '<rect width="24" height="5.3" fill="#dc2626"/><rect y="5.3" width="24" height="5.4" fill="#ffffff"/><rect y="10.7" width="24" height="5.3" fill="#1d4ed8"/><rect x="10" y="5.5" width="4" height="5" fill="#dc2626"/>';
        break;
      case 'RS':
        inner = '<rect width="24" height="5.3" fill="#dc2626"/><rect y="5.3" width="24" height="5.4" fill="#1d4ed8"/><rect y="10.7" width="24" height="5.3" fill="#ffffff"/>';
        break;
      case 'NO':
        inner = '<rect width="24" height="16" fill="#dc2626"/><rect x="7" width="4" height="16" fill="#ffffff"/><rect y="6" width="24" height="4" fill="#ffffff"/><rect x="8" width="2" height="16" fill="#1e3a8a"/><rect y="7" width="24" height="2" fill="#1e3a8a"/>';
        break;
      case 'NG':
        inner = '<rect width="8" height="16" fill="#15803d"/><rect x="8" width="8" height="16" fill="#ffffff"/><rect x="16" width="8" height="16" fill="#15803d"/>';
        break;
      case 'SN':
        inner = '<rect width="8" height="16" fill="#16a34a"/><rect x="8" width="8" height="16" fill="#facc15"/><rect x="16" width="8" height="16" fill="#dc2626"/><circle cx="12" cy="8" r="1.6" fill="#16a34a"/>';
        break;
      case 'MA':
        inner = '<rect width="24" height="16" fill="#b91c1c"/><circle cx="12" cy="8" r="3" fill="none" stroke="#16a34a" stroke-width="1.3"/>';
        break;
      case 'UY':
        inner = '<rect width="24" height="16" fill="#ffffff"/><rect y="3" width="24" height="2.2" fill="#2563eb"/><rect y="7.5" width="24" height="2.2" fill="#2563eb"/><rect y="12" width="24" height="2.2" fill="#2563eb"/><rect width="9" height="8" fill="#ffffff"/><circle cx="4.5" cy="4" r="2.2" fill="#f59e0b"/>';
        break;
      case 'CO':
        inner = '<rect width="24" height="8" fill="#facc15"/><rect y="8" width="24" height="4" fill="#1d4ed8"/><rect y="12" width="24" height="4" fill="#dc2626"/>';
        break;
      case 'JP':
        inner = '<rect width="24" height="16" fill="#ffffff"/><circle cx="12" cy="8" r="4.2" fill="#dc2626"/>';
        break;
      case 'KR':
        inner = '<rect width="24" height="16" fill="#ffffff"/><circle cx="12" cy="8" r="3.6" fill="#dc2626"/><path d="M8.4 8 A3.6 3.6 0 0 0 15.6 8 Z" fill="#1d4ed8"/>';
        break;
      case 'US':
        inner = '<rect width="24" height="16" fill="#ffffff"/><rect y="0" width="24" height="2.5" fill="#dc2626"/><rect y="4.5" width="24" height="2.5" fill="#dc2626"/><rect y="9" width="24" height="2.5" fill="#dc2626"/><rect y="13.5" width="24" height="2.5" fill="#dc2626"/><rect width="10" height="8.5" fill="#1e3a8a"/>';
        break;
      default:
        inner = '<rect width="24" height="16" fill="#334155"/><text x="12" y="11" text-anchor="middle" fill="#f8fafc" font-size="8" font-weight="700">' + escapeXml(code || '?') + '</text>';
    }

    return '<svg viewBox="0 0 24 16" width="' + w + '" height="' + h + '" style="border-radius:2px;box-shadow:0 0 0 1px rgba(255,255,255,0.16);flex-shrink:0;" aria-hidden="true">' + inner + '</svg>';
  }

  /* 0. AJANS ARMA KISALTMASI & PROSEDÜREL AJANS ARMASI */
  function getAgencyTheme(colorId) {
    var list = (FA26.Data && FA26.Data.AGENCY_THEMES) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === colorId) return list[i];
    }
    return list[0] || {
      id: 'emerald', name: 'Zümrüt & Buz',
      c1: '#10b981', c2: '#0284c7', c3: '#6ee7b7',
      bg: '#0b1726', glow: 'rgba(16,185,129,0.34)', shield: 'classic'
    };
  }

  function deriveAgencyShort(agencyName) {
    var clean = String(agencyName || '')
      .replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü\s]/g, ' ')
      .trim();
    if (!clean) return 'APS';
    var parts = clean.split(/\s+/).filter(Boolean);
    var res = '';
    if (parts.length >= 2) {
      for (var i = 0; i < parts.length && res.length < 3; i++) {
        res += parts[i].charAt(0);
      }
    } else {
      res = parts[0].slice(0, 3);
    }
    res = res.toLocaleUpperCase('tr-TR').slice(0, 3);
    if (res.length < 2) res = (res + 'FA').slice(0, 2);
    return res;
  }

  function sanitizeAgencyShort(raw, fallbackName) {
    var cleaned = String(raw || '')
      .replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü]/g, '')
      .toLocaleUpperCase('tr-TR')
      .slice(0, 3);
    if (cleaned.length >= 2) return cleaned;
    return deriveAgencyShort(fallbackName);
  }

  function renderAgencyEmblem(agencyOrOpts, size) {
    var s = size || 34;
    var opts = agencyOrOpts || {};
    var themeId = opts.agencyColor || opts.colorTheme || 'emerald';
    var theme = getAgencyTheme(themeId);
    var shortTxt = escapeXml(sanitizeAgencyShort(opts.agencyShort || opts.shortName, opts.agencyName || opts.name || 'APS'));

    var gradId = uid('agGrad');
    var clipId = uid('agClip');
    var sheenId = uid('agSheen');

    var shieldPaths = {
      classic: 'M32 3 L57 12 V31 C57 46 46 56.5 32 61.5 C18 56.5 7 46 7 31 V12 Z',
      hex:     'M32 3 L56 16 L53 45 L32 61.5 L11 45 L8 16 Z',
      modern:  'M14 6 H50 L57 18 L52 43 C48 53 40 58 32 61.5 C24 58 16 53 12 43 L7 18 Z',
      iberian: 'M10 6 H54 V34 C54 49 43 57.5 32 61.5 C21 57.5 10 49 10 34 Z',
      crest:   'M32 3 L57 15 L52 38 C49 49.5 41 57 32 61.5 C23 57 15 49.5 12 38 L7 15 Z'
    };
    var shield = shieldPaths[theme.shield] || shieldPaths.classic;
    var fontSize = shortTxt.length >= 3 ? '15.5' : '18.5';

    return (
      '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="' + gradId + '" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0%" stop-color="' + theme.c1 + '"/>' +
            '<stop offset="100%" stop-color="' + theme.c2 + '"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + sheenId + '" x1="0" y1="0" x2="0.8" y2="1">' +
            '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.26"/>' +
            '<stop offset="50%" stop-color="#ffffff" stop-opacity="0.03"/>' +
            '<stop offset="100%" stop-color="#000000" stop-opacity="0.32"/>' +
          '</linearGradient>' +
          '<clipPath id="' + clipId + '"><path d="' + shield + '"/></clipPath>' +
        '</defs>' +
        '<g clip-path="url(#' + clipId + ')">' +
          '<rect x="0" y="0" width="64" height="64" fill="' + theme.bg + '"/>' +
          '<polygon points="0,0 64,0 64,26 0,44" fill="url(#' + gradId + ')" opacity="0.24"/>' +
          '<path d="M12 45 L32 54 L52 45 V52 L32 61 L12 52 Z" fill="url(#' + gradId + ')" opacity="0.32"/>' +
          '<polygon points="32,10 34.2,14.8 39.4,15.2 35.4,18.5 36.6,23.5 32,20.8 27.4,23.5 28.6,18.5 24.6,15.2 29.8,14.8" fill="' + theme.c3 + '" opacity="0.9"/>' +
          '<text x="32" y="42.5" text-anchor="middle" fill="#f8fafc" font-size="' + fontSize + '" font-weight="900" letter-spacing="0.8" font-family="system-ui,sans-serif">' + shortTxt + '</text>' +
          '<path d="' + shield + '" fill="url(#' + sheenId + ')"/>' +
        '</g>' +
        '<path d="' + shield + '" fill="none" stroke="url(#' + gradId + ')" stroke-width="3.2"/>' +
        '<path d="' + shield + '" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="0.9"/>' +
      '</svg>'
    );
  }

  FA26.Graphics = {
    getAgencyTheme: getAgencyTheme,
    deriveAgencyShort: deriveAgencyShort,
    sanitizeAgencyShort: sanitizeAgencyShort,
    renderAgencyEmblem: renderAgencyEmblem,
    renderClubCrest: renderClubCrest,
    renderClubKit: renderClubKit,
    renderPlayerPortrait: renderPlayerPortrait,
    renderFlag: renderFlag,
    contrastColor: contrastColor
  };
})(window);
