# Yazılım Test Planı (STP) – RotaYük

| | |
|---|---|
| **Proje** | RotaYük – Akıllı Lojistik Platformu |
| **Belge / sürüm** | Software Test Plan v1.5 |
| **Tarih** | 12.12.2026 |
| **Ders** | Yazılım Doğrulama ve Geçerleme (2026–2027 Güz) – Doç. Dr. Serap ERGÜN |
| **Hazırlayan** | Geliştirici + QA ekibi: Tunahan Karabulut (2212721024, GitHub: Tonau0o0); Eray Selçuk ERNA (2212729006, GitHub: Foq-XIII) |
| **Test tabanı** | `01_Requirements/SRS.pdf` v1.0 (bağlayıcı), `User_Stories.pdf`, `Use_Case_Specs.pdf`, `Project_Vision.pdf`, `Requirements_Review.pdf` |
| **Depo** | github.com/Tonau0o0/rotayuk |

## 1. Amaç

Bu plan, RotaYük uygulamasının SRS v1.0'da tanımlı 12 fonksiyonel (FR), 6 fonksiyonel olmayan (NFR) gereksinimi ve 6 iş kuralı (BR) için doğrulama ve geçerleme etkinliklerini, test tasarımlarını, kaynakları, takvimi ve karar kriterlerini tanımlar. Plan ve gereksinim tabanlı test tasarımları **uygulama kodundan önce** hazırlanmış ve depoya gönderilmiştir.

## 2. Kapsam

**Kapsam içi:** FR-01…FR-12, NFR-01…NFR-06, BR-01…BR-06, SRS Bölüm 5 (arabirimler) ve Bölüm 7 (kalıcı veri, girdi doğrulama, hata yönetimi).

**Kapsam dışı:** Vision 2.2'deki özellikler (ödeme/faturalama, OBD-II/takograf donanımı, gümrük evrakı, şehir içi kurye); üçüncü taraf servislerin (OSRM, OpenStreetMap karoları) iç doğruluğu; gerçek radar/çevirme verisinin doğruluğu (A-03); yerel mobil uygulama (yalnız duyarlı web arayüzü test edilir).

## 3. Referanslar

| Standart / belge | Kullanım |
|---|---|
| ISO/IEC/IEEE 29119-2 | Test süreçleri (planlama, tasarım, yürütme, tamamlama) |
| ISO/IEC/IEEE 29119-3 | Test dokümantasyonu yapısı (plan, test durumu, yürütme günlüğü, olay raporu) |
| ISO/IEC/IEEE 29119-4 | Test tasarım teknikleri (EP, BVA, karar tablosu, durum geçişi) |
| ISO/IEC/IEEE 29148 | Gereksinim kalitesi ve izlenebilirlik |
| ISO/IEC 25010 | Kalite özellikleri (performans, güvenlik, güvenilirlik, kullanılabilirlik) |
| IEEE 1012 | V&V etkinliklerinin bütünlük düzeyine göre seçimi |

Standartlar ders kapsamına uyarlanarak kullanılmıştır; tam uygunluk iddia edilmez.

## 4. Başlangıç durumu (prototip beyanı)

> Uygulama sıfırdan başlamamaktadır. İsterler gelmeden önce aynı alanda (lojistik kapasite paylaşımı) geliştirilmiş **"BoşKapasite"** adlı prototip (Next.js, Prisma, PostgreSQL, Auth.js) başlangıç iskeleti olarak kullanılacaktır.

- Prototip bu planın gönderiminden **sonra**, ayrı ve açıkça etiketlenmiş bir commit ile `03_Application/` dizinine eklenecektir.
- Yeniden kullanılması beklenenler: kimlik doğrulama iskeleti, API hata sarmalayıcısı, arayüz bileşenleri, yerel veritabanı betiği.
- SRS dışı prototip modülleri (m³ hacim kapasitesi, araç fotoğrafları, araç müsaitlik kayıtları, taşıyıcı profil ekstraları, eşleşme skoru) kaldırılacaktır (R-08).
- RotaYük'e özgü iş kuralları, durum makinesi, rota/radar/konum modülleri ve testler SRS'e göre yeni yazılacaktır.
- Üretken yapay zekâ kullanımı `08_Final_Assessment/AI_Usage_Declaration.pdf` içinde beyan edilecektir.

