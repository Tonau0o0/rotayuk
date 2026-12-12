# RotaYük – Geliştirici & QA Ekibi Çalışma Yönergesi (Claude Code için)

Bu dosya, bu depoda çalışan Claude Code oturumunun **tek doğruluk kaynağıdır**. Her oturumda baştan sona oku.

## 0. Bağlam

- Ders: Yazılım Doğrulama ve Geçerleme (2026–2027 Güz), Doç. Dr. Serap ERGÜN. Final teslimi **12.12.2026**, sunum 17.12.2026.
- Biz **geliştirici + QA ekibiyiz**. İsterler işveren ekibinden geldi: `01_Requirements/` (Project_Vision, SRS, User_Stories, Use_Case_Specs, Requirements_Review). **SRS v1.0 bağlayıcıdır**; çelişkide SRS > User Stories > Use Case.
- Ekip: Tunahan Karabulut (2212721024, GitHub: `Tonau0o0`) ve Eray Selçuk ERNA (2212729006, GitHub: `Foq-XIII`).
- Ders yönergesinin istediği her şey Bölüm 9'daki teslim listesindedir. Puanın çoğu **dokümanlardan ve kanıttan** gelir; çok ekran yapmak amaç değil.
- Kullanıcı uyuyor. Onay bekleyerek durma; bu dosyadaki kararlarla ilerle. Karar vermen gereken yeni bir belirsizlikte en makul seçeneği seç, `DURUM.md`'ye ve STP'deki varsayımlar tablosuna yaz, devam et.

## 1. Dürüstlük ve süreç kuralları (KESİN)

1. **Uydurma test sonucu, sahte ekran görüntüsü, sahte hata kaydı veya sahte inceleme YOK.** Bir test çalıştırılmadıysa `Not Run`, ortam yüzünden yapılamadıysa `Blocked` + gerekçe. Fail'ler gizlenmez; Issue açılır.
2. **Commit sırası:** önce `01_Requirements` (zaten hazır), sonra `02_Test_Planning` (STP + test tasarımları), **ondan sonra** uygulama kodu. Test planı kod commit'inden önce push edilmiş olmalı.
3. **Önceki prototip beyanı:** Uygulama, isterler gelmeden önce aynı alanda (lojistik kapasite paylaşımı) geliştirilmiş "BoşKapasite" prototipinden türetilecek. Bu, STP'de ("Başlangıç durumu"), commit mesajında ve AI_Usage_Declaration'da açıkça yazılır.
4. Her commit mesajının sonuna şu satırı ekle:
   `Co-Authored-By: Claude <noreply@anthropic.com>`
5. Commit'ler kullanıcının git kimliğiyle atılır (repo'da `git config user.name/user.email` ayarlı değilse `user.name "Tunahan Karabulut"` ayarla; e-postayı `git config --global user.email`'den al, yoksa GitHub noreply: `Tonau0o0@users.noreply.github.com`).
6. `.env`, parola, token, gerçek kişisel veri **asla** commit edilmez. `.env.example` commit edilir.
7. **Kod incelemesini (Code Review) ve UAT'ı insanlar yapar.** Takım arkadaşı adına yorum/onay yazma, UAT sonucu uydurma. Bunlar için şablon hazırla ve `DURUM.md`'deki "İnsan yapacak" listesine ekle.
8. PR'ları **kendin merge etme**; açık bırak (takım arkadaşı inceleyecek). Ancak çalışmayı bloklamamak için branch üzerinde ilerlemeye devam et. `v1.0`/`v1.1` etiketlerini merge sonrası kullanıcı atar; komutları `DURUM.md`'ye yaz.
9. Repo dışındaki hiçbir dosyayı silme/değiştirme. Kaynak prototip klasörüne (`C:\Users\tunah\Desktop\Lojistik Optimizasyon Sistemi`) **sadece oku**.
10. Bellek kısıtlı bir bilgisayar: ağır işleri (build, test, k6) sırayla çalıştır, paralel değil. `next dev` yerine ölçümler için `next build && next start` kullan. Başlattığın arka plan süreçlerini iş bitince durdur.

## 2. Git iş akışı

| Adım | Dal | Commit mesajı |
|---|---|---|
| F0 | main | `docs(01): işveren gereksinim dokümanları v1.0 ve proje dizin yapısı eklendi` |
| F1 | main | `docs(02): STP v1.0, risk analizi ve gereksinim tabanlı test tasarımları` |
| F2 | main | `chore(03): önceki BoşKapasite prototipi başlangıç iskeleti olarak eklendi` |
| F3+ | `feature/rotayuk-core` | Küçük, anlamlı commit'ler (`feat(fr-07): ...`, `test(br-02): ...`) |
| F7 | `fix/<bug-id>` veya `cr/<cr-id>` | v1.1 değişiklikleri |

