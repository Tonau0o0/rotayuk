# DURUM – RotaYük

_Son güncelleme: v1.1 ölçümleri ve teslim belgeleri (12.12.2026). `main` v1.1'dir; PR #1, #6 ve #8 birleştirildi._

## Fazlar

| Faz | Durum | Kanıt |
|---|---|---|
| F0 – Gereksinimler ve dizin yapısı | Tamam | `43c4001` |
| F1 – Test planı, risk, test tasarımı, RTM | Tamam | `a6df033` |
| F2 – Prototip iskeleti | Tamam | Prototip testleri: 189 unit, 16 integration geçti; derleme başarılı |
| F3 – Uygulama + unit testler (PR-1) | Tamam | PR #1 (birleştirildi, `4cbc284`); 324 unit test geçti |
| F4 – Integration, kapsam, CI, statik analiz | Tamam | CI başarılı: [48957452477](https://github.com/Tonau0o0/rotayuk/actions/runs/48957452477); kontrollü başarısız CI (`ci-fail-demo`, TC-U-16 yakaladı): [48957461040](https://github.com/Tonau0o0/rotayuk/actions/runs/48957461040) |
| F5 – System, performans, güvenlik | Tamam | v1.0 (`166e17c`): 50 Pass, 3 Fail, 6 Not Run (insan testleri); `05_Dynamic_Testing/results/v1.0/` |
| F6 – v1.0 raporları + README | Tamam | `04_…`–`08_…` PDF/XLSX, `README.md` |
| F7 – CR-01, retest, regresyon, v1.1 (PR-2) | Tamam | PR #6 (birleştirildi, `479e9c7`) |
| UAT sonrası – BUG-05, CR-02 | Uygulandı; işveren retest'i bekleniyor | `6cb5f4a`, `b03172b`, `dd60dcd`; Issue #9, #10 |
| v1.1 son ölçümü (`main`, `aeb0411`) | Tamam: 59 Pass, 0 Fail, 6 Not Run (insan testleri) | 432/432 unit + integration, 26/26 sistem; arama p95 47 ms, rota p95 173 ms; kapsam %96,85 statement / %87,79 branch; `05_Dynamic_Testing/results/v1.1/` |

## Alınan kararlar

- **İşveren kararları (12.12.2026, Halil Yaşar):** A-01…A-07, A-09, A-10 onay; A-08 koşullu, A-11 ret → CR-02 (Issue #10). A-11 yorumu: tarih değil, aktif sevkiyat.
- Doküman üretimi: `tools/docs/` (kaynak veri `data/`, metinler `docs-src/`). PDF, sistemdeki Chrome ile üretilir.
- Uygulama veritabanı `rotayuk_dev`, integration `rotayuk_test`, system `rotayuk_e2e` (Prisma'nın `migrate reset` koruması aşılmadı; eski `rotayuk` veritabanına dokunulmadı).
- Playwright, kurulu Chrome kanalıyla çalışır. Kanıt görüntüleri yalnız `EVIDENCE=1` ile yazılır.
- Kapsam: hedef kapsam daraltılmadı. v1.1'de unit + integration tek başına statement %60,05 / branch %48,93 (arayüzü çalıştırmaz); system testleriyle birleşik %96,85 / %87,79 (`npm run coverage:full -- <sürüm>`, aynı Istanbul enstrümantasyonu).
- Bilinen kısıtlar: önerilen tesis mola noktasının 15 km ilerisinde olabilir; v1.0'da 5 yanlış koddan sonra sevkiyat yalnız yönetici iptaliyle kapanıyordu (CR-01 ile çözüldü).
- BUG-01 düzeltmesinin bedeli: oturum süresi kaymaz, girişten 7 gün sonra dolar.
- **A-12 eklendi:** konum sorgusunda oturumsuz istek 401 (NFR-03), oturumlu yetkisiz istek 403 (BR-06).
- `v1.0` etiketi `0f62d8a`'dadır ve taşınmaz; inceleme ve UAT düzeltmelerinin tümü v1.1'dedir.
- v1.1 ölçümleri, çalışan uygulamaya dokunmamak için ayrı bir çalışma ağacında ve 5434 portundaki geçici PostgreSQL kümesinde yapıldı.
- **Kabul edilen risk (v1.2):** yenilenen teslim kodu eski bir kodla aynı olabilir (yaklaşık 3 / 1.000.000).
- PR #8 (takım arkadaşının BR-04 testi) birleştirildi (`bd0da6b`).
- UAT sonucu (v1.0): 3 Pass, 2 Fail, koşullu kabul. UAT-02 = BUG-03, UAT-04 = BUG-05 (Issue #9).
- Uygulama hataları ayrı `fix/…` dalları yerine `cr/CR-01` dalında ayrı commit'lerle düzeltildi (tek PR ile inceleme kolaylığı).

## Başarısız / Blocked testler

| Kayıt | Durum |
|---|---|
| BUG-01 (Issue #2, high) çıkıştan sonra oturum açık kalıyor | Düzeltildi (`61d6379`); TC-N-03 v1.0 **Fail** → v1.1 Pass. Birleştirildi |
| BUG-02 (Issue #3, high) eşleşmiş araç değiştirilip BR-02 aşılabiliyor | Düzeltildi (`b345057`); TC-I-15 v1.0 **Fail** → v1.1 Pass. Birleştirildi |
| BUG-03 (Issue #4, low) filtre temizle formu sıfırlamıyor | Düzeltildi (`c6b920b`); TC-S-04 v1.0 **Fail** → v1.1 Pass. Birleştirildi |
| BUG-04 (Issue #7, low) puan formu puanlamadan sonra ve Yolda iken görünüyor | Düzeltildi (`0e5e4e3`); TC-S-09 retest Pass. Birleştirildi |
| BUG-05 (Issue #9, medium) onaylı radar bildirimi rotada görünmüyor | Düzeltildi (`6cb5f4a`); TC-UAT-04 v1.0 **Fail**, TC-I-09 ve TC-S-07 v1.1 Pass. İşveren retest'i bekliyor |

Koşu notları (raporda aynen belirtilecek):
- İlk system koşusu: 20/21 geçti. TC-S-08, Playwright çalışan süreci çöktüğü için (0xC0000409) yürütülemedi; tek başına 3/3 geçti, sonraki tam koşuda da geçti.
- Kapsam koşusu: 20/21 geçti. Kalan test (`auth.spec.ts`) BUG-01 nedeniyle başarısız; zamanlamaya bağlı olduğundan ilk koşuda geçmişti.
- Bu üç test araçta "bilinen hata" olarak işaretlidir (CI yeşil kalır), raporlarda Fail sayılır.
- `c4ea4f4` push'unda CI kırıldı (48948522319): `.gitignore` kapsam betiklerini dışlamıştı; `166e17c` ile düzeltildi. Gösterim dalının ilk koşusu (48957307137) da bu nedenle geçersizdir.
- k6, `winget` takıldığı için resmî GitHub sürümünden (v2.4.0, SHA-256 doğrulandı) geçici klasörden çalıştırıldı; sisteme kurulmadı.
- v1.1 son ölçümünde bütün testler ilk koşuda geçti. Rota p95 v1.0'a göre arttı (118 → 173 ms); nedeni araştırılmadı, işlemci yükü ölçülemedi.
- 12.12 16:18'deki yerel koşuda `providers.test.ts` süreci 0xC0000409 ile çöktü (71/77); tek başına 18/18 geçti (Integration_Test_Report Bölüm 6).
- TC-N-05: **Blocked**, 1/5 katılımcı. TC-UAT-01…05 v1.1'de Not Run (işveren retest'i bekliyor).

## Kaldığı yer

Geliştirme, birleştirme ve v1.1 ölçümleri tamam. Geriye aşağıdaki insan işleri kaldı.

## İnsan yapacak

- [x] PR #1, #6 ve #8 incelendi, onaylandı ve birleştirildi
- [x] `v1.0` etiketi atıldı (`0f62d8a`); taşınmayacak
- [ ] `v1.1` etiketini at: `git fetch && git tag v1.1 origin/main && git push origin v1.1`
- [ ] İşverene v1.1'i ilet: UAT-02, UAT-04 ve CR-02 retest adımları `06_Validation/UAT_Report.pdf` Bölüm 3'te; test edilen commit'i yazsınlar
- [ ] İşverene sor: A-12 ve A-11 yorumu (CR-02)
- [ ] İ. H. Vardar ve M. Uğurlu onayları; işveren PDF'lerindeki imza alanları boş
- [ ] TC-N-05 için dört katılımcı daha
- [ ] Change_Request ve Change_Request_CR-02'deki geliştirici ekip satırını doldur
- [ ] İki üye de Individual_Contributions ile AI_Usage_Declaration'ı okuyup onaylasın (AI beyanı Bölüm 5'teki tablo)
- [ ] Issue #7 (BUG-04) kapatılabilir; #9 ve #10 işveren retest'inden sonra

## Teslim bilgileri

- Depo: https://github.com/Tonau0o0/rotayuk (özel; değerlendirecek kişilere erişim verin)
- Teslim etiketi: `v1.1` (henüz atılmadı; `main`'in son commit'ine)
- Commit SHA: etiketten sonra `git rev-parse v1.1`
- Etiketten sonra belge değişirse teslim commit'i etiketten farklı olur; imzalar etiketten önce eklenmeli ya da yeni etiket kullanılmalı