## 5. Varsayımlar ve açık sorular

SRS'te belirsiz veya çelişkili bulunan noktalar için aşağıdaki varsayımlar kabul edilmiş ve işverene sorulmuştur. Kararlar Halil Yaşar tarafından `06_Validation/Employer_Feedback.pdf` içinde verilmiştir; diğer iki işveren üyesinin onayı bekleniyor.

<!-- @table assumptions -->

**A-01'in kabul kriterine etkisi:** AC-08-1, tek puanlamadan sonra "Tamamlandı" durumunu bekler. Bu ifade aynen uygulanırsa FR-11'deki karşılıklı puanlama BR-05 gereği olanaksız hale gelir. Testler A-01'e göre tasarlanmıştır ve işveren bu sapmayı onaylamıştır (A-01).

## 6. Test seviyeleri ve hedefler

| Seviye | Nesne | Hedef | Tasarlanan | Ortam / araç |
|---|---|---|---|---|
| Unit | Saf alan fonksiyonları, doğrulama şemaları | ≥ 15 otomatik | 24 | Vitest |
| Integration | API işleyicileri + servisler + gerçek PostgreSQL | ≥ 6 | 16 | Vitest, gömülü PostgreSQL |
| System (fonksiyonel) | Çalışan uygulama, tarayıcı üzerinden | ≥ 8 | 11 | Playwright |
| System (fonksiyonel olmayan) | Performans, güvenlik, gizlilik, kullanılabilirlik, kalıcılık | NFR-01…06'nın tümü | 6 | k6, Playwright, betik, gözlem formu |
| UAT | Kabul senaryoları (US-01…US-08) | 5 bağımsız senaryo | 5 | Karşı grup, demo hesaplar |
| Regression | Değişiklikten etkilenen mevcut testler | ≥ 5 yeniden yürütme | Tüm otomatik testler (bkz. Regression_Test_Report) | Vitest, Playwright |

**Kapsam hedefleri:** statement ≥ %80, branch ≥ %70 (`03_Application/src`; üretilen Prisma istemcisi, `components/ui` ve tip dosyaları hariç). Gereksinim kapsamı %100.

## 7. Test stratejisi

1. **Risk tabanlı önceliklendirme:** Skoru ≥ 15 olan risklerin (R-01, R-03, R-04, R-06, R-10) bağlı olduğu gereksinimler P1'dir ve önce test edilir.
2. **Test piramidi:** İş kuralları çerçeveden bağımsız saf fonksiyonlarda toplanır ve unit seviyesinde ayrıntılı test edilir; API testleri yetki, işlem bütünlüğü ve eşzamanlılığa; sistem testleri kabul kriterlerine odaklanır.
3. **Statik doğrulama:** ESLint + SonarJS kuralları, TypeScript tip denetimi, kod tekrarı (jscpd), LOC ve `npm audit`; insan tarafından yapılan PR incelemesi. Araçlar aynı ayarlarla önce/sonra ölçülür.
4. **Hata enjeksiyonu:** Radar ve rota sağlayıcıları gecikme, 503 ve bağlantı hatasıyla sınanır.
5. **Dürüst raporlama:** Çalıştırılmayan test `Not Run`, ortam nedeniyle yapılamayan `Blocked` + gerekçe olarak kaydedilir. Başarısız testler gizlenmez, Issue açılır. Yürütme günlüğü araç çıktılarından beslenir.

## 8. Test tasarım teknikleri

### 8.1 Denklik sınıfları (EP)

| Girdi | Geçerli sınıflar | Geçersiz sınıflar | Test |
|---|---|---|---|
| Parola | Harf + rakam, ≥ 8 karakter | Yalnız harf; yalnız rakam; < 8 karakter; boş | U-01, U-02 |
| Plaka | İl kodu 01–81, 1–3 harf, 2–5 rakam | İl kodu 00; il kodu 82+; biçim hatalı; boş | U-05 |
| Kasa tipi × şart | Şartı karşılayan kasa | Soğuk zincir + soğutucusuz kasa; ADR + ADR olmayan kasa; farklı zorunlu kasa | U-08 |
| Yükleme tarihi | Gelecek | Geçmiş; şimdi; geçersiz metin | U-07 |
| Gecikme nedeni | ARIZA, KAZA, HAVA_MUHALEFETI | Diğer değerler | U-19 |
| Teslim kodu | Doğru, kullanılmamış 6 rakam | Yanlış; 5/7 hane; harfli; kullanılmış; kilitli | U-15 |