- `gh` CLI giriş yapılmışsa (`gh auth status`): PR'ları `gh pr create`, hataları `gh issue create` ile aç. Değilse branch'i push et ve `DURUM.md`'ye "PR açılacak" yaz.
- Issue etiketleri: `bug`, `severity:critical|high|medium|low`, `priority:P1..P4`, `status:*` gerekirse. Issue gövdesi Bölüm 8.4'teki alanları içerir.

## 3. Uygulama: kaynak, kopyalama, ortam

- Kaynak: `C:\Users\tunah\Desktop\Lojistik Optimizasyon Sistemi` (Next.js 16, Prisma 7, PostgreSQL, Auth.js v5, Zod 4, Tailwind/shadcn, Vitest).
- `03_Application/` içine kopyala; **hariç tut:** `node_modules`, `.next`, `.pgdata`, `uploads`, `.env`, `.serena`, `tsconfig.tsbuildinfo`, `src/generated`. Kopyadan sonra `npm install`.
- Yerel DB: `embedded-postgres` (`npm run db:local`). Eski projeyle çakışmasın diye **port 5433** ve veri dizini `03_Application/.pgdata` kullan; `.env` içindeki `DATABASE_URL`'i buna göre ayarla. Eski prototipin DB'si çalışıyorsa ona dokunma.
- Eski prototipteki SRS dışı modülleri **kaldır** (kapsam ölçümünü bozmasınlar): m³ hacim kapasitesi, araç fotoğrafları (VehiclePhoto, sharp, uploads), araç müsaitlik kayıtları (VehicleBlock), taşıyıcı profil sayfası ekstraları, eşleşme skoru (yerine FR-05 filtreleri). Prototip `CLAUDE.md`'si 03_Application'a kopyalanırsa sil ya da `docs/prototype-notes.md` olarak taşı; bu dosya (kökteki) geçerlidir.

## 4. Kapsam: SRS → tasarım kararları

### 4.1 Roller (FR-01, NFR-03)
SHIPPER (Yük Sahibi), CARRIER (Taşıyıcı/Şoför), ADMIN. Kayıt: e-posta + parola (≥8 karakter, en az 1 harf ve 1 rakam). ADMIN kendini kaydedemez; seed ile gelir (A-07). Parola bcrypt. Her API'de sunucu tarafı rol kontrolü; yetkisiz → 401 (oturum yok) / 403 (rol/sahiplik yok).

