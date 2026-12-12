# DURUM – RotaYük

_Son güncelleme: F7 sonu (12.12.2026). En güncel dal: `cr/CR-01` (v1.1). `main` birleştirme yapılana kadar yalnız prototipi içerir._

## Fazlar

| Faz | Durum | Kanıt |
|---|---|---|
| F0 – Gereksinimler ve dizin yapısı | Tamam | `43c4001` |
| F1 – Test planı, risk, test tasarımı, RTM | Tamam | `a6df033` |
| F2 – Prototip iskeleti | Tamam | Prototip testleri: 189 unit, 16 integration geçti; derleme başarılı |
| F3 – Uygulama + unit testler (PR-1) | Tamam | PR #1 (açık, birleştirilmedi); 324 unit test geçti |
| F4 – Integration, kapsam, CI, statik analiz | Tamam | CI başarılı: [48957452477](https://github.com/Tonau0o0/rotayuk/actions/runs/48957452477); kontrollü başarısız CI (`ci-fail-demo`, TC-U-16 yakaladı): [48957461040](https://github.com/Tonau0o0/rotayuk/actions/runs/48957461040) |
| F5 – System, performans, güvenlik | Tamam | v1.0 (`166e17c`): 50 Pass, 3 Fail, 6 Not Run (insan testleri); `05_Dynamic_Testing/results/v1.0/` |
| F6 – v1.0 raporları + README | Tamam | `04_…`–`08_…` PDF/XLSX, `README.md` |
| F7 – CR-01, retest, regresyon, v1.1 (PR-2) | Tamam (onay ve birleştirme insanda) | v1.1 (`f9ff487`): 56 Pass, 0 Fail, 6 Not Run; PR-2: https://github.com/Tonau0o0/rotayuk/pull/6; CI: [48959509020](https://github.com/Tonau0o0/rotayuk/actions/runs/48959509020); `05_Dynamic_Testing/results/v1.1/` |
| UAT sonrası – BUG-05, CR-02 | Uygulandı (işveren retest'i bekliyor) | `6cb5f4a`, `b03172b`; son koşu `107235b`: 430/430 unit + integration, 26/26 sistem; Issue #9, #10 |

## Alınan kararlar

- **İşveren kararları (12.12.2026, Halil Yaşar):** A-01…A-07, A-09, A-10 onay; A-08 koşullu, A-11 ret → CR-02 (Issue #10). A-11 yorumu: tarih değil, aktif sevkiyat.
- Doküman üretimi: `tools/docs/` (kaynak veri `data/`, metinler `docs-src/`). PDF, sistemdeki Chrome ile üretilir.
- Uygulama veritabanı `rotayuk_dev`, integration `rotayuk_test`, system `rotayuk_e2e` (Prisma'nın `migrate reset` koruması aşılmadı; eski `rotayuk` veritabanına dokunulmadı).
- Playwright, kurulu Chrome kanalıyla çalışır. Kanıt görüntüleri yalnız `EVIDENCE=1` ile yazılır.
- Kapsam: hedef kapsam daraltılmadı. Unit + integration tek başına statement %59,35 / branch %48,49 (arayüzü çalıştırmaz); system testleriyle birleşik %96,88 / %87,23 (`npm run coverage:full -- <sürüm>`, aynı Istanbul enstrümantasyonu).
- Bilinen kısıtlar: önerilen tesis mola noktasının 15 km ilerisinde olabilir; v1.0'da 5 yanlış koddan sonra sevkiyat yalnız yönetici iptaliyle kapanıyordu (CR-01 ile çözüldü).
- BUG-01 düzeltmesinin bedeli: oturum süresi kaymaz, girişten 7 gün sonra dolar.
- **A-12 eklendi:** konum sorgusunda oturumsuz istek 401 (NFR-03), oturumlu yetkisiz istek 403 (BR-06).
- **İnceleme sonrası (PR #1, PR #6):** bütün düzeltmeler `cr/CR-01` dalında; `feature/rotayuk-core` değiştirilmedi, `v1.0` etiketi `0f62d8a`'da. Execution_Log ve RTM `107235b` ile güncel; k6, kalıcılık, kapsam ve statik ölçüm hâlâ `f9ff487`.
- **Kabul edilen risk (v1.2):** yenilenen teslim kodu eski bir kodla aynı olabilir (yaklaşık 3 / 1.000.000).
- PR #8 (takım arkadaşının testi) hedefi `cr/CR-01` yapıldı; birleştirilmedi.
- UAT sonucu (v1.0): 3 Pass, 2 Fail, koşullu kabul. UAT-02 = BUG-03, UAT-04 = BUG-05 (Issue #9).
- Uygulama hataları ayrı `fix/…` dalları yerine `cr/CR-01` dalında ayrı commit'lerle düzeltildi (tek PR ile inceleme kolaylığı).

## Başarısız / Blocked testler

| Kayıt | Durum |
|---|---|
| BUG-01 (Issue #2, high) çıkıştan sonra oturum açık kalıyor | Düzeltildi (`61d6379`); TC-N-03 v1.0 **Fail** → v1.1 Pass. PR-2 birleşince kapanır |
| BUG-02 (Issue #3, high) eşleşmiş araç değiştirilip BR-02 aşılabiliyor | Düzeltildi (`b345057`); TC-I-15 v1.0 **Fail** → v1.1 Pass. PR-2 birleşince kapanır |
| BUG-03 (Issue #4, low) filtre temizle formu sıfırlamıyor | Düzeltildi (`c6b920b`); TC-S-04 v1.0 **Fail** → v1.1 Pass. PR-2 birleşince kapanır |
| BUG-04 (Issue #7, low) puan formu puanlamadan sonra ve Yolda iken görünüyor | Düzeltildi (`0e5e4e3`); TC-S-09 retest Pass. PR-2 birleşince kapanır |
| BUG-05 (Issue #9, medium) onaylı radar bildirimi rotada görünmüyor | Düzeltildi (`6cb5f4a`); TC-UAT-04 v1.0 **Fail**, TC-I-09 ve TC-S-07 v1.1 Pass. İşveren retest'i bekliyor |

Koşu notları (raporda aynen belirtilecek):
- İlk system koşusu: 20/21 geçti. TC-S-08, Playwright çalışan süreci çöktüğü için (0xC0000409) yürütülemedi; tek başına 3/3 geçti, sonraki tam koşuda da geçti.
- Kapsam koşusu: 20/21 geçti. Kalan test (`auth.spec.ts`) BUG-01 nedeniyle başarısız; zamanlamaya bağlı olduğundan ilk koşuda geçmişti.
- Bu üç test araçta "bilinen hata" olarak işaretlidir (CI yeşil kalır), raporlarda Fail sayılır.
- `c4ea4f4` push'unda CI kırıldı (48948522319): `.gitignore` kapsam betiklerini dışlamıştı; `166e17c` ile düzeltildi. Gösterim dalının ilk koşusu (48957307137) da bu nedenle geçersizdir.
- k6, `winget` takıldığı için resmî GitHub sürümünden (v2.4.0, SHA-256 doğrulandı) geçici klasörden çalıştırıldı; sisteme kurulmadı.
- v1.1 performans koşusu sırasında bilgisayarda başka uygulamalar açıktı (işlemci %99). Eşikler yine karşılandı, ancak v1.0 ile v1.1 süreleri karşılaştırılamaz.
- TC-N-05: **Blocked**, 1/5 katılımcı. TC-UAT-01…05 v1.1'de Not Run (işveren retest'i bekliyor).

## Kaldığı yer

F1–F7 tamam. Geriye yalnız aşağıdaki insan işleri kaldı.

## İnsan yapacak

- [ ] Ekip Üyesi 2'nin adı, numarası ve GitHub hesabı: `[EKİP ÜYESİ 2 – ad, no, GitHub]` yer tutucularını doldur (`docs-src/`, `tools/docs/data/risks.mjs`, sonra `npm run pdf` ve `npm run xlsx`)
- [ ] Takım arkadaşını collaborator olarak ekle
- [ ] İşverene sor: A-12 ve A-11 yorumu (CR-02); A-01…A-11 yanıtlandı
- [ ] PR-1 birleştirme (takım arkadaşı 12.12.2026'da onayladı): https://github.com/Tonau0o0/rotayuk/pull/1. **"Create a merge commit" seçin**, "squash" değil; squash, PR-2'de çakışma çıkarır
- [x] `v1.0` etiketi atıldı (`0f62d8a`); taşınmayacak
- [ ] `feature/rotayuk-core` dalını GitHub'dan silin; PR-2'nin hedefi `main` olur (olmazsa PR sayfasında Edit ile değiştirin)
- [ ] CR-01 onayı (`07_Defect_Management/Change_Request.pdf` Bölüm 6), PR-2 incelemesi ve birleştirme: https://github.com/Tonau0o0/rotayuk/pull/6
- [ ] v1.1 etiketinden önce: k6, kalıcılık, kapsam ve statik ölçümü son commit'te yenile
- [ ] v1.1 etiketi (PR-2 birleştirildikten sonra):
  `git fetch && git tag v1.1 origin/main && git push origin v1.1`
- [ ] İşverene v1.1'i ilet: BUG-03, BUG-05 ve CR-02 retest adımları `06_Validation/UAT_Report.pdf` Bölüm 3'te; test edilen commit'i yazsınlar
- [ ] TC-N-05 için dört katılımcı daha; İ. H. Vardar ve M. Uğurlu onayları; işveren PDF'lerindeki imza alanları boş
- [ ] Takım arkadaşı: `dd60dcd` (radar hata yönetimi, PR #6 yorumu) ve CR-02 commit'ini (`b03172b`) inceleme
- [ ] Şablonları doldur: Code_Review_Report, Change_Request ve Change_Request_CR-02 (geliştirici ekip satırı), Individual_Contributions; AI_Usage_Declaration'ı gözden geçirip onayla

## Teslim bilgileri

- Depo: https://github.com/Tonau0o0/rotayuk (özel; değerlendirecek kişilere erişim verin)
- Teslim etiketi: `v1.1` (henüz atılmadı)
- Commit SHA: birleştirmeden sonra `git rev-parse v1.1`
- Şablonlar doldurulup birleştirmeden sonra eklenirse v1.1 etiketini o commit'ten sonra atın