### 8.2 Sınır değerleri (BVA)

| Değişken | Sınır | Test değerleri | Test |
|---|---|---|---|
| Yük ağırlığı / araç tonajı | 1 ve 40 ton | 0 / 1 / 2 / 39 / 40 / 41 | U-03, U-06 |
| Yük – araç kapasitesi (22 t) | yük ≤ kapasite | 21,9 / 22,0 / 22,1 | U-09 |
| Soğutma aralığı | −25 ve +15 °C | −26 / −25 / −24 / 14 / 15 / 16 | U-04 |
| Mola aralığı | 1,0 ve 4,5 saat | 0,9 / 1,0 / 1,1 / 4,4 / 4,5 / 4,6 | U-10 |
| Konaklama mesafesi | 15 km | 14,9 / 15,0 / 15,1 | U-12 |
| Radar uyarısı | 2 km | 1,9 / 2,0 / 2,1 | U-20 |
| İptal kalan süre | 120 dk | 119 / 120 / 121 | U-16 |
| Gecikme süresi | 15 ve 1440 dk | 14 / 15 / 16 / 1439 / 1440 / 1441 | U-19 |
| Puan | 1 ve 5 (tam sayı) | 0 / 1 / 5 / 6 / 3,5 | U-17 |
| Yorum uzunluğu | 500 karakter | 500 / 501 | U-17 |
| Koordinat | ±90, ±180 | 90 / 90,0001 / 180 / 180,0001 | U-23 |
| Parola uzunluğu | 8 karakter | 7 / 8 / 9 | U-01 |

### 8.3 DT-1: BR-02 uyumluluk karar tablosu

| Koşul / sonuç | K1 | K2 | K3 | K4 | K5 | K6 | K7 | K8 | K9 |
|---|---|---|---|---|---|---|---|---|---|
| Yük ≤ araç tonajı | E | **H** | E | E | E | E | E | E | **H** |
| Soğuk zincir isteniyor | H | H | E | E | E | H | H | H | E |
| Araç Frigorifik | – | – | **H** | E | E | – | – | – | **H** |
| Sıcaklık araç aralığında | – | – | – | E | **H** | – | – | – | – |
| ADR isteniyor | H | H | H | H | H | E | E | H | H |
| Araç ADR | – | – | – | – | – | E | **H** | – | – |
| Zorunlu kasa tipi eşleşiyor | E/– | E/– | – | – | – | – | – | **H** | – |
| **Sonuç** | Uyumlu | TONNAGE_ EXCEEDED | COLD_CHAIN_ REQUIRED | Uyumlu | TEMPERATURE_ OUT_OF_RANGE | Uyumlu | ADR_ REQUIRED | BODY_TYPE_ MISMATCH | Tonaj + soğuk zincir |

E: evet, H: hayır, –: önemsiz. İhlallerin tümü birlikte raporlanır. Denetim, teklif oluşturulurken **ve** kabul edilirken sunucuda çalışır (HTTP 422).

### 8.4 DT-2: BR-04 iptal karar tablosu

| Kural | Durum | Yüklemeye kalan | Aktör | Beklenen |
|---|---|---|---|---|
| R1 | TEKLIF_BEKLIYOR (teklif) | – | Teklif sahibi | Geri çekilebilir (A-06) |
| R2 | ESLESTI | ≥ 2 saat | Taraf | İptal |
| R3 | ESLESTI | < 2 saat | Taraf | Ret (409) |
| R4 | ESLESTI | < 2 saat | Yönetici | İptal (acil) |
| R5 | YOLDA | – | Taraf | Ret (409) |
| R6 | YOLDA | – | Yönetici | İptal (acil) |
| R7 | TESLIM_EDILDI / TAMAMLANDI / IPTAL_EDILDI | – | Herkes | Ret (409) |

Tam 2 saat (120 dk) kala iptal **izinlidir** (≥).

