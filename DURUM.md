# DURUM – RotaYük

_Son güncelleme: F6 sonu (12.12.2026). Dal: `feature/rotayuk-core`. Sıradaki: F7, `cr/CR-01` dalında._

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
| F7 – CR-01, retest, regresyon, v1.1 (PR-2) | Bekliyor | – |

## Alınan kararlar

- **A-11 eklendi:** aynı aracın çakışan tarihlerde birden çok sevkiyata atanması SRS'te kısıtlanmamış; v1.0'da engellenmez, kalan risk olarak raporlanır.
- Doküman üretimi: `tools/docs/` (kaynak veri `data/`, metinler `docs-src/`). PDF, sistemdeki Chrome ile üretilir.
- Uygulama veritabanı `rotayuk_dev`, integration `rotayuk_test`, system `rotayuk_e2e` (Prisma'nın `migrate reset` koruması aşılmadı; eski `rotayuk` veritabanına dokunulmadı).
- Playwright, kurulu Chrome kanalıyla çalışır. Kanıt görüntüleri yalnız `EVIDENCE=1` ile yazılır.
- Kapsam: hedef kapsam daraltılmadı. Unit + integration tek başına statement %59,35 / branch %48,49 (arayüzü çalıştırmaz); system testleriyle birleşik %96,88 / %87,23 (`npm run coverage:full -- <sürüm>`, aynı Istanbul enstrümantasyonu).
- Bilinen kısıtlar: önerilen tesis mola noktasının 15 km ilerisinde olabilir; 5 yanlış koddan sonra sevkiyat yalnız yönetici iptaliyle kapanır (CR-01 adayı, v1.0'da biliniyordu).

## Başarısız / Blocked testler

| Kayıt | Durum |
|---|---|
| BUG-01 (Issue #2, high) çıkıştan sonra oturum açık kalıyor | Açık; TC-N-03 v1.0 = **Fail** |
| BUG-02 (Issue #3, high) eşleşmiş araç değiştirilip BR-02 aşılabiliyor | Açık; TC-I-15 (yeni) v1.0 = **Fail** |
| BUG-03 (Issue #4, low) filtre temizle formu sıfırlamıyor | Açık; TC-S-04 v1.0 = **Fail** |

Koşu notları (raporda aynen belirtilecek):
- İlk system koşusu: 20/21 geçti. TC-S-08, Playwright çalışan süreci çöktüğü için (0xC0000409) yürütülemedi; tek başına 3/3 geçti, sonraki tam koşuda da geçti.
- Kapsam koşusu: 20/21 geçti. Kalan test (`auth.spec.ts`) BUG-01 nedeniyle başarısız; zamanlamaya bağlı olduğundan ilk koşuda geçmişti.
- Bu üç test araçta "bilinen hata" olarak işaretlidir (CI yeşil kalır), raporlarda Fail sayılır.
- `c4ea4f4` push'unda CI kırıldı (48948522319): `.gitignore` kapsam betiklerini dışlamıştı; `166e17c` ile düzeltildi. Gösterim dalının ilk koşusu (48957307137) da bu nedenle geçersizdir.
- k6, `winget` takıldığı için resmî GitHub sürümünden (v2.4.0, SHA-256 doğrulandı) geçici klasörden çalıştırıldı; sisteme kurulmadı.
- Yürütülmedi (Not Run): TC-N-05, TC-UAT-01…05 (insan gerekir).

## Kaldığı yer

F7: BUG-01…03 düzeltmeleri ve CR-01 (kilitlenen teslim kodunun yenilenmesi) `cr/CR-01` dalında; retest + ≥ 5 regresyon; v1.1 raporları; PR-2.

## İnsan yapacak

- [ ] Ekip Üyesi 2'nin adı, numarası ve GitHub hesabı: `[EKİP ÜYESİ 2 – ad, no, GitHub]` yer tutucularını doldur (`docs-src/`, `tools/docs/data/risks.mjs`, sonra `npm run pdf` ve `npm run xlsx`)
- [ ] Takım arkadaşını collaborator olarak ekle
- [ ] STP Bölüm 5'teki açıklama sorularını (A-01…A-11) işverene gönder
- [ ] PR-1 incelemesi (takım arkadaşı, GitHub satır yorumları) ve birleştirme: https://github.com/Tonau0o0/rotayuk/pull/1
- [ ] v1.0 etiketi (PR-1 birleştirildikten sonra): `git tag v1.0 <birleştirme-sha> && git push origin v1.0`
- [ ] UAT grubuna v1.0 kurulumunu ilet (README "Hızlı kurulum"); formlar: `06_Validation/UAT_Report.pdf`, `Usability_Form.pdf`
- [ ] Şablonları doldur: Code_Review_Report, UAT_Report, Usability_Form, Individual_Contributions; AI_Usage_Declaration'ı gözden geçirip onayla
