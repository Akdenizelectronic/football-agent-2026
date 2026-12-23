# Football Agent 2026 (v2) — Mimari & Veri Şeması

## 1. Teknik Kısıtlar ve Çalışma Modeli
- **Zero-Build / Çift Tıklama Uyumlu:** Harici derleyici veya sunucu gerektirmez (`file://` ve `http://` üzerinde CORS hatasız).
- **Tekil Ad Alanı (`window.FA26`):** Tüm modüller `index.html` içinde sıralı `<script defer>` ile yüklenir.
- **Sürüm Göçü (v1 → v2):** `FA26.Storage.migrateState()` eski v1 kayıtlarını kayıpsız biçimde v2 şemasına yükseltir.

### Script Yükleme Sırası (`index.html`)
1. `js/data/leagues.js` → `FA26.Data` (6 ülke × 2 kademe = 12 lig, 178 kulüp, mevkiler, taktikler, özellikler, yükseltmeler, finansal yatırım araçları)
2. `js/data/names.js` → `FA26.Data.NAMES` (ülkelere göre ayrıştırılmış saf ad/soyad havuzları; JP & KR tam ayrışık)
3. `js/data/eventsData.js` → `FA26.Data.EVENTS` (28 benzersiz kriz & medya olay kartı ve çoklu karar dalları)
4. `js/engine/rng.js` → `FA26.RNG` (Mulberry32 PRNG + Box-Muller çan eğrisi)
5. `js/engine/economy.js` → `FA26.Economy` (piyasa değeri, maaş, 2 kademeli lig ekonomisi, ajans gelir/gider)
6. `js/engine/generator.js` → `FA26.Generator` (12 lig, 178 kulüp, ~3.000 oyuncu, wonderkid çan eğrisi, kulüp tesisleri)
7. `js/engine/events.js` → `FA26.Events` (haftalık 1-2 kriz kartı seçici, karar çözücü, Avukat indirimi, Kulüp Güven Puanı)
8. `js/engine/investments.js` → `FA26.Investments` (kulüp hisse borsası, temettü, 4 finansal yatırım aracı, %51+ devralma & Kulüp Başkanlığı tesis yükseltmeleri)
9. `js/engine/matchEngine.js` → `FA26.MatchEngine` (xG, taktik, mutluluk/sadakat/form etkisi, tesis/stadyum bonusu)
10. `js/engine/simulation.js` → `FA26.Simulation` (haftalık döngü, oynama süresi + antrenman tesisi gelişimi, güven tabanlı pazarlık, sezon sonu küme düşme/yükselme)
11. `js/engine/storage.js` → `FA26.Storage` (`localStorage` + `IndexedDB`, v1→v2 migration, slotlar ve JSON İndir/Yükle)
12. `js/ui/graphics.js` → `FA26.Graphics` (SVG kulüp armaları, formalar, bayraklar, portreler)
13. `js/ui/charts.js` → `FA26.Charts` (Canvas 2D kulüp hisse fiyat grafiği & finansal portföy grafiği)
14. `js/ui/matchCanvas.js` → `FA26.MatchCanvas` (yüksek kontrast renk eşlemeli, çarpışma ayırmalı Canvas 2D saha + canlı xG grafiği)
15. `js/ui/app.js` → `FA26.App` (9 sekmeli PC Komuta Merkezi, Kriz Karar Modalı, Borsa & Başkanlık ekranı, `1-9` & `Space` & `/` kısayolları)

---

## 2. v2 Veri Şeması Eklemeleri (`FA26.State`)

```js
State = {
  version: 2,
  // ... v1 çekirdek alanları ...
  agency: {
    name: String,             // Ajans Adı (agencyName ile senkron)
    agencyName: String,       // Ajans Adı (kayıt ve slot uyumu için)
    managerName: String,      // Menajer Adı (örn. Deniz Kaya)
    agencyShort: String,      // 2-3 harfli arma kısaltması (örn. APS)
    agencyColor: String,      // 'emerald' | 'gold' | 'ice' | 'crimson' | 'purple'
    startCountry: String,     // 'TR' | 'EN' | 'ES' | 'IT' | 'DE' | 'FR'
    upgrades: {
      office: 1..5,     // Kapasite & İtibar
      scouting: 1..5,   // Gözlemci Puanı & Wonderkid Keşfi
      legal: 1..5,      // Avukat & Hukuk (Pazarlık + Kriz Hasar Azaltma + Özel Hukuk Seçeneği)
      media: 1..5,      // Medya & PR
      medical: 1..5,    // Performans & Sağlık
      finance: 1..5     // Finans Danışmanı (Yatırım Getirisi + Risk Kalkanı + Risk Uyarısı)
    },
    investments: {      // Finansal yatırım pozisyonları
      [invId]: { invested: Number, currentValue: Number, totalDividends: Number }
    },
    ownedClubIds: String[] // %51+ hisse + itibar ile başkanlığı devralınan kulüpler
  },
  clubTrust: {          // İkili kulüp ilişkileri (0..100, varsayılan 50)
    [clubId]: Number
  },
  stocks: {             // Tüm kulüplerin haftalık dalgalanan hisseleri
    [clubId]: {
      price: Number,          // %1 hisse fiyatı (EUR)
      prevPrice: Number,
      sharesOwned: Number,    // 0..100 (%)
      avgBuyPrice: Number,
      history: Number[]       // Son 24 haftalık fiyat geçmişi (Canvas 2D grafik için)
    }
  },
  activeCrises: [       // Haftada en fazla 1-2 bekleyen Kriz Kartı
    {
      id, eventId, season, week, playerId, clubId,
      title, category, narrative, resolved: false
    }
  ],
  crisisHistory: [      // Çözülen son kriz kayıtları
    { season, week, title, playerName, choiceLabel, summary }
  ],
  leagues: [            // 12 Lig: 6 ülke × (tier: 1 + tier: 2)
    {
      id, name, shortName, country, tier: 1 | 2,
      pairLeagueId: String,   // Küme düşme/yükselme eşleşen lig ID'si
      relegateCount: Number,  // Tier 1: 2 takım düşer
      promoteCount: Number,   // Tier 2: 2 takım yükselir
      prestige, clubCount, clubIds, fixtures, table
    }
  ],
  clubs: {
    [id]: {
      // ... v1 alanları ...
      ownedByUser: Boolean,
      facilities: {
        stadium: 1..5,        // Stadyum kapasitesi & haftalık maç günü geliri
        training: 1..5,       // Kadro gelişim hızı & kondisyon
        academy: 1..5         // Altyapı regen kalitesi & otomatik gözlemleme
      }
    }
  },
  players: {
    [id]: {
      // ... v1 alanları ...
      happiness: Number,      // 0..100 (Mutluluk; saha performansı & gelişim)
      loyalty: Number,        // 0..100 (Sadakat; ajansla devam etme isteği & pazarlık uyumu)
      form: Number            // 0..100
    }
  }
}
```