### 8.5 DT-3: BR-06 konum erişimi karar tablosu

| Durum | İlgili yük sahibi | Başka yük sahibi | Taşıyıcı (ilgili/başka) | Yönetici | Anonim |
|---|---|---|---|---|---|
| YOLDA | **200** | 403 | 403 | 403 | 401 |
| Diğer tüm durumlar | 403 | 403 | 403 | 403 | 401 |

### 8.6 DT-4: BR-05 puanlama karar tablosu

| Kural | Durum | Sevkiyat tarafı | Daha önce puanladı | Beklenen |
|---|---|---|---|---|
| P1 | TESLIM_EDILDI veya TAMAMLANDI | Evet | Hayır | Kabul (201) |
| P2 | TESLIM_EDILDI veya TAMAMLANDI | Evet | Evet | Ret (409, mükerrer) |
| P3 | Diğer durumlar | Evet | – | Ret (409, erken) |
| P4 | – | Hayır | – | Ret (403) |

### 8.6.1 DT-5: CR-02 araç kullanılabilirliği karar tablosu (A-08, A-11)

| Kural | Aşama | Araç belgesi | Araç başka aktif sevkiyatta | Beklenen |
|---|---|---|---|---|
| K1, K2 | Teklif | Doğrulandı | Hayır / Evet | İzin |
| K3, K4 | Teklif | Bekliyor / Reddedildi | – | Ret (422) |
| K5 | Kabul | Doğrulandı | Hayır | İzin |
| K6 | Kabul | Doğrulandı | Evet | Ret (409) |
| K7, K8 | Kabul | Bekliyor / Reddedildi | – | Ret (422) |

Aktif sevkiyat: ESLESTI veya YOLDA.

### 8.7 ST-1: Durum geçiş modeli (BR-03)

![Durum diyagramı](../img/state-machine.svg)

| Kaynak | Olay | Hedef | Aktör / koşul |
|---|---|---|---|
| TASLAK | Yayınla | ILAN_ACIK | Yük sahibi |
| ILAN_ACIK | Teklif / talep geldi | TEKLIF_BEKLIYOR | Sistem |
| TEKLIF_BEKLIYOR | Bekleyen teklif kalmadı | ILAN_ACIK | Sistem (UC-02 E2) |
| TEKLIF_BEKLIYOR | Teklif kabul | ESLESTI | Karşı taraf; BR-02; kod üretilir |
| ESLESTI | Yola çık | YOLDA | Taşıyıcı |
| YOLDA | Doğru teslim kodu | TESLIM_EDILDI | Taşıyıcı kodu girer |
| YOLDA | Yanlış kod | YOLDA | Hata; 5. yanlışta kod kilitlenir |
| TESLIM_EDILDI | İki taraf puanladı / 7 gün geçti | TAMAMLANDI | Sistem (A-01) |
| ILAN_ACIK, TEKLIF_BEKLIYOR | İlan iptali | IPTAL_EDILDI | Yük sahibi |
| ESLESTI, YOLDA | İptal | IPTAL_EDILDI | DT-2'ye göre |

Kapsama ölçütü: tüm geçerli geçişler (U-13) ve tablo dışı tüm durum × olay çiftleri (U-14). `TAMAMLANDI` ve `IPTAL_EDILDI` son durumdur.

### 8.8 Hata tahmini (Error guessing)

Teslim kodu kaba kuvvet denemesi (I-05), çift kabul yarışı (I-12), yorum alanında XSS ve filtre parametresinde SQLi (N-03), tokensız istek (I-06, N-03), başkasının sevkiyat ID'siyle erişim/IDOR (I-06, N-03), bozuk JSON gövde (I-13).

## 9. Test katalogu

Ayrıntılı adımlar, veriler ve beklenen sonuçlar `Test_Cases.xlsx` içindedir.

### 9.1 Unit
<!-- @table catalog TC-U- -->

### 9.2 Integration
<!-- @table catalog TC-I- -->

### 9.3 System – fonksiyonel
<!-- @table catalog TC-S- -->

### 9.4 System – fonksiyonel olmayan
<!-- @table catalog TC-N- -->

### 9.5 UAT
<!-- @table catalog TC-UAT- -->

## 10. Gereksinim kapsamı

