/* Football Agent 2026 — 28 Benzersiz Kriz Kartı & Karar Ağacı (Rongorongo Tarzı Mikro Yönetim) */
(function (global) {
  'use strict';

  var FA26 = (global.FA26 = global.FA26 || {});
  FA26.Data = FA26.Data || {};

  /*
   * Her olayın 3-4 farklı aksiyon seçeneği vardır.
   * Etkiler: loyalty, happiness, form, valuePct (örn. -0.05 = %-5), rep, trust, cash (EUR)
   * requiresLegal: 2+ ise Avukat (Hukuk Departmanı Sv.2+) açıkken özel hukuki hamle aktif olur.
   */
  FA26.Data.EVENTS = [
    {
      id: 'nightclub_photo',
      category: 'scandal',
      badge: 'GECE HAYATI SKANDALI',
      condition: 'any',
      title: '{player}, Maçtan 48 Saat Önce Gece Kulübünde Görüntülendi',
      narrative: 'Magazin basını {player} için sabaha karşı kulüpten çıkarken çekilen fotoğrafları manşete taşıdı. {club} yönetimi küplere binmiş durumda ve disiplin kurulu toplantısı istiyor.',
      choices: [
        {
          label: 'Oyuncuyu Basın Önünde Koru',
          hint: 'Sadakat ↑↑ · Kulüp Güveni ↓ · İtibar ↓',
          effects: { loyalty: 12, happiness: 8, form: -2, valuePct: -0.03, rep: -2, trust: -12, cash: 0 },
          outcome: '{player} arkanda durduğunu görünce sana sıkı sıkıya bağlandı, ancak {club} yönetimi bu tavrı profesyonel bulmadı.'
        },
        {
          label: 'Kulüp Başkanıyla Masaya Otur & Özür Dilet',
          hint: 'Kulüp Güveni ↑↑ · Mutluluk ↓ · Sadakat ↓',
          effects: { loyalty: -6, happiness: -8, form: 2, valuePct: 0, rep: 2, trust: 11, cash: 0 },
          outcome: 'Resmi özür ve dahili uyarı ile kriz büyümeden kapandı. {club} yönetimi profesyonel yaklaşımını takdir etti.'
        },
        {
          label: 'İç Disiplin & Para Cezası Uygula',
          hint: 'Kulüp Güveni ↑ · Form ↑ · Sadakat ↓↓',
          effects: { loyalty: -12, happiness: -10, form: 5, valuePct: 0.01, rep: 1.5, trust: 9, cash: 15000 },
          outcome: 'Sert tavır {player} tarafında soğukluk yarattı ama sahaya odaklanmasını sağladı.'
        },
        {
          label: 'Avukatı Devreye Sok: Yayın Yasağı & Tekzip',
          hint: 'Hukuk Sv.2 · Hasarsız Çözüm · -€25B',
          requiresLegal: 2,
          effects: { loyalty: 9, happiness: 7, form: 1, valuePct: 0.02, rep: 2, trust: 5, cash: -25000 },
          outcome: 'Avukatın mahkeme kararıyla fotoğrafları kaldırttı; hem {player} hem {club} itibar kaybından kurtuldu!'
        }
      ]
    },
    {
      id: 'contract_unrest',
      category: 'contract',
      badge: 'SÖZLEŞME HUZURSUZLUĞU',
      condition: 'any',
      title: '{player} Mevcut Maaşından Rahatsız: "Takımda Benden Az Oynayanlar Daha Çok Alıyor!"',
      narrative: '{player} ofisine gelip yeni bir maaş zammı talep ettiğini, aksi halde sezon sonunda ayrılmak için yönetime baskı yapacağını söyledi.',
      choices: [
        {
          label: 'Basına Transfer Söylentisi Sızdır',
          hint: 'Değer ↑ · Sadakat ↑ · Kulüp Güveni ↓↓',
          effects: { loyalty: 8, happiness: 6, form: 0, valuePct: 0.06, rep: -1.5, trust: -15, cash: 0 },
          outcome: 'Avrupa devlerinin ilgisi basına düşünce {player} piyasa değerini artırdı ama {club} başkanı sana sert tepki gösterdi.'
        },
        {
          label: 'Kulüple Yapıcı Zam Görüşmesi Talep Et',
          hint: 'Kulüp Güveni ↑ · Sadakat ↑ · İtibar ↑',
          effects: { loyalty: 6, happiness: 7, form: 2, valuePct: 0.02, rep: 1.5, trust: 8, cash: 0 },
          outcome: '{club} yönetimi sezon ortasında yeni maaş revizyonunu gündeme alacağına söz verdi.'
        },
        {
          label: 'Sakinleştir: "Önce Sahada Kanıtla"',
          hint: 'Form ↑↑ · Kulüp Güveni ↑ · Mutluluk ↓',
          effects: { loyalty: -4, happiness: -6, form: 7, valuePct: 0.01, rep: 1, trust: 6, cash: 0 },
          outcome: '{player} başta bozulsa da hırslanıp antrenman performansını ciddi biçimde yukarı çekti.'
        }
      ]
    },
    {
      id: 'training_fight',
      category: 'locker',
      badge: 'TAKIM İÇİ KAVGA',
      condition: 'any',
      title: 'Antrenmanda Gerginlik: {player} Takım Arkadaşıyla Yumruklaşmaya Ramak Kaldı',
      narrative: '{club} idmanındaki çift kale maçta sert müdahale sonrası {player} ile kaptan arasında büyük bir tartışma çıktı. Teknik direktör {player} için kadro dışı bırakma tehdidinde bulundu.',
      choices: [
        {
          label: 'Tesisleri Ziyaret Et & İki Oyuncuyu Barıştır',
          hint: 'Kulüp Güveni ↑↑ · Mutluluk ↑ · İtibar ↑',
          effects: { loyalty: 7, happiness: 6, form: 3, valuePct: 0.01, rep: 2, trust: 12, cash: -10000 },
          outcome: 'Akşam yemeğinde krizi çözdün. {club} teknik heyeti arabuluculuğundan çok memnun kaldı.'
        },
        {
          label: 'Suçu Karşı Tarafa Yükle & Oyuncunu Savun',
          hint: 'Sadakat ↑↑ · Kulüp Güveni ↓↓ · İtibar ↓',
          effects: { loyalty: 11, happiness: 5, form: -2, valuePct: -0.02, rep: -2, trust: -14, cash: 0 },
          outcome: '{player} seni en büyük destekçisi olarak gördü ancak soyunma odasındaki gerilim daha da arttı.'
        },
        {
          label: 'Kulübün Vereceği Cezayı Kabul Et',
          hint: 'Kulüp Güveni ↑ · Sadakat ↓ · Mutluluk ↓',
          effects: { loyalty: -9, happiness: -9, form: -1, valuePct: -0.01, rep: 0.5, trust: 8, cash: 0 },
          outcome: 'Kriz hızlı kapandı fakat {player} seni yeterince arkasında durmamakla suçladı.'
        }
      ]
    },
    {
      id: 'injury_fear',
      category: 'injury',
      badge: 'SAKATLIK PSİKOLOJİSİ',
      condition: 'any',
      title: '{player} Sakatlık Korkusu Yaşıyor: İkili Mücadelelerden Kaçınıyor',
      narrative: 'Son dönemdeki ağır maç temposu sonrası {player} kas ağrılarından şikayetçi ve uzun süreli sakatlık yaşama korkusuyla özgüvenini kaybetti.',
      choices: [
        {
          label: 'Yurt Dışında Özel Spor Psikoloğu & Fizyoterapist Tut',
          hint: 'Mutluluk ↑↑ · Form ↑↑ · Sadakat ↑ · -€35B',
          effects: { loyalty: 10, happiness: 14, form: 7, valuePct: 0.03, rep: 1.5, trust: 4, cash: -35000 },
          outcome: 'Özel rehabilitasyon programı mucize yarattı! {player} mental olarak tamamen toparlandı.'
        },
        {
          label: 'Kulüp Sağlık Ekibiyle Ortak Dinlenme Planı İste',
          hint: 'Kulüp Güveni ↑ · Mutluluk ↑ · Form hafif ↓',
          effects: { loyalty: 4, happiness: 6, form: -2, valuePct: 0, rep: 1, trust: 9, cash: 0 },
          outcome: '{club} sağlık ekibiyle kurduğun uyumlu iletişim oyuncunun yükünü dengeli biçimde azalttı.'
        },
        {
          label: 'Profesyonellik Uyarısı Yap: "Maç Kaçırma Lüksün Yok"',
          hint: 'Mutluluk ↓↓ · Sadakat ↓ · Değer sabit',
          effects: { loyalty: -8, happiness: -12, form: -3, valuePct: -0.02, rep: -0.5, trust: 3, cash: 0 },
          outcome: 'Baskı ters tepti; {player} kendini yalnız hissetti ve form grafiği geriledi.'
        }
      ]
    },
    {
      id: 'bad_interview',
      category: 'media',
      badge: 'BASINA YANLIŞ DEMEÇ',
      condition: 'any',
      title: '{player} Canlı Yayında Pot Kırdı: "Bu Ligin Hakemleri ve Sistemi Beni Zorluyor"',
      narrative: 'Maç sonrası röportajda sinirlerine hakim olamayan {player} lig yönetimini ve taktik tercihleri eleştirdi. Federasyon disiplin soruşturması açmak üzere.',
      choices: [
        {
          label: 'Hızlı PR Açıklaması: "Sözlerim Yanlış Anlaşıldı"',
          hint: 'İtibar ↑ · Kulüp Güveni ↑ · -€15B',
          effects: { loyalty: 3, happiness: 3, form: 1, valuePct: 0.01, rep: 2, trust: 8, cash: -15000 },
          outcome: 'Kriz iletişimi kusursuz işledi; federasyon sadece sembolik bir uyarıyla dosyayı kapattı.'
        },
        {
          label: 'Cesur Tavrı Destekle & Gündemi Büyüt',
          hint: 'Sadakat ↑↑ · Değer ↑ · Kulüp Güveni ↓↓',
          effects: { loyalty: 10, happiness: 7, form: 2, valuePct: 0.04, rep: -2.5, trust: -13, cash: 0 },
          outcome: 'Sosyal medyada {player} kahraman ilan edildi ama {club} başkanı ve federasyon öfkelendi.'
        },
        {
          label: 'Avukatla Federasyon Savunması Hazırla',
          hint: 'Hukuk Sv.2 · Ceza İptali · İtibar ↑↑ · -€20B',
          requiresLegal: 2,
          effects: { loyalty: 8, happiness: 8, form: 2, valuePct: 0.02, rep: 3, trust: 10, cash: -20000 },
          outcome: 'Avukatın usul hatasından dosyayı düşürttü! Tüm spor basını ajansının hukuki gücünü konuştu.'
        }
      ]
    },
    {
      id: 'family_homesick',
      category: 'family',
      badge: 'AİLE & ADAPTASYON KRİZİ',
      condition: 'any',
      title: '{player} Ailesini Özlüyor: Yeni Şehre Uyum Sağlamakta Zorlanıyor',
      narrative: '{player} son haftalarda tesislerde içine kapandı. Ailesiyle arasındaki mesafe ve şehirdeki yalnızlık antrenman kalitesini düşürüyor.',
      choices: [
        {
          label: 'Ailesini Getir & Özel Konut/Uyum Danışmanı Tut',
          hint: 'Mutluluk ↑↑↑ · Sadakat ↑↑ · Form ↑ · -€30B',
          effects: { loyalty: 13, happiness: 16, form: 5, valuePct: 0.02, rep: 1.5, trust: 6, cash: -30000 },
          outcome: 'Ailesine kavuşan {player} adeta yeniden doğdu! Sana olan bağlılığı zirveye çıktı.'
        },
        {
          label: 'Kulüpten 3 Günlük Özel İzin Kopar',
          hint: 'Mutluluk ↑ · Kulüp Güveni hafif ↓ · Form sabit',
          effects: { loyalty: 6, happiness: 9, form: 1, valuePct: 0, rep: 0.5, trust: -4, cash: 0 },
          outcome: 'Kısa aile ziyareti {player} için moral oldu, teknik ekip geçici yokluğu anlayışla karşıladı.'
        },
        {
          label: 'Kariyerine Odaklanmasını Söyle (Bütçe Harcama)',
          hint: 'Mutluluk ↓↓ · Sadakat ↓↓ · Form ↓',
          effects: { loyalty: -10, happiness: -12, form: -4, valuePct: -0.03, rep: -1, trust: 2, cash: 0 },
          outcome: '{player} seni sadece parayı düşünen bir temsilci olarak görmeye başladı.'
        }
      ]
    },
    {
      id: 'sponsor_clash',
      category: 'sponsor',
      badge: 'SPONSORLUK GERİLİMİ',
      condition: 'any',
      title: 'Krampon Sponsoru Krizi: {player} Rakip Markayla Fotoğraf Paylaştı',
      narrative: 'Kişisel krampon sponsoru sözleşme ihlali gerekçesiyle tazminat talep ediyor. Aynı zamanda {club} kulübünün resmi tedarikçisi de durumdan rahatsız.',
      choices: [
        {
          label: 'Sponsorla Uzlaş & Yeni Reklam Çekimi Sözü Ver',
          hint: 'Nakit +€45B · İtibar ↑ · Mutluluk ↓',
          effects: { loyalty: -2, happiness: -4, form: 0, valuePct: 0.03, rep: 2, trust: 5, cash: 45000 },
          outcome: 'Krizi fırsata çevirdin! Yenilenen kampanya anlaşmasından ajans payı kazandın.'
        },
        {
          label: 'Sponsor Sözleşmesini Feshet & Tazminatı Öde',
          hint: 'Sadakat ↑ · Mutluluk ↑ · -€50B',
          effects: { loyalty: 8, happiness: 7, form: 2, valuePct: 0.01, rep: 0.5, trust: 2, cash: -50000 },
          outcome: '{player} istediği markayı giymekte özgür kaldı ama ajans kasandan ciddi bir tazminat çıktı.'
        },
        {
          label: 'Avukatla Sözleşme Boşluğunu Kullan',
          hint: 'Hukuk Sv.2 · Nakit +€60B · İtibar ↑↑',
          requiresLegal: 2,
          effects: { loyalty: 9, happiness: 6, form: 1, valuePct: 0.04, rep: 3, trust: 6, cash: 60000 },
          outcome: 'Avukatın sosyal medya maddesindeki boşluğu yakalayıp tazminatı iptal ettirdi ve yeni prim kopardı!'
        }
      ]
    },
    {
      id: 'rival_agent_poach',
      category: 'contract',
      badge: 'RAKİP MENAJER AYARTMASI',
      condition: 'any',
      title: 'Avrupa\'nın Dev Ajansı {player} İle Gizli Görüşme Yaptı!',
      narrative: 'Ünlü bir rakip menajerlik şirketi {player} cephesine "Bize geçersen seni 6 ay içinde dev bir kulübe taşırız" vaadinde bulunmuş.',
      choices: [
        {
          label: 'Özel Kariyer Sunumu & Sadakat Primi Öde',
          hint: 'Sadakat ↑↑↑ · Mutluluk ↑ · -€40B',
          effects: { loyalty: 16, happiness: 9, form: 2, valuePct: 0.02, rep: 2, trust: 3, cash: -40000 },
          outcome: 'Uzun vadeli kariyer haritası ve jestin {player} tarafındaki tüm şüpheleri sildi!'
        },
        {
          label: 'Rakip Ajansı FIFA Etik Kuruluna Şikayet Et',
          hint: 'İtibar ↑↑ · Sadakat ↑ · -€15B',
          effects: { loyalty: 6, happiness: 2, form: 0, valuePct: 0, rep: 3, trust: 4, cash: -15000 },
          outcome: 'Sert hukuki hamlen rakip ajansı geri püskürttü ve sektörde saygınlığını artırdı.'
        },
        {
          label: 'Gösterişsiz Kal & Güven Mesajı Ver',
          hint: 'Sadakat hafif ↓ · Maliyet €0',
          effects: { loyalty: -7, happiness: -3, form: 0, valuePct: 0, rep: 0, trust: 0, cash: 0 },
          outcome: '{player} şimdilik kaldı ama rakibin cazip vaatleri aklının bir köşesinde duruyor.'
        }
      ]
    },
    {
      id: 'bench_explosion',
      category: 'locker',
      badge: 'YEDEK KULÜBESİ PATLAMASI',
      condition: 'benched',
      title: '{player} Yedek Kulübesinde Patladı: Yeleğini Yere Fırlattı!',
      narrative: 'Son maçta ısındırılıp oyuna alınmayan {player} sinirle su şişesini tekmeledi. Kameralar her anı kaydetti ve {club} taraftarı ikiye bölündü.',
      choices: [
        {
          label: 'Yönetimle Görüşüp Kiralık/Transfer İzni İste',
          hint: 'Sadakat ↑↑ · Mutluluk ↑ · Kulüp Güveni ↓',
          effects: { loyalty: 10, happiness: 9, form: 2, valuePct: 0.02, rep: 1, trust: -8, cash: 0 },
          outcome: '{player} sesinin duyulduğunu hissedip rahatladı. Kulüp kiralık/satış seçeneklerine daha sıcak bakıyor.'
        },
        {
          label: 'Teknik Direktöre Destek Çık & Oyuncuyu Uyar',
          hint: 'Kulüp Güveni ↑↑ · Sadakat ↓↓ · Mutluluk ↓',
          effects: { loyalty: -11, happiness: -9, form: -1, valuePct: -0.02, rep: 1, trust: 12, cash: 0 },
          outcome: '{club} yönetimi disiplinli duruşundan etkilendi ancak {player} ile aran soğudu.'
        },
        {
          label: 'Özel Bireysel Antrenör Tut & Forma Savaşına Hazırla',
          hint: 'Form ↑↑ · Mutluluk ↑ · Kulüp Güveni ↑ · -€25B',
          effects: { loyalty: 7, happiness: 7, form: 8, valuePct: 0.03, rep: 1.5, trust: 7, cash: -25000 },
          outcome: 'Hırsını sahaya yönlendiren {player} antrenmanların en çalışkan ismi oldu!'
        }
      ]
    },
    {
      id: 'social_media_like',
      category: 'media',
      badge: 'SOSYAL MEDYA KRİZİ',
      condition: 'any',
      title: '{player} Ezeli Rakibin Paylaşımını Yanlışlıkla Beğendi!',
      narrative: 'Bir saniyelik beğeni ekran görüntüsü dakikalar içinde viral oldu. {club} taraftar forumlarında büyük bir tepki dalgası büyüyor.',
      choices: [
        {
          label: 'Esprili Bir Video İle Özür & Taraftar Buluşması',
          hint: 'Mutluluk ↑ · İtibar ↑↑ · Kulüp Güveni ↑ · -€12B',
          effects: { loyalty: 6, happiness: 8, form: 2, valuePct: 0.03, rep: 2.5, trust: 9, cash: -12000 },
          outcome: 'Samimi video taraftarın kalbini kazandı! Linç kampanyası alkışa dönüştü.'
        },
        {
          label: '"Hesap Hacklendi" Açıklaması Yap',
          hint: 'Riskli · Kulüp Güveni sabit · İtibar ↓',
          effects: { loyalty: 2, happiness: 1, form: 0, valuePct: -0.01, rep: -1.5, trust: -3, cash: 0 },
          outcome: 'Kimse tam olarak inanmasa da birkaç gün içinde gündem değişti.'
        },
        {
          label: 'Sosyal Medyayı Ajans Yönetimine Al & Kurallar Koy',
          hint: 'Kulüp Güveni ↑ · Değer ↑ · Sadakat hafif ↓',
          effects: { loyalty: -4, happiness: -3, form: 3, valuePct: 0.02, rep: 1.5, trust: 8, cash: 0 },
          outcome: 'Artık tüm paylaşımlar ajans onayından geçiyor; {club} yönetimi rahat bir nefes aldı.'
        }
      ]
    },
    {
      id: 'tax_audit',
      category: 'scandal',
      badge: 'VERGİ & İMAJ HAKKI DENETİMİ',
      condition: 'any',
      title: 'Maliye Denetimi: {player} İmaj Hakları Gelirlerinde Eksik Beyan Tespit Edildi',
      narrative: 'Vergi dairesi {player} hakkında geçmiş dönem reklam gelirlerinden kaynaklı inceleme başlattı. Konu basına sızarsa piyasa değeri zedelenebilir.',
      choices: [
        {
          label: 'Vergi Farkını Ajans Desteğiyle Sessizce Kapat',
          hint: 'Sadakat ↑↑ · İtibar ↑ · -€65B',
          effects: { loyalty: 13, happiness: 10, form: 2, valuePct: 0.01, rep: 2, trust: 5, cash: -65000 },
          outcome: 'Dosya basına sızmadan kapandı. {player} hayatı boyunca bu iyiliği unutmayacağını söyledi.'
        },
        {
          label: 'Avukatla İtiraz & Uzlaşma Masasına Otur',
          hint: 'Hukuk Sv.2 · Düşük Maliyet -€20B · İtibar ↑↑',
          requiresLegal: 2,
          effects: { loyalty: 10, happiness: 8, form: 1, valuePct: 0.02, rep: 3, trust: 6, cash: -20000 },
          outcome: 'Uzman vergi avukatların cezayı %70 oranında sildirdi ve dosyayı gizli tuttu!'
        },
        {
          label: 'Sorumluluğu Oyuncunun Muhasebecisine Bırak',
          hint: 'Değer ↓ · Mutluluk ↓↓ · Sadakat ↓↓',
          effects: { loyalty: -13, happiness: -12, form: -4, valuePct: -0.05, rep: -2.5, trust: -4, cash: 0 },
          outcome: 'Basına sızan vergi davası {player} için büyük bir moral yıkımı yarattı.'
        }
      ]
    },
    {
      id: 'president_clash',
      category: 'contract',
      badge: 'BAŞKANLA GERİLİM',
      condition: 'any',
      title: '{club} Başkanı Soyunma Odasına İndi, {player} İle Sert Tartıştı!',
      narrative: 'Son haftadaki puan kaybının ardından kulüp başkanı doğrudan {player} performansını hedef aldı. Oyuncu kulüpten hemen ayrılmak istiyor.',
      choices: [
        {
          label: 'Başkanla Özel Diplomatik Görüşme Yap',
          hint: 'Kulüp Güveni ↑↑ · Mutluluk ↑ · İtibar ↑',
          effects: { loyalty: 5, happiness: 6, form: 2, valuePct: 0.01, rep: 2, trust: 13, cash: 0 },
          outcome: 'İki taraf arasındaki buzları erittin; başkan bir sonraki antrenmanda {player} ile tokalaştı.'
        },
        {
          label: 'Başkana Açık Mektup Yayınla & Oyuncunu Savun',
          hint: 'Sadakat ↑↑↑ · Kulüp Güveni ↓↓↓ · Değer ↑',
          effects: { loyalty: 14, happiness: 9, form: 1, valuePct: 0.03, rep: -1, trust: -20, cash: 0 },
          outcome: '{player} için duvar oldun ama {club} kapıları senin ajansına büyük ölçüde kapandı!'
        },
        {
          label: 'Sükunet Çağrısı: "Transfer Penceresini Bekleyelim"',
          hint: 'Sadakat ↑ · Kulüp Güveni hafif ↓ · Form ↑',
          effects: { loyalty: 6, happiness: 3, form: 4, valuePct: 0.02, rep: 1, trust: -4, cash: 0 },
          outcome: 'Stratejik sabır planın tuttu; {player} değerini düşürmemek için sahaya odaklandı.'
        }
      ]
    },
    {
      id: 'late_to_training',
      category: 'locker',
      badge: 'DİSİPLİN SORUNU',
      condition: 'any',
      title: '{player} Üst Üste İki Kez Antrenmana Geç Kaldı',
      narrative: '{club} teknik direktörü seni arayıp "Oyuncun kendini toparlamazsa ilk 11\'den keseceğim" uyarısında bulundu.',
      choices: [
        {
          label: 'Sert Yüzleşme & Günlük Rutin Takibi Başlat',
          hint: 'Form ↑↑ · Kulüp Güveni ↑↑ · Sadakat hafif ↓',
          effects: { loyalty: -4, happiness: -3, form: 7, valuePct: 0.02, rep: 1.5, trust: 11, cash: 0 },
          outcome: 'Net duruşun işe yaradı; {player} bir sonraki hafta tesislerin kapısını ilk açan isim oldu.'
        },
        {
          label: 'Özel Şoför & Kişisel Asistan Sağla',
          hint: 'Mutluluk ↑↑ · Kulüp Güveni ↑ · -€18B',
          effects: { loyalty: 8, happiness: 9, form: 4, valuePct: 0.01, rep: 1, trust: 8, cash: -18000 },
          outcome: 'Lojistik sorunu kökten çözdün; hem oyuncu hem teknik heyet memnun.'
        },
        {
          label: 'Konuyu Küçümse & Hocayı Aşırı Tepkiyle Suçla',
          hint: 'Sadakat ↑ · Kulüp Güveni ↓↓ · Form ↓',
          effects: { loyalty: 5, happiness: 4, form: -5, valuePct: -0.02, rep: -2, trust: -13, cash: 0 },
          outcome: 'Teknik direktörle ipler gerildi, {player} disiplinini daha da kaybetti.'
        }
      ]
    },
    {
      id: 'national_team_snub',
      category: 'media',
      badge: 'MİLLİ TAKIM TEPKİSİ',
      condition: 'any',
      title: '{player} Milli Takım Aday Kadrosuna Çağrılmadı — Büyük Hayal Kırıklığı',
      narrative: 'Aday kadro açıklandığında adını göremeyen {player} büyük bir yıkım yaşıyor ve sosyal medyada milli takım hocasına gönderme yapmak istiyor.',
      choices: [
        {
          label: 'Gönderiyi Engelle & İstatistik Bazlı Pozitif Medya Kampanyası Yap',
          hint: 'Değer ↑↑ · Mutluluk ↑ · İtibar ↑ · -€20B',
          effects: { loyalty: 7, happiness: 9, form: 5, valuePct: 0.05, rep: 2, trust: 5, cash: -20000 },
          outcome: 'Spor kanalları {player} istatistiklerini gündeme taşıdı; bir sonraki kamp için favori oldu!'
        },
        {
          label: 'Hırsını Körüklendir: "Cevabını Ligde Gollerle Ver"',
          hint: 'Form ↑↑ · Mutluluk ↑ · Maliyet €0',
          effects: { loyalty: 5, happiness: 5, form: 7, valuePct: 0.02, rep: 1, trust: 4, cash: 0 },
          outcome: 'Motivasyon konuşman harika çalıştı; {player} antrenmanlarda ekstra şut çalışıyor.'
        },
        {
          label: 'Sert Açıklama Yapmasına İzin Ver',
          hint: 'Sadakat ↑ · İtibar ↓↓ · Değer ↓',
          effects: { loyalty: 4, happiness: -2, form: -3, valuePct: -0.03, rep: -3, trust: -5, cash: 0 },
          outcome: 'Milli takım teknik heyeti açıklamayı hoş karşılamadı ve kapılar uzun süre kapandı.'
        }
      ]
    },
    {
      id: 'luxury_car_crash',
      category: 'scandal',
      badge: 'TRAFİK KAZASI SKANDALI',
      condition: 'any',
      title: '{player} Spor Otomobiliyle Maddi Hasarlı Kaza Yaptı',
      narrative: 'Neyse ki kimse yaralanmadı ancak aracın fotoğrafları haber sitelerine düştü. Sigorta ve kulüp yönetmeliği sebebiyle kriz kapıda.',
      choices: [
        {
          label: 'Hemen Olay Yerine Ekip Gönder & Mağdurun Hasarını Karşıla',
          hint: 'İtibar ↑↑ · Sadakat ↑↑ · -€35B',
          effects: { loyalty: 11, happiness: 8, form: 0, valuePct: 0.01, rep: 2.5, trust: 9, cash: -35000 },
          outcome: 'Hızlı ve sorumlu kriz yönetimin medyada takdir topladı.'
        },
        {
          label: 'Avukatla Sigorta & Basın Sürecini Kontrol Altına Al',
          hint: 'Hukuk Sv.2 · Düşük Hasar · -€15B',
          requiresLegal: 2,
          effects: { loyalty: 9, happiness: 7, form: 1, valuePct: 0.01, rep: 2, trust: 7, cash: -15000 },
          outcome: 'Hukuk ekibin tüm yasal prosedürleri saatler içinde temizledi.'
        },
        {
          label: 'Sessiz Kal & Gündemin Soğumasını Bekle',
          hint: 'Değer ↓ · Kulüp Güveni ↓ · İtibar ↓',
          effects: { loyalty: -5, happiness: -7, form: -3, valuePct: -0.04, rep: -2, trust: -8, cash: 0 },
          outcome: 'Dedikodular abartılarak büyüdü, {player} haftalarca odaklanmakta zorlandı.'
        }
      ]
    },
    {
      id: 'charity_opportunity',
      category: 'sponsor',
      badge: 'SOSYAL SORUMLULUK FIRSATI',
      condition: 'any',
      title: 'Vakıf Daveti: {player} Adına Gençlik Sahası Açılması Teklif Edildi',
      narrative: 'Büyük bir çocuk spor vakfı {player} yüzü olacak bir sosyal sorumluluk projesine sponsorluk yapmanı öneriyor.',
      choices: [
        {
          label: 'Projeyi Üstlen & Büyük Lansman Yap',
          hint: 'İtibar ↑↑↑ · Değer ↑↑ · Mutluluk ↑↑ · -€45B',
          effects: { loyalty: 10, happiness: 12, form: 2, valuePct: 0.06, rep: 4, trust: 10, cash: -45000 },
          outcome: 'Avrupa basını bile projeyi haberleştirdi! Hem {player} hem ajansın marka değeri uçtu.'
        },
        {
          label: '{club} Kulübünü de Projeye Ortak Et',
          hint: 'Kulüp Güveni ↑↑↑ · İtibar ↑↑ · -€20B',
          effects: { loyalty: 6, happiness: 8, form: 1, valuePct: 0.03, rep: 2.5, trust: 16, cash: -20000 },
          outcome: '{club} yönetimiyle harika bir ortaklık kuruldu; kulüp kapıları sana sonuna kadar açıldı!'
        },
        {
          label: 'Yoğun Takvim Gerekçesiyle Nazikçe Reddet',
          hint: 'Nötr · Maliyet €0',
          effects: { loyalty: -1, happiness: -2, form: 1, valuePct: 0, rep: -0.5, trust: 0, cash: 0 },
          outcome: 'Takvim rahat kaldı ama güzel bir imaj fırsatı kaçtı.'
        }
      ]
    },
    {
      id: 'fan_altercation',
      category: 'media',
      badge: 'TARAFTARLA TARTIŞMA',
      condition: 'any',
      title: 'Stadyum Çıkışında Gerilim: {player} Bir Taraftarla Sözlü Tartışmaya Girdi',
      narrative: 'Kötü bir maçın ardından otopark çıkışında hakarete uğrayan {player} arabadan inip taraftara sert karşılık verdi. Görüntüler gündemde.',
      choices: [
        {
          label: 'Taraftarı Tesislere Davet Et & İmzalı Forma Hediye Et',
          hint: 'Kulüp Güveni ↑↑ · İtibar ↑↑ · Mutluluk ↑ · -€8B',
          effects: { loyalty: 5, happiness: 7, form: 2, valuePct: 0.02, rep: 2.5, trust: 11, cash: -8000 },
          outcome: 'Barışma karesi tüm tribünleri yumuşattı! Sonraki maçta {player} alkışlarla karşılandı.'
        },
        {
          label: 'Taraftara Hakaret Davası Aç & Oyuncunun Onurunu Koru',
          hint: 'Sadakat ↑↑ · Kulüp Güveni ↓ · İtibar ↑',
          effects: { loyalty: 12, happiness: 6, form: 1, valuePct: 0, rep: 1, trust: -7, cash: -12000 },
          outcome: '{player} bu desteğinle kendini güvende hissetti, ancak tribünlerin bir kısmı tepkili kaldı.'
        },
        {
          label: 'Oyuncuya Basın Yasağı Koy & Sessiz Kal',
          hint: 'Mutluluk ↓ · Form ↓ · Kulüp Güveni hafif ↓',
          effects: { loyalty: -4, happiness: -7, form: -3, valuePct: -0.02, rep: -1, trust: -4, cash: 0 },
          outcome: 'Gerginlik bir süre daha stadyum atmosferini olumsuz etkiledi.'
        }
      ]
    },
    {
      id: 'diet_fitness_issue',
      category: 'injury',
      badge: 'BESLENME & KONDİSYON KRİZİ',
      condition: 'any',
      title: '{club} Kondisyoneri Rapor Verdi: {player} Vücut Yağ Oranı Sınırın Üstünde',
      narrative: 'Kulüp performans departmanı {player} beslenme düzeninin bozulduğunu ve acil müdahale edilmezse ilk 11 temposunu kaybedeceğini bildirdi.',
      choices: [
        {
          label: 'Özel Şef & Spor Diyetisyeni Kirala',
          hint: 'Form ↑↑↑ · Mutluluk ↑ · Kulüp Güveni ↑↑ · -€28B',
          effects: { loyalty: 9, happiness: 8, form: 9, valuePct: 0.03, rep: 1.5, trust: 10, cash: -28000 },
          outcome: '3 haftada inanılmaz bir fiziksel dönüşüm! {club} hocası ajansını örnek gösterdi.'
        },
        {
          label: 'Sıkı Diyet Programı Zorunlu Tut (Cezalı)',
          hint: 'Form ↑↑ · Mutluluk ↓↓ · Sadakat ↓',
          effects: { loyalty: -7, happiness: -9, form: 6, valuePct: 0.01, rep: 0.5, trust: 6, cash: 0 },
          outcome: 'Fiziksel değerler hızla toparlandı fakat {player} sert yönteminden pek hoşlanmadı.'
        },
        {
          label: 'Kulüp Raporunu Önemseme',
          hint: 'Form ↓↓ · Kulüp Güveni ↓↓ · Değer ↓',
          effects: { loyalty: 2, happiness: 2, form: -8, valuePct: -0.04, rep: -1.5, trust: -11, cash: 0 },
          outcome: '{player} sahada ağırlaştı ve kondisyon kaybı doğrudan maç reytinglerine yansıdı.'
        }
      ]
    },
    {
      id: 'rumor_leak',
      category: 'contract',
      badge: 'TRANSFER DEDİKODUSU',
      condition: 'any',
      title: 'Yabancı Basın İddiası: "{player} Sezon Sonu İçin Gizli Protokol İmzaladı!"',
      narrative: 'Asılsız bir transfer haberi manşetlere taşındı. {club} taraftarı oyuncuya ıslıkla tepki göstermeye hazırlanıyor.',
      choices: [
        {
          label: 'Ortak Bildiriyle Haberi Sertçe Yalanla',
          hint: 'Kulüp Güveni ↑↑ · Mutluluk ↑ · İtibar ↑',
          effects: { loyalty: 5, happiness: 6, form: 2, valuePct: 0.01, rep: 1.5, trust: 12, cash: 0 },
          outcome: 'Net yalanlama tribünleri sakinleştirdi ve {club} yönetiminin güvenini tazeledi.'
        },
        {
          label: 'Belirsiz Konuş & Piyasa Ateşini Canlı Tut',
          hint: 'Değer ↑↑ · Kulüp Güveni ↓↓ · Mutluluk ↓',
          effects: { loyalty: 2, happiness: -4, form: -2, valuePct: 0.06, rep: -1, trust: -14, cash: 0 },
          outcome: 'Avrupa kulüplerinin radarı açıldı ancak {club} yönetimi sana büyük öfke duyuyor.'
        },
        {
          label: 'Gazeteye Tekzip & Tazminat Davası Aç',
          hint: 'Hukuk Sv.2 · Nakit +€30B · İtibar ↑↑ · Güven ↑',
          requiresLegal: 2,
          effects: { loyalty: 8, happiness: 8, form: 2, valuePct: 0.02, rep: 3, trust: 11, cash: 30000 },
          outcome: 'Avukatların yalan haberi yapan yayın organından tazminat ve özür metni kopardı!'
        }
      ]
    },
    {
      id: 'betting_ad_offer',
      category: 'sponsor',
      badge: 'ETİK & REKLAM KRİZİ',
      condition: 'any',
      title: 'Yüksek Bütçeli Tartışmalı Reklam Teklifi: €180.000 Peşin!',
      narrative: 'Yurt dışı merkezli tartışmalı bir kripto/bahis markası {player} için tek seferlik dev bir sosyal medya kampanyası önerdi. Lig yönetmeliği gri alanda.',
      choices: [
        {
          label: 'Teklifi Reddet & Temiz Marka İmajını Koru',
          hint: 'İtibar ↑↑ · Kulüp Güveni ↑ · Değer ↑',
          effects: { loyalty: 4, happiness: 3, form: 1, valuePct: 0.03, rep: 3, trust: 8, cash: 0 },
          outcome: 'İlkeli duruşun büyük kurumsal sponsorların dikkatini çekti.'
        },
        {
          label: 'Teklifi Kabul Et & Geliri Bölüş',
          hint: 'Nakit +€140B · İtibar ↓↓↓ · Kulüp Güveni ↓↓',
          effects: { loyalty: 5, happiness: 6, form: -2, valuePct: -0.05, rep: -6, trust: -14, cash: 140000 },
          outcome: 'Kasaya dev bir nakit girdi ama spor kamuoyunda ciddi itibar kaybı yaşandı.'
        },
        {
          label: 'Avukat Onaylı Yasal Sınırda Sadece Yurt Dışı Yayın Anlaşması Yap',
          hint: 'Hukuk Sv.2 · Nakit +€85B · Sıfır Ceza',
          requiresLegal: 2,
          effects: { loyalty: 7, happiness: 6, form: 0, valuePct: 0.01, rep: 0.5, trust: 2, cash: 85000 },
          outcome: 'Avukatın sözleşmeyi lig kurallarına tam uyumlu hale getirdi; sorunsuz gelir elde edildi!'
        }
      ]
    },
    {
      id: 'captaincy_dispute',
      category: 'locker',
      badge: 'KAPTANLIK KRİZİ',
      condition: 'any',
      title: 'Soyunma Odasında Kaptanlık Tartışması: {player} Liderlik İstiyor',
      narrative: '{club} takımında yeni kaptan seçimi yapılırken {player} pazubandının kendisine verilmemesine içerledi.',
      choices: [
        {
          label: 'Oyuncuyu Liderlik Koçluğuna Yönlendir & Sabır İste',
          hint: 'Mutluluk ↑ · Form ↑ · Kulüp Güveni ↑ · -€15B',
          effects: { loyalty: 7, happiness: 7, form: 4, valuePct: 0.02, rep: 1.5, trust: 8, cash: -15000 },
          outcome: '{player} olgun tavrıyla soyunma odasının doğal liderlerinden biri haline geldi.'
        },
        {
          label: 'Teknik Direktöre Kaptanlık İçin Lobi Yap',
          hint: 'Sadakat ↑↑ · Kulüp Güveni ↓',
          effects: { loyalty: 9, happiness: 5, form: 0, valuePct: 0.01, rep: -0.5, trust: -9, cash: 0 },
          outcome: '{player} çabandan etkilendi ama teknik heyet dışarıdan müdahaleden hoşlanmadı.'
        },
        {
          label: 'Kaptanlık Yerine Performans Primi İste',
          hint: 'Kulüp Güveni ↑ · Sadakat hafif ↓ · Değer ↑',
          effects: { loyalty: -2, happiness: 3, form: 3, valuePct: 0.02, rep: 1, trust: 5, cash: 0 },
          outcome: 'Pragmatik çözüm işe yaradı; {player} gol ve asist bonuslarına odaklandı.'
        }
      ]
    },
    {
      id: 'image_rights_dispute',
      category: 'contract',
      badge: 'İMAJ HAKKI ANLAŞMAZLIĞI',
      condition: 'any',
      title: '{club}, {player} Fotoğrafını İzinsiz Ürün Satışında Kullandı',
      narrative: 'Kulübün mağaza kampanyasında {player} görseli kişisel imaj hakkı sözleşmesi kapsamı dışında basılmış.',
      choices: [
        {
          label: 'Kulüple Dostane Paylaşım Anlaşması Yap',
          hint: 'Nakit +€40B · Kulüp Güveni ↑↑ · Sadakat ↑',
          effects: { loyalty: 6, happiness: 6, form: 0, valuePct: 0.02, rep: 1.5, trust: 10, cash: 40000 },
          outcome: 'Hem kulüp hem oyuncu kazandı; forma satışlarından ek telif payı bağlandı!'
        },
        {
          label: 'Avukatla İhtarname Çek & Tam Telif Tazminatı Al',
          hint: 'Hukuk Sv.2 · Nakit +€95B · Sadakat ↑↑ · Güven ↓',
          requiresLegal: 2,
          effects: { loyalty: 11, happiness: 8, form: 0, valuePct: 0.02, rep: 2, trust: -8, cash: 95000 },
          outcome: 'Sert hukuki ihtar sonrası kulüp tam telif bedelini ajans hesabına yatırdı!'
        },
        {
          label: 'İyi Niyet Göstergesi Olarak Görmezden Gel',
          hint: 'Kulüp Güveni ↑↑ · Sadakat ↓↓',
          effects: { loyalty: -9, happiness: -6, form: 0, valuePct: 0, rep: -0.5, trust: 11, cash: 0 },
          outcome: '{club} yönetimi bu jeste sevindi ancak {player} haklarını korumadığını düşündü.'
        }
      ]
    },
    {
      id: 'documentary_offer',
      category: 'media',
      badge: 'BELGESEL & MEDYA TEKLİFİ',
      condition: 'any',
      title: 'Dijital Yayın Platformu {player} İçin Mini Belgesel Çekmek İstiyor',
      narrative: 'Küresel bir yayın platformu sezon boyunca {player} hayatını takip etmek için teklif sundu. {club} teknik ekibi konsantrasyon kaybından endişeli.',
      choices: [
        {
          label: 'Kulüp Onayıyla Sınırlı Çekim Anlaşması İmzala',
          hint: 'Nakit +€55B · Değer ↑↑ · İtibar ↑↑ · Güven ↑',
          effects: { loyalty: 8, happiness: 9, form: 1, valuePct: 0.05, rep: 3, trust: 6, cash: 55000 },
          outcome: 'Dengeli çekim takvimi harika sonuç verdi; {player} uluslararası bilinirlik kazandı!'
        },
        {
          label: 'Tam Erişim Ver & Maksimum Telif Al',
          hint: 'Nakit +€110B · Form ↓ · Kulüp Güveni ↓↓',
          effects: { loyalty: 6, happiness: 7, form: -5, valuePct: 0.04, rep: 1, trust: -12, cash: 110000 },
          outcome: 'Yüksek telif geldi ama kameralar soyunma odasını rahatsız etti.'
        },
        {
          label: 'Sezon Sonuna Ertele: "Önce Futbol"',
          hint: 'Form ↑↑ · Kulüp Güveni ↑↑ · Mutluluk hafif ↓',
          effects: { loyalty: 1, happiness: -3, form: 5, valuePct: 0.01, rep: 1.5, trust: 10, cash: 0 },
          outcome: '{club} teknik heyeti bu profesyonel karara hayran kaldı.'
        }
      ]
    },
    {
      id: 'language_barrier',
      category: 'family',
      badge: 'DİL & İLETİŞİM BARİYERİ',
      condition: 'any',
      title: 'Taktik Toplantılarda İletişim Sorunu: {player} Direktifleri Kaçırıyor',
      narrative: '{club} teknik heyeti, {player} saha içi pozisyon alma hatalarının dil ve iletişim kopukluğundan kaynaklandığını raporladı.',
      choices: [
        {
          label: 'Özel Dil Eğitmeni & Taktik Analist Görevlendir',
          hint: 'Form ↑↑ · Mutluluk ↑↑ · Kulüp Güveni ↑↑ · -€22B',
          effects: { loyalty: 9, happiness: 10, form: 6, valuePct: 0.03, rep: 1.5, trust: 10, cash: -22000 },
          outcome: 'Kısa sürede takım arkadaşlarıyla kurduğu bağ sahadaki pas kalitesine yansıdı!'
        },
        {
          label: 'Takımdan Bir Mentor Oyuncu İle Eşleştir',
          hint: 'Mutluluk ↑ · Kulüp Güveni ↑ · Maliyet €0',
          effects: { loyalty: 4, happiness: 6, form: 3, valuePct: 0.01, rep: 0.5, trust: 6, cash: 0 },
          outcome: 'Tecrübeli takım arkadaşı {player} için büyük bir destek oldu.'
        },
        {
          label: 'Zamana Bırak',
          hint: 'Form ↓ · Mutluluk ↓',
          effects: { loyalty: -4, happiness: -6, form: -4, valuePct: -0.02, rep: -0.5, trust: -4, cash: 0 },
          outcome: 'Uyum süreci uzadı ve {player} kritik maçlarda yedek kalma riskiyle karşılaştı.'
        }
      ]
    },
    {
      id: 'celebration_controversy',
      category: 'media',
      badge: 'GOL SEVİNCİ TARTIŞMASI',
      condition: 'any',
      title: '{player} Rakip Tribüne Yönelik Gol Sevinci Yüzünden PFDK\'ya Sevk Edildi',
      narrative: 'Maçın heyecanıyla rakip taraftarlara dönüp hareket yapan {player} 2 maç ceza alma tehlikesiyle karşı karşıya.',
      choices: [
        {
          label: 'Anında Fair-Play Özrü & Rakip Kulübe Mesaj',
          hint: 'İtibar ↑↑ · Kulüp Güveni ↑ · Ceza hafifler',
          effects: { loyalty: 3, happiness: 3, form: 1, valuePct: 0.01, rep: 2, trust: 8, cash: 0 },
          outcome: 'Fair-play jesti kurulu yumuşattı, dosya sadece para cezasıyla kapandı.'
        },
        {
          label: 'Avukatla Savunma: "Tahrik Vardı, Ceza Haksız"',
          hint: 'Hukuk Sv.2 · Ceza İptali · Sadakat ↑↑ · -€18B',
          requiresLegal: 2,
          effects: { loyalty: 11, happiness: 9, form: 3, valuePct: 0.02, rep: 2.5, trust: 9, cash: -18000 },
          outcome: 'Kamera kayıtlarını delil sunan avukatların sayesinde {player} hiç maç kaçırmadan beraat etti!'
        },
        {
          label: 'Tutkulu Futbolu Savun & Geri Adım Atma',
          hint: 'Sadakat ↑ · Değer ↑ · İtibar ↓↓',
          effects: { loyalty: 7, happiness: 4, form: -2, valuePct: 0.02, rep: -3, trust: -6, cash: 0 },
          outcome: 'Taraftarlar bu asi tavrı sevse de federasyon ve rakip kulüpler tepki gösterdi.'
        }
      ]
    },
    {
      id: 'entourage_problem',
      category: 'family',
      badge: 'YAKIN ÇEVRE KRİZİ',
      condition: 'any',
      title: '{player} Yakın Çevresi Finansal Krizde: Oyuncudan Büyük Borç İstiyorlar',
      narrative: '{player} ailesinden bazı akrabalar riskli bir iş için oyuncudan acil yüksek miktarda para istiyor. Oyuncu baskı altında bunalmış durumda.',
      choices: [
        {
          label: 'Varlık Yönetimi Planı Kur & Oyuncuyu Koruyan Sınır Çiz',
          hint: 'Sadakat ↑↑ · Mutluluk ↑↑ · İtibar ↑ · -€15B',
          effects: { loyalty: 12, happiness: 11, form: 4, valuePct: 0.02, rep: 2, trust: 4, cash: -15000 },
          outcome: 'Profesyonel finansal kalkanın {player} üzerindeki tüm aile baskısını aldı!'
        },
        {
          label: 'Kısmi Destek İçin Kontrollü Bütçe Ayarla',
          hint: 'Mutluluk ↑ · Sadakat ↑ · Maliyet €0',
          effects: { loyalty: 6, happiness: 5, form: 1, valuePct: 0, rep: 0.5, trust: 1, cash: 0 },
          outcome: 'Dengeli bir ödeme planıyla oyuncu hem ailesine destek oldu hem birikimini korudu.'
        },
        {
          label: '"Kişisel İşlerine Karışmam" Diyerek Çekil',
          hint: 'Mutluluk ↓↓ · Form ↓↓ · Sadakat ↓↓',
          effects: { loyalty: -11, happiness: -11, form: -5, valuePct: -0.03, rep: -1.5, trust: 0, cash: 0 },
          outcome: 'Kafası tamamen dağılan {player} üst üste kötü maçlar çıkardı.'
        }
      ]
    },
    {
      id: 'youth_academy_mentor',
      category: 'locker',
      badge: 'AKADEMİ & İTİBAR FIRSATI',
      condition: 'any',
      title: '{club} Altyapı Direktörü, {player} İle Gençlere Söyleşi Yapmak İstiyor',
      narrative: 'Kulüp akademisindeki 16-18 yaş arası genç futbolcular {player} ile antrenman ve motivasyon günü talep ediyor.',
      choices: [
        {
          label: 'Katılımı Organize Et & Medyaya Aç',
          hint: 'Kulüp Güveni ↑↑↑ · İtibar ↑↑ · Mutluluk ↑',
          effects: { loyalty: 6, happiness: 9, form: 2, valuePct: 0.03, rep: 2.5, trust: 14, cash: -5000 },
          outcome: 'Harika görüntüler ortaya çıktı! {club} yönetimi ve akademi gençleri ajansına hayran kaldı.'
        },
        {
          label: 'Kapalı Kapılar Ardında Samimi Buluşma Yap',
          hint: 'Kulüp Güveni ↑↑ · Mutluluk ↑ · Maliyet €0',
          effects: { loyalty: 5, happiness: 7, form: 2, valuePct: 0.01, rep: 1, trust: 10, cash: 0 },
          outcome: 'Gösterişsiz ve içten ziyaret {club} içindeki saygınlığını pekiştirdi.'
        },
        {
          label: 'Dinlenme Günü Olduğu İçin Reddet',
          hint: 'Form hafif ↑ · Kulüp Güveni ↓',
          effects: { loyalty: -1, happiness: -1, form: 2, valuePct: 0, rep: -1, trust: -7, cash: 0 },
          outcome: 'Oyuncu dinlendi fakat kulüp yöneticileri bu soğuk tavrı not etti.'
        }
      ]
    },
    {
      id: 'jersey_throw_incident',
      category: 'scandal',
      badge: 'FORMA KRİZİ',
      condition: 'any',
      title: 'Oyundan Alınan {player} Formasını Yere Bıraktı — Stadyum Ayağa Kalktı!',
      narrative: '65. dakikada oyundan çıkarılmasına sinirlenen {player} doğrudan tünele yürüdü. {club} taraftarları özür bekliyor, yönetim acil toplantı çağırdı.',
      choices: [
        {
          label: 'Samimi Özür Videosu & Takıma Akşam Yemeği Verdir',
          hint: 'Kulüp Güveni ↑↑ · Mutluluk ↑ · -€18B',
          effects: { loyalty: 5, happiness: 6, form: 3, valuePct: 0.01, rep: 2, trust: 12, cash: -18000 },
          outcome: 'İçten özür ve takım yemeği krizi 24 saatte unutturdu!'
        },
        {
          label: 'Oyuncunun Kazanma Hırsını Öv & Hocayı Eleştir',
          hint: 'Sadakat ↑↑ · Kulüp Güveni ↓↓↓ · İtibar ↓',
          effects: { loyalty: 11, happiness: 5, form: -1, valuePct: -0.02, rep: -2, trust: -16, cash: 0 },
          outcome: '{player} memnun oldu ama {club} cephesinde ipler tamamen gerildi.'
        },
        {
          label: 'Hukuk & PR Birlikte Kriz Yönetimi Uygula',
          hint: 'Hukuk Sv.2 · Minimum Hasar · İtibar ↑↑ · -€22B',
          requiresLegal: 2,
          effects: { loyalty: 8, happiness: 8, form: 2, valuePct: 0.02, rep: 2.5, trust: 10, cash: -22000 },
          outcome: 'Profesyonel kriz protokolü sayesinde sözleşme cezası iptal edildi ve ortam hızla yumuşadı.'
        }
      ]
    }
  ];
})(window);