### 4.2 Araç (FR-02)
Alanlar: plaka (TR formatı, il kodu 01–81: `^(0[1-9]|[1-7][0-9]|8[01]) ?[A-Z]{1,3} ?\d{2,5}$`), kasa tipi `FRIGORIFIK | TENTELI | DAMPERLI | ADR | ACIK`, azami tonaj 1–40 (0,1 hassasiyet), soğutma aralığı min/max °C (sadece FRIGORIFIK'te zorunlu; −25 ≤ min ≤ max ≤ +15), SRC/K1 belge no (5–20 harf/rakam), doğrulama durumu `PENDING | VERIFIED | REJECTED` (ADMIN değiştirir). Doğrulanmamış araç ilanda "Doğrulanmamış" rozetiyle görünür; teklif ve eşleşmede kullanılamaz (A-08, CR-02).

### 4.3 İlanlar (FR-03, FR-04)
- **Yük ilanı (LoadListing)** – yük sahibi: çıkış/varış ili, yük türü, ağırlık 1–40 ton, yükleme tarihi-saati (gelecekte), şartlar: `requiredBodyType?`, `requiresColdChain` (+ istenen sıcaklık −25..+15), `requiresAdr`. Hem soğuk zincir hem ADR isteyen ilan reddedilir (tek kasa tipi; A-05).
- **Boş araç ilanı (VehicleListing)** – taşıyıcı: kayıtlı aracı seçer, çıkış/varış ili, müsait tarih aralığı (başlangıç gelecekte, bitiş ≥ başlangıç). Aracın kasa tipi/tonaj/soğutma bilgisi ilanda otomatik gösterilir.
- Taslak kaydetme (UC-01 A1): yük ilanında `TASLAK` ön durumu; yayınlanınca `ILAN_ACIK`.

### 4.4 Teklif/talep ve eşleşme (FR-06, BR-02, UC-02)
- `Offer` tablosu: yön `CARRIER_OFFER` (taşıyıcı → yük ilanı, aracıyla) veya `SHIPPER_REQUEST` (yük sahibi → boş araç ilanı, kendi açık yük ilanlarından birini seçerek). Durum `PENDING | ACCEPTED | REJECTED | WITHDRAWN`.
- **BR-02 uyumluluk** saf fonksiyon (`checkCompatibility(load, vehicle)`), teklif oluştururken **ve** kabul ederken sunucuda çalışır; ret gerekçesi kod + Türkçe mesaj (`TONNAGE_EXCEEDED`, `COLD_CHAIN_REQUIRED`, `TEMPERATURE_OUT_OF_RANGE`, `ADR_REQUIRED`, `BODY_TYPE_MISMATCH`). HTTP 422.
- Kabul eden: karşı taraf (taşıyıcı teklifini yük sahibi, yük sahibi talebini taşıyıcı onaylar). Kabulde: ilan `ESLESTI`, diğer bekleyen teklifler otomatik `REJECTED`, **6 haneli teslim kodu** üretilir (crypto ile, `^\d{6}$`). Kod yalnızca yük sahibinin DTO'sunda bulunur; taşıyıcı DTO'larında asla yok.
- Eşzamanlılık: kabul işlemi tek transaction + satır kilidi; aynı ilana iki kabul olamaz.

### 4.5 Durum makinesi (BR-03, Şekil 1) – saf fonksiyon + tam tablo testi
Durumlar: `ILAN_ACIK, TEKLIF_BEKLIYOR, ESLESTI, YOLDA, TESLIM_EDILDI, TAMAMLANDI, IPTAL_EDILDI` (+ yük ilanı için `TASLAK`).

| Kaynak | Olay | Hedef | Kim / koşul |
|---|---|---|---|
| TASLAK | yayınla | ILAN_ACIK | yük sahibi |
| ILAN_ACIK | teklif/talep geldi | TEKLIF_BEKLIYOR | sistem |
| TEKLIF_BEKLIYOR | bekleyen teklif kalmadı (ret/geri çekme) | ILAN_ACIK | sistem (UC-02 E2) |
| TEKLIF_BEKLIYOR | teklif kabul | ESLESTI | karşı taraf; BR-02 geçmeli; kod üretilir |
| ESLESTI | yola çık | YOLDA | taşıyıcı |
| YOLDA | doğru teslim kodu | TESLIM_EDILDI | taşıyıcı kodu girer |
| YOLDA | yanlış kod | YOLDA | hata; 5 yanlış denemede kod kilitlenir, yük sahibine bildirim (Error Guessing) |
| TESLIM_EDILDI | iki taraf da puanladı **veya** teslimden 7 gün geçti | TAMAMLANDI | sistem (A-01) |
| ILAN_ACIK / TEKLIF_BEKLIYOR | ilan iptali | IPTAL_EDILDI | yük sahibi |
| ESLESTI | iptal, yüklemeye ≥ 2 saat | IPTAL_EDILDI | taraflar (BR-04) |
| ESLESTI | iptal, yüklemeye < 2 saat | IPTAL_EDILDI | yalnız ADMIN (acil) |
| YOLDA | acil iptal | IPTAL_EDILDI | yalnız ADMIN |
Tablo dışı tüm geçişler `INVALID_TRANSITION` (409). TAMAMLANDI ve IPTAL_EDILDI son durumdur.

### 4.6 BR-04 iptal karar tablosu
| Kural | Durum | Kalan süre | Aktör | Sonuç |
|---|---|---|---|---|
| R1 | TEKLIF_BEKLIYOR (teklif) | – | teklif sahibi | geri çekilebilir (A-06) |
| R2 | ESLESTI | ≥ 2 sa | taraf | iptal |
| R3 | ESLESTI | < 2 sa | taraf | ret (409) |
| R4 | ESLESTI | < 2 sa | ADMIN | iptal |
| R5 | YOLDA | – | taraf | ret (409) |
| R6 | YOLDA | – | ADMIN | iptal |
| R7 | TESLIM_EDILDI / TAMAMLANDI / IPTAL_EDILDI | – | herkes | ret |
Tam 2 saat (120 dk) **izinli** (≥).

### 4.7 Akıllı rota (FR-07, BR-01, NFR-02, UC-03)
- Girdi: başlangıç, varış (il veya koordinat), mola aralığı saat (1,0–4,5; 0,1 hassasiyet; dışı → 400 + "geçerli aralık 1,0–4,5 saat").
- `RoutingProvider` arayüzü: `OsrmProvider` (`https://router.project-osrm.org`, 5 sn timeout; **yük testinde kullanma** – kamuya açık demo sunucusu) ve `FallbackProvider` (haversine × 1,25 yol katsayısı, ortalama 70 km/sa, düz çizgi polyline'ı). OSRM hata/timeout → Fallback + bilgi notu.
- Algoritma (saf fonksiyon `planBreaks(route, intervalH, stops)`): kümülatif sürüş süresinde her `k × interval` noktasında, o noktaya ≤ 15 km olan en yakın konaklama noktası seçilir; yoksa en yakın tesis "15 km dışında" uyarısıyla önerilir (UC-03 E2). Her mola ≥ 45 dk; toplam süreye eklenir. Varış mola noktasından önce gelirse mola eklenmez.
- Konaklama noktaları: 500 adet **sentetik test verisi** (deterministik seed; ana koridorlarda il merkezleri arasındaki doğrular üzerinde ±5 km sapmayla), `source = SYNTHETIC` olarak işaretli. README ve STP'de belirtilir.
- Harita: Leaflet + react-leaflet, OpenStreetMap karoları.

### 4.8 Radar/çevirme (FR-08, NFR-05, US-06)
- `RadarProvider`: `ExternalRadarProvider` (`RADAR_API_URL`; geliştirme/testte depo içi sahte servis `/api/mock/radar?delayMs=&status=`), **5 sn timeout** (AbortController). Timeout / 5xx / ağ hatası → `CommunityRadarProvider` (DB `RadarPoint`, `source=COMMUNITY`, yalnız `VERIFIED` olanlar) + uyarı metni **birebir**: `Canlı trafik verisi geçici olarak alınamadı, yerel veriler gösteriliyor`.
- Harici servis çalışırken de `VERIFIED` topluluk noktaları harici veriye eklenir (BUG-05).
- Rotaya ≤ 1 km olan noktalar işaretlenir. 2 km uyarısı saf fonksiyon `nearbyAlerts(position, points, 2.0)`; ≤ 2,0 km → uyarı.
- Taşıyıcı topluluk radar bildirimi gönderebilir (`PENDING`); ADMIN doğrular/reddeder (Vision: yönetici denetimi).

### 4.9 Canlı konum (FR-09, BR-06, NFR-04)
- `LocationPing(shipmentId, lat, lng, recordedAt)`. Taşıyıcı istemcisi YOLDA iken 30 sn'de bir gönderir (tarayıcı geolocation; demo/test için **simülasyon modu**: rota üzerinde ilerler).
- POST: sadece ilgili taşıyıcı ve durum YOLDA (aksi 403/409); koordinat doğrulama (lat −90..90, lng −180..180 → 400).
- GET: sadece durum YOLDA **ve** istek yapan ilgili yük sahibi → 200; diğer tüm durumlarda 403; oturum yoksa 401. İstemci 30 sn'de bir sorgular, 403 alınca durur (teslim sonrası yayın ≤ 60 sn'de durur).

### 4.10 Puanlama (FR-11, BR-05, UC-05) – **iki yönlü**
Sadece TESLIM_EDILDI (veya A-01 gereği TAMAMLANDI) durumunda, sevkiyatın iki tarafı karşı tarafı 1–5 tam sayı + ≤ 500 karakter yorumla **bir kez** puanlar. Mükerrer/erken → 409; aralık dışı → 400. Ortalama aynı transaction'da güncellenir. Kendini puanlama yasak.

### 4.11 Gecikme bildirimi (FR-12)
YOLDA iken taşıyıcı: neden `ARIZA | KAZA | HAVA_MUHALEFETI`, süre 15–1440 dk. Yük sahibine zaman damgalı bildirim. Diğer durumlarda 409.

### 4.12 Filtreleme (FR-05, NFR-01)
Hem yük hem boş araç ilanları: çıkış ili, varış ili, kasa tipi/özellik (soğuk zincir, ADR), tonaj aralığı (min ≤ max, 1–40), tarih aralığı, minimum puan 1–5 (ilan sahibinin puanı). Tekli veya birleşik. Sonuç yoksa: "Kriterlerinize uygun ilan bulunamadı" + filtre temizle (AC-03-2). Gerekli indeksleri ekle.

### 4.13 Hata yönetimi (SRS Bölüm 7)
Standart JSON: `{ "error": { "code", "message", "fields"? } }`. Doğrulama 400, yetki 401/403, bulunamadı 404, iş kuralı 409/422. Beklenmeyen hata 500, **stack trace yok**, sunucu log'u var. Doğrulama istemci + sunucu (Zod).

### 4.14 Admin (Vision)
Araç/belge doğrulama, acil iptal, topluluk radar bildirimi denetimi, kullanıcı pasifleştirme.

### 4.15 Seed
Admin, 3 taşıyıcı (doğrulanmış araçlar: frigorifik 24 t, tenteli 18 t, ADR 20 t, damperli 30 t), 3 yük sahibi, örnek ilanlar (Isparta→İstanbul frigorifik dahil, AC-03-1 için), puanlar, 500 konaklama noktası, ~60 topluluk radar noktası. Ayrı script: **1000 ilanlık performans verisi** (`npm run seed:perf`). Tüm demo şifreleri README'de.

## 5. Varsayımlar (STP'ye tablo olarak gir; işverene soruldu, cevap gelirse güncellenecek)

| ID | Konu | Varsayım |
|---|---|---|
| A-01 | FR-11 ↔ BR-05 çelişkisi (ilk puanda TAMAMLANDI olursa ikinci taraf puanlayamaz) | İki taraf da puanlayınca veya teslimden 7 gün sonra TAMAMLANDI; puanlama TESLIM_EDILDI ve TAMAMLANDI'da açık |
| A-02 | UC-04 "doğrudan sistemden onaylar" ↔ FR-10 | Teslim her zaman 6 haneli kodla |
| A-03 | FR-08 gerçek radar API'si yok | Harici servis arayüzü + test ortamında sahte servis + topluluk yedek katmanı |
| A-04 | FR-07 konaklama verisi kaynağı yok | 500 sentetik nokta + OSRM, yedek haversine |
| A-05 | ADR hem kasa tipi hem şart | Kasa tipi listesi SRS'teki gibi; ADR şartlı yük ↔ ADR kasa; soğuk zincir+ADR birlikte istenemez |
| A-06 | BR-04 TEKLIF_BEKLIYOR iptali tanımsız | Teklif kabul edilene kadar geri çekilebilir |
| A-07 | Admin kaydı | Admin kendini kaydedemez; seed |
| A-08 | Doğrulanmamış araç | İşveren kararı (CR-02): kaydedilir ve "Doğrulanmamış" rozetiyle ilan edilir; teklif ve kabulde 422 |
| A-11 | Aynı aracın çakışan sevkiyatları | İşveren kararı (CR-02): araç ESLESTI/YOLDA başka sevkiyattayken yeni teklifi kabul edilemez (409) |
| A-12 | Konum 401/403 | Oturumsuz 401, oturumlu yetkisiz 403 |
| A-09 | Frigorifik sıcaklık uyumu | İstenen sıcaklık aracın soğutma aralığında olmalı |
| A-10 | NFR-02 ölçümü | Kamu OSRM demo sunucusuna yük testi yapılmaz; yük testi Fallback/sahte sağlayıcıyla, gerçek OSRM ile tekil ölçüm ayrıca raporlanır |

## 6. Test stratejisi ve tasarım

### 6.1 Seviyeler ve hedefler (ders hedefleri)
Unit ≥ 15 otomatik, Integration ≥ 6, System ≥ 8 fonksiyonel, UAT 5 bağımsız senaryo (karşı grup), Regression ≥ 5 yeniden yürütme. Statement ≥ %80, Branch ≥ %70 (`@vitest/coverage-v8`; **v8 statement değil satır/branch verir – raporda kapsam türünü doğru adlandır**; `istanbul` sağlayıcısı statement verir, mümkünse onu kullan). Gereksinim kapsamı %100 (FR + NFR). Kapsam yalnız `03_Application/src` (üretilen Prisma istemcisi, `components/ui` (shadcn), tip dosyaları hariç – gerekçesi raporda).

### 6.2 Araçlar
Vitest (unit/integration, gerçek PostgreSQL), Playwright (system/E2E), k6 (performans; `winget install k6` dene, olmazsa Blocked + gerekçe), ESLint + `eslint-plugin-sonarjs` (karmaşıklık, code smell), `jscpd` (tekrar), `cloc` veya `npx sloc` (LOC), `npm audit` (güvenlik), GitHub Actions (CI).

### 6.3 Zorunlu kara kutu teknikleri (STP'de tablolarla)
- **EP:** parola (geçerli: harf+rakam ≥8; geçersiz: sadece harf, sadece rakam, <8), plaka (geçerli/il kodu 00, 82/biçim hatalı/boş), kasa tipi × şart.
- **BVA:** tonaj 0 / 1 / 2 / 39 / 40 / 41; araç kapasitesi 22 t için yük 21,9 / 22,0 / 22,1; soğutma −26 / −25 / −24 / 14 / 15 / 16; mola 0,9 / 1,0 / 1,1 / 4,4 / 4,5 / 4,6; konaklama mesafesi 14,9 / 15,0 / 15,1 km; radar 1,9 / 2,0 / 2,1 km; iptal kalan süre 119 / 120 / 121 dk; gecikme 14 / 15 / 16 / 1439 / 1440 / 1441; puan 0 / 1 / 5 / 6 (+3,5); yorum 500 / 501 karakter; koordinat 90 / 90,0001.
- **Karar tablosu:** BR-02 uyumluluk (Bölüm 4.4 kodları), BR-04 iptal (4.6), BR-06 konum erişimi (durum × istekçi).
- **Durum geçişi:** 4.5 tablosu; tüm geçerli geçişler + seçilmiş geçersiz geçişler (ILAN_ACIK→YOLDA, ESLESTI→TESLIM_EDILDI, TESLIM_EDILDI→YOLDA, IPTAL_EDILDI→*, TAMAMLANDI→*).
- **Error guessing:** teslim kodu kaba kuvvet (5 deneme), çift kabul yarışı, XSS yorum alanında, SQLi filtre parametresinde, token'sız istek, başkasının sevkiyat ID'si (IDOR).

### 6.4 Test katalogu (ID'ler sabittir; RTM ve Test_Cases bunları kullanır)
**Unit (TC-U):**
U-01 FR-01 parola uzunluk BVA · U-02 FR-01 parola içerik EP · U-03 FR-02 araç tonaj BVA · U-04 FR-02 soğutma aralığı BVA · U-05 FR-02 plaka EP · U-06 FR-03 yük ağırlığı BVA · U-07 FR-03 yükleme tarihi EP (geçmiş/şimdi/gelecek) · U-08 BR-02 uyumluluk karar tablosu · U-09 BR-02 tonaj sınırı BVA (21,9/22/22,1) · U-10 BR-01 mola aralığı BVA · U-11 FR-07 mola yerleşimi (800 km, 4,0 sa → mola sayısı, her mola ≥ 45 dk) · U-12 FR-07 15 km sınırı BVA + E2 uyarısı · U-13 BR-03 geçerli geçişler · U-14 BR-03 geçersiz geçişler · U-15 FR-10 teslim kodu üretimi/doğrulama (6 hane, 5/7 hane, yanlış, tek kullanım) · U-16 BR-04 iptal karar tablosu + 119/120/121 dk · U-17 BR-05 puan/yorum BVA · U-18 BR-05 puanlama karar tablosu (durum × daha önce puanladı × taraf mı) · U-19 FR-12 gecikme süresi BVA · U-20 FR-08 2 km uyarı BVA · U-21 BR-06 konum erişim karar tablosu · U-22 FR-05 filtre doğrulama (tonaj aralığı, min puan 0/1/5/6) · U-23 FR-09 koordinat doğrulama BVA

**Integration (TC-I) – API + gerçek DB:**
I-01 FR-01/NFR-03 kayıt+giriş, parola bcrypt hash · I-02 FR-03 yük ilanı API 201 / 45 ton → 400 alan hatası · I-03 FR-06 uyumsuz teklif 422, DB'de kayıt yok · I-04 FR-06/FR-10 kabul → ESLESTI, kod yalnız yük sahibinde · I-05 FR-10 yanlış kod → YOLDA kalır; doğru kod → TESLIM_EDILDI; kod tekrar kullanılamaz; 5 yanlışta kilit · I-06 FR-09/BR-06/NFR-04 konum erişim matrisi (sahip 200, başka yük sahibi 403, başka taşıyıcı 403, anonim 401, teslim sonrası 403) · I-07 FR-11/BR-05 erken 409, geçerli 201 + ortalama, mükerrer 409, iki taraf → TAMAMLANDI · I-08 BR-04 iptal 3 sa 200 / 1 sa 409 / admin 1 sa 200 · I-09 NFR-05 radar sahte servis 6 sn gecikme → ≤ 5 sn'de yedek + uyarı; 503 → yedek · I-10 FR-07/NFR-05 rota sağlayıcısı çökünce Fallback ile rota · I-11 FR-12 gecikme bildirimi YOLDA'da bildirim, ESLESTI'de 409 · I-12 FR-06 eşzamanlı iki kabul → yalnız biri ESLESTI · I-13 Bölüm 7 beklenmeyen hata → standart JSON, stack trace yok · I-14 FR-05 birleşik filtre (Isparta→İstanbul, Frigorifik, min puan 4) yalnız uygun ilanlar

**System (TC-S) – Playwright, UI üzerinden; her biri ilgili AC'yi doğrular:**
S-01 US-01 AC-01-1 · S-02 US-01 AC-01-2 · S-03 US-02 AC-02-1/2 · S-04 US-03 AC-03-1/2 · S-05 US-04 AC-04-1/2 · S-06 US-05 AC-05-1/2 · S-07 US-06 AC-06-1/2 · S-08 US-07 AC-07-1/2 · S-09 US-08 AC-08-1/2 · S-10 Admin araç doğrulama + acil iptal

**Fonksiyonel olmayan (TC-N):**
N-01 NFR-01 k6 20 VU, 1000 ilan, 5 dk, p95 ≤ 2000 ms · N-02 NFR-02 k6 10 eşzamanlı rota, 500 nokta, ≤ 1500 km, p95 ≤ 3000 ms (A-10) · N-03 NFR-03 güvenlik: rol/token manipülasyonu, IDOR, SQLi, XSS · N-04 NFR-04 teslim sonrası konum yayınının durma süresi ölçümü · N-05 NFR-06 kullanılabilirlik 3 görev (UAT oturumunda; süre ve hata sayısı formu hazırla) · N-06 Bölüm 7 kalıcı veri (yeniden başlatma sonrası veri korunur)

**UAT (TC-UAT) – karşı grup yürütür, biz senaryoları hazırlarız:** UAT-01 US-01, UAT-02 US-03, UAT-03 US-04, UAT-04 US-05/US-06, UAT-05 US-07/US-08.

**Regression (v1.1):** değişiklikten etkilenen en az 5 mevcut test (ör. U-13, U-14, I-04, I-05, I-06, S-05, S-08) yeniden yürütülür; retest ayrı tabloda.

## 7. Risk tablosu (Risk_Analysis.xlsx; skor = olasılık × etki formülle)
R-01 Takvim (1 gün) 5×5 · R-02 OSRM erişilemezliği/kullanım politikası 3×4 · R-03 Gerçek radar API'si yok 5×3 · R-04 Konum verisine yetkisiz erişim 3×5 · R-05 Eşzamanlı kabulde çift eşleşme 3×4 · R-06 Durum makinesi hatası 3×5 · R-07 BR-02 denetiminin API'den atlanması 2×5 · R-08 Prototipten devralınan SRS dışı kod 4×3 · R-09 Performans ölçüm ortamı farkı 3×3 · R-10 UAT grubunun takvime yetişmemesi 4×4 · R-11 SRS belirsizlikleri 4×3 · R-12 GPS/geolocation olmayan test ortamı 4×2 · R-13 Gizli bilgi sızıntısı 2×5. Skor ≥ 15 Yüksek, 8–14 Orta, < 8 Düşük. Yüksek riskli gereksinimler önce test edilir.

## 8. Doküman üretimi

### 8.1 Biçim
- Kaynak Markdown `docs-src/` altında; PDF'e `npx md-to-pdf` (veya eşdeğer) ile dönüştür, Türkçe karakterler doğru çıksın (DejaVu Sans / sistem fontu). PDF ve kaynak MD birlikte commit edilir.
- XLSX'ler `exceljs` ile bir script'ten (`tools/docs/*.mjs`) üretilir; formüller (risk skoru, özet sayımları, pass rate) **formül** olarak yazılır. Her tabloda başlık satırı dondurulur, Durum sütunlarında açılır liste (Pass/Fail/Blocked/Not Run).

### 8.2 Faz 1 dokümanları (kod commit'inden ÖNCE)
- `02_Test_Planning/Software_Test_Plan.pdf`: amaç, kapsam/kapsam dışı, referanslar (ISO/IEC/IEEE 29119-2/3/4, 29148, 25010, IEEE 1012), **başlangıç durumu (prototip beyanı)**, varsayımlar (Bölüm 5), test seviyeleri ve hedefler, strateji (risk tabanlı), test tasarım teknikleri (Bölüm 6.3 tabloları + durum diyagramı), araçlar ve ortam/sürümler, test verisi yönetimi (sentetik, gerçek kişisel veri yok), takvim (12.12 saat bazlı), roller (Tunahan / Üye 2), risk özeti, giriş/çıkış ve durdurma/yeniden başlama kriterleri (çıkış: tüm gereksinimler test edildi, açık kritik hata yok, yürütülen testlerin ≥ %95'i Pass, kapsam hedefleri; karşılanmazsa kalan risk gerekçelendirilir), hata yönetimi (Issues, severity/priority tanımları, akış New→Assigned→In Progress→Resolved→Retest→Closed/Reopened), teslim çıktıları, sürüm geçmişi.
- `02_Test_Planning/Risk_Analysis.xlsx`
- `02_Test_Planning/Test_Cases.xlsx`: sayfa **Test_Cases** (ID, Req ID, Story/AC, UC, Amaç, Seviye, Teknik, Pozitif/Negatif, Ön koşul, Test verisi, Adımlar, Beklenen sonuç, Otomasyon, Öncelik) + sayfa **Execution_Log** (Test ID, Sürüm, Commit, Tarih, Gerçek sonuç, Durum, Kanıt, Bug ID, Yürüten – v1.0 satırları `Not Run`) + **Özet** (formüllerle Pass/Fail/Blocked/Not Run, pass rate). Aynı testin farklı sürüm sonuçları ayrı satır.
- `02_Test_Planning/Traceability_Matrix.xlsx`: **RTM** (Req ID, Tür, Öncelik, Açıklama, Story/AC, UC, Test ID'leri, Seviye, Sürüm, Sonuç, Bug ID, Retest, Kanıt) – FR-01..12, NFR-01..06, BR-01..06; **Test→Req** ters sayfa; **Özet** (gereksinim kapsamı formülü).
- `02_Test_Planning/Test_Data/`: seed açıklaması, perf veri üreteci açıklaması.

### 8.3 Sonraki dokümanlar (yürütmeden sonra, gerçek çıktılarla)
`04_Static_Verification/Static_Analysis_Report.pdf` (en az 3 metrik, önce/sonra aynı ayarla), `04_Static_Verification/Code_Review_Report.pdf` (**şablon** – PR linkleri, bulgular ve yanıtlar insanlar tarafından doldurulacak), `05_Dynamic_Testing/Unit_Test_Report.pdf`, `Integration_Test_Report.pdf`, `System_Test_Report.pdf` (k6/güvenlik/kullanılabilirlik dahil), `05_Dynamic_Testing/Coverage_Report/` (HTML + özet), `06_Validation/UAT_Report.pdf` (**şablon**: senaryo, AC, GWT, gerçek sonuç, Pass/Fail, geri bildirim, karar – karşı grup dolduracak), `07_Defect_Management/Bug_Report.xlsx` (Issue linkleri), `Change_Request.pdf`, `Regression_Test_Report.pdf`, `08_Final_Assessment/Quality_Metrics_Report.pdf` + `VV_Summary_Report.pdf` (metrikler v1.0/v1.1; payda 0 → N/A; Pass/Fail/Blocked/Not Run sayıları ayrı), `Individual_Contributions.pdf` (**şablon**), `AI_Usage_Declaration.pdf` (Claude sohbeti: gereksinim analizi, plan, CLAUDE.md; Claude Code: kod, test, doküman üretimi; doğrulama yöntemi; prototip beyanı).

### 8.4 Bug kaydı alanları (Issue gövdesi + Bug_Report.xlsx)
Bug ID, ilgili gereksinim/test, başlık, tespit sürümü, ortam, yeniden üretim adımları, beklenen/gerçek, severity, priority, sorumlu, durum, kanıt, kök neden, düzeltme commit'i, düzeltilen sürüm, retest sonucu.

## 9. Fazlar (sırayla; her faz sonunda `DURUM.md`'yi güncelle ve push et)

- **F0** – `01_Requirements` + dizin yapısı commit/push (dosyalar hazır).
- **F1** – Bölüm 8.2 dokümanları → commit/push. **Kod bundan sonra.**
- **F2** – Prototipi 03_Application'a kopyala (Bölüm 3) → `npm install` → çalıştığını doğrula → commit/push.
- **F3** – `feature/rotayuk-core`: Bölüm 4'ü uygula (önce domain saf fonksiyonları + unit testleri, sonra şema/migration, servisler, API, UI). SRS dışı modülleri kaldır. PR-1'i aç (merge etme).
- **F4** – Integration testleri, kapsam raporu, `.github/workflows/ci.yml` (push/PR: lint, typecheck, unit+coverage, Postgres servisiyle integration). Bir başarılı çalışma + `ci-fail-demo` dalında **açıkça etiketlenmiş kontrollü başarısız** çalışma. Statik analiz "önce" ölçümü → düzeltmeler → "sonra" ölçümü.
- **F5** – Playwright system testleri, k6, güvenlik testleri, kalıcılık testi. Execution_Log ve RTM'yi **gerçek** sonuçlarla doldur. Kalan her Fail için Issue (BUG-xx).
- **F6** – 8.3 raporlarının v1.0 sürümleri, README (kurulum, çalıştırma, test komutları, veri hazırlama, araç sürümleri, doküman linkleri, demo hesaplar).
- **F7** – v1.0 sonrası: kendi bulduğumuz hatalardan/iyileştirmeden en az bir **Change Request** (CR-01): gerekçe, etkilenen gereksinim/modül/test, risk, onay alanı. `cr/CR-01` dalında uygula, retest + ≥ 5 regresyon, raporlar ve metrikler v1.1. PR-2'yi aç (merge etme). UAT bulguları sonradan gelirse CR-02 olarak eklenir.

## 10. `DURUM.md` (kökte, her faz sonunda güncel)
- Biten fazlar ve kanıt linkleri (commit SHA, PR, Issue, CI run).
- Başarısız/Blocked testler ve nedenleri.
- **İnsan yapacak:** takım arkadaşını collaborator ekle; PR-1/PR-2 incelemesi (takım arkadaşı ↔ Tunahan, GitHub'da satır yorumları); merge; `git tag v1.0 <sha> && git push origin v1.0` (ve v1.1); UAT grubuna v1.0 linki/kurulum; Code_Review_Report, UAT_Report, Individual_Contributions doldurma; işverene açıklama soruları (Bölüm 5) gönderildi mi.
- Teslim için: repo URL, v1.1 etiketi, commit SHA.