<!-- @table coverage -->

## 11. Test ortamı ve araçlar

| Bileşen | Planlanan |
|---|---|
| Geliştirme/test makinesi | Windows 11, Intel Core i7-11600H, 16 GB RAM |
| Çalışma zamanı | Node.js 24, npm 11 |
| Uygulama | Next.js 16, React 19, Prisma 7, Auth.js v5, Zod 4 |
| Veritabanı | PostgreSQL (embedded-postgres), port 5433; test veritabanı ayrı (`rotayuk_test`) |
| Unit / integration | Vitest + kapsam sağlayıcısı (istanbul) |
| System | Playwright (Chromium tabanlı tarayıcı) |
| Performans | k6; `next build` + `next start` üzerinde |
| Statik analiz | ESLint + eslint-plugin-sonarjs, jscpd, LOC sayacı, npm audit, tsc |
| CI | GitHub Actions (lint, typecheck, unit + kapsam, PostgreSQL servisiyle integration) |

Kesin sürümler `README.md` ve test raporlarında verilecektir.

## 12. Test verisi yönetimi

- Tüm veriler **sentetiktir**; gerçek kişisel veri kullanılmaz. Demo e-postaları `@example.com` / `@rotayuk.test` alan adlarındadır.
- Deterministik seed: 1 yönetici, 3 taşıyıcı, 3 yük sahibi, örnek ilanlar, 500 sentetik konaklama noktası (`source = SYNTHETIC`), yaklaşık 60 topluluk radar noktası.
- Performans verisi ayrı betikle üretilir (1.000 ilan, `npm run seed:perf`).
- Integration testleri ayrı veritabanında çalışır ve kendi verisini oluşturur.
- Parola, token ve `.env` depoya yüklenmez; `.env.example` yüklenir. Ayrıntı: `Test_Data/README.md`.

## 13. Takvim (12.12.2026)

| Saat (plan) | Faz | Çıktı |
|---|---|---|
| 09:30 – 10:30 | F1 – Test planlama ve tasarım | STP, risk analizi, test durumları, RTM |
| 10:30 – 11:00 | F2 – Başlangıç iskeleti | Prototip commit'i |
| 11:00 – 15:00 | F3 – Geliştirme + unit testler | `feature/rotayuk-core`, PR-1 |
| 15:00 – 17:00 | F4 – Integration, kapsam, CI, statik analiz | Raporlar, CI çalışmaları |
| 17:00 – 19:00 | F5 – System, performans, güvenlik | Yürütme günlüğü, hata kayıtları |
| 19:00 – 20:30 | F6 – v1.0 raporları | v1.0 doküman seti |
| 20:30 – 22:00 | UAT (karşı grup) ve kod incelemesi (insan) | UAT_Report, Code_Review_Report |
| 22:00 – 23:30 | F7 – Değişiklik isteği, retest, regresyon | v1.1, PR-2 |

## 14. Roller ve sorumluluklar

| Rol | Kişi | Sorumluluk |
|---|---|---|
| Geliştirici, test otomasyonu | Tunahan Karabulut (2212721024, GitHub: Tonau0o0) | Uygulama, unit/integration/system testleri, statik analiz, raporlar |
| QA, kod inceleme | Eray Selçuk ERNA (2212729006, GitHub: Foq-XIII) | PR incelemesi, UAT koordinasyonu, kullanılabilirlik oturumu, izlenebilirlik kontrolü |
| UAT katılımcıları | Karşı grup | Kabul senaryolarının bağımsız yürütülmesi |
| İşveren (PO) | İ. H. Vardar, M. Uğurlu, H. Yaşar | Varsayım soruları, değişiklik isteği onayı |

Tablo planlanan rolleri gösterir; gerçekleşen iş dağılımı `Individual_Contributions.pdf` içindedir.

Yapay zekâ aracı (Claude Code) kod, test ve doküman taslaklarının üretiminde kullanılır; kod incelemesi, UAT ve onaylar insanlar tarafından yapılır.

## 15. Riskler

Skor = olasılık × etki; ≥ 15 Yüksek, 8–14 Orta, < 8 Düşük. Ayrıntı: `Risk_Analysis.xlsx`.

<!-- @table risks -->

## 16. Kriterler

| Kriter | Tanım |
|---|---|
| **Giriş** | SRS v1.0 onaylı; STP ve test tasarımı depoda; derleme ve tip denetimi başarılı; test veritabanı migrate edilmiş |
| **Çıkış** | Tüm gereksinimler en az bir testle yürütülmüş; açık *critical* hata yok; yürütülen testlerin ≥ %95'i Pass; statement ≥ %80, branch ≥ %70 |
| **Durdurma** | Uygulama başlatılamıyor; kritik bir hata aynı seviyedeki testlerin > %30'unu engelliyor; test veritabanı bozuk |
| **Yeniden başlama** | Engelleyici hata düzeltilmiş ve retest'i geçmiş; ortam yeniden kurulmuş; etkilenen testler baştan yürütülür |

Çıkış kriteri karşılanmazsa kalan risk `VV_Summary_Report.pdf` içinde gerekçelendirilir ve karar kaydedilir.

## 17. Hata yönetimi

Hatalar GitHub Issues'ta ve `07_Defect_Management/Bug_Report.xlsx` içinde izlenir.

**Akış:** New → Assigned → In Progress → Resolved → Retest → Closed (retest başarısızsa Reopened).

| Severity | Tanım | | Priority | Hedef |
|---|---|---|---|---|
| Critical | Veri kaybı, gizlilik ihlali, ana akış tamamen engelli | | P1 | Hemen, sürüm öncesi |
| High | Önemli iş kuralı yanlış, geçici çözüm yok | | P2 | Aynı sürümde |
| Medium | Kısmi işlev kaybı, geçici çözüm var | | P3 | Sonraki sürümde |
| Low | Görsel/metinsel, işlevi etkilemez | | P4 | Uygun olduğunda |

**Kayıt alanları:** Bug ID, ilgili gereksinim/test, başlık, tespit sürümü, ortam, yeniden üretim adımları, beklenen/gerçek sonuç, severity, priority, sorumlu, durum, kanıt, kök neden, düzeltme commit'i, düzeltilen sürüm, retest sonucu.

## 18. Teslim çıktıları

| Dizin | Çıktılar |
|---|---|
| `02_Test_Planning/` | Software_Test_Plan.pdf, Risk_Analysis.xlsx, Test_Cases.xlsx, Traceability_Matrix.xlsx, Test_Data/ |
| `04_Static_Verification/` | Static_Analysis_Report.pdf, Code_Review_Report.pdf |
| `05_Dynamic_Testing/` | Unit / Integration / System test raporları, Coverage_Report/ |
| `06_Validation/` | UAT_Report.pdf |
| `07_Defect_Management/` | Bug_Report.xlsx, Change_Request.pdf, Regression_Test_Report.pdf |
| `08_Final_Assessment/` | Quality_Metrics_Report.pdf, VV_Summary_Report.pdf, Individual_Contributions.pdf, AI_Usage_Declaration.pdf |

## 19. Sürüm geçmişi

| Sürüm | Tarih | Değişiklik | Hazırlayan |
|---|---|---|---|
| v1.0 | 12.12.2026 | İlk sürüm: plan, risk analizi, gereksinim tabanlı test tasarımları (kod öncesi) | Tunahan Karabulut |
| v1.1 | 12.12.2026 | Yürütme sırasındaki keşif testinde bulunan BUG-02 için TC-I-15 kataloğa eklendi; diğer tasarımlar ve kriterler değişmedi | Tunahan Karabulut |
| v1.2 | 12.12.2026 | CR-01 için TC-U-24, TC-I-16 ve TC-S-11 eklendi | Tunahan Karabulut |
| v1.3 | 12.12.2026 | Kod incelemesi sonrası A-12 varsayımı eklendi; TC-S-09 adımları BUG-04 düzeltmesine göre güncellendi | Tunahan Karabulut |
| v1.4 | 12.12.2026 | İşveren kararları varsayımlara işlendi (A-08, A-11 değişti); CR-02 için DT-5, TC-U-25, TC-I-17, TC-S-12; BUG-05 için TC-S-07 genişletildi | Tunahan Karabulut |
| v1.5 | 12.12.2026 | Ekip bilgileri tamamlandı; test tasarımı değişmedi | Tunahan Karabulut |
