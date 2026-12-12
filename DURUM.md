# DURUM – RotaYük

_Son güncelleme: F5 ortası (12.12.2026); oturum kullanım sınırında kesildi. Güncel dal: `feature/rotayuk-core`. Aşağıdaki "Kaldığı yer" bölümünden devam edilir._

## Fazlar

| Faz | Durum | Kanıt |
|---|---|---|
| F0 – Gereksinimler ve dizin yapısı | Tamam | `43c4001` |
| F1 – Test planı, risk, test tasarımı, RTM | Tamam | `a6df033` |
| F2 – Prototip iskeleti | Tamam | Prototip testleri: 189 unit, 16 integration geçti; derleme başarılı |
| F3 – Uygulama + unit testler (PR-1) | Tamam | PR #1 (açık, birleştirilmedi); 324 unit test geçti |
| F4 – Integration, kapsam, CI, statik analiz | Kısmen | 70 integration test geçti; CI run 48946903322 ve 48946903985 başarılı; `04_Static_Verification/metrics/{once,sonra}.json`; `05_Dynamic_Testing/Coverage_Report/summary.json`. **Eksik:** `ci-fail-demo` |
| F5 – System, performans, güvenlik | Kısmen | TC-S-01…10, TC-N-03, TC-N-04 Playwright ile yürütüldü; `05_Dynamic_Testing/evidence/`. **Eksik:** TC-N-01, N-02, N-06 ve sonuç kayıtları |
| F6 – v1.0 raporları + README | Bekliyor | – |
| F7 – CR-01, retest, regresyon, v1.1 (PR-2) | Bekliyor | – |

## Alınan kararlar

- **A-11 eklendi:** aynı aracın çakışan tarihlerde birden çok sevkiyata atanması SRS'te kısıtlanmamış; v1.0'da engellenmez, kalan risk olarak raporlanır.
- Doküman üretimi: `tools/docs/` (kaynak veri `data/`, metinler `docs-src/`). PDF, sistemdeki tarayıcı ile üretilir. **Dikkat:** Edge bu makinede eski yolunda artık yok; `tools/docs/build-pdf.mjs` satır 14–15'e Chrome yolu eklenmeden PDF üretilemez.
- Uygulama veritabanı `rotayuk_dev`, integration `rotayuk_test`, system `rotayuk_e2e` (Prisma'nın `migrate reset` koruması aşılmadı; eski `rotayuk` veritabanına dokunulmadı).
- Playwright, kurulu Chrome kanalıyla çalışır. Kanıt görüntüleri yalnız `EVIDENCE=1` ile yazılır.
- Kapsam: hedef kapsam daraltılmadı. Unit + integration tek başına statement %59,35 / branch %48,49 (arayüzü çalıştırmaz); system testleriyle birleşik statement %96,54 / branch %86,45 (`npm run coverage:full`, aynı Istanbul enstrümantasyonu).
- Bilinen kısıtlar: önerilen tesis mola noktasının 15 km ilerisinde olabilir; 5 yanlış koddan sonra sevkiyat yalnız yönetici iptaliyle kapanır (CR-01 adayı, v1.0'da biliniyordu).

## Başarısız / Blocked testler

| Kayıt | Durum |
|---|---|
| BUG-01 (Issue #2, high) çıkıştan sonra oturum açık kalıyor | Açık; TC-N-03 v1.0 = **Fail**. Betikle 19/20 tekrarlandı; kalıcı otomatik test henüz yazılmadı |
| BUG-02 (Issue #3, high) eşleşmiş araç değiştirilip BR-02 aşılabiliyor | Açık; keşif testi, otomatik test yok |
| BUG-03 (Issue #4, low) filtre temizle formu sıfırlamıyor | Açık; TC-S-04 bu alanları denetlemiyor, genişletilmeli |

Koşu notları (raporda aynen belirtilecek):
- İlk system koşusu: 20/21 geçti. TC-S-08, Playwright çalışan süreci çöktüğü için (0xC0000409) yürütülemedi; tek başına 3/3 geçti, sonraki tam koşuda da geçti.
- Kapsam koşusu: 20/21 geçti. Kalan test (`auth.spec.ts`) BUG-01 nedeniyle başarısız; zamanlamaya bağlı olduğundan ilk koşuda geçmişti.
- Yürütülmedi (Not Run): TC-N-01, TC-N-02, TC-N-05, TC-N-06, TC-UAT-01…05.

## Kaldığı yer (sırayla)

1. `03_Application` içinde `npm run db:local` (veritabanı durduruldu), ardından `npm run build`.
2. F4: `ci-fail-demo` dalında açıkça etiketli kontrollü başarısız CI koşusu.
3. F5: k6 kur (`winget install k6`; olmazsa Blocked) ve TC-N-01/N-02; tekil OSRM ölçümü; TC-N-06 kalıcılık betiği; BUG-01…03 için otomatik testler.
4. `tools/docs/data/executions.json` dosyasını gerçek sonuçlarla doldur; Execution_Log ve RTM'yi yeniden üret. **Şu an tablolarda v1.0 satırlarının tümü hâlâ Not Run.**
5. F6: Bölüm 8.3 raporları, Bug_Report.xlsx, şablonlar, README (henüz hiçbiri yazılmadı).
6. F7: `fix/BUG-01`…`03`, `cr/CR-01`, retest + ≥ 5 regresyon, v1.1 raporları, PR-2.

## İnsan yapacak

- [ ] Ekip Üyesi 2'nin adı, numarası ve GitHub hesabı: `[EKİP ÜYESİ 2 – ad, no, GitHub]` yer tutucularını doldur (`docs-src/`, `tools/docs/data/risks.mjs`, sonra `npm run pdf` ve `npm run xlsx`)
- [ ] Takım arkadaşını collaborator olarak ekle
- [ ] STP Bölüm 5'teki açıklama sorularını (A-01…A-11) işverene gönder
- [ ] PR-1 incelemesi (takım arkadaşı, GitHub satır yorumları) ve birleştirme: https://github.com/Tonau0o0/rotayuk/pull/1
- [ ] v1.0 etiketi (F6 bittikten ve birleştirmeden sonra): `git tag v1.0 <birleştirme-sha> && git push origin v1.0`
- [ ] UAT grubuna v1.0 kurulumunu ilet (README F6'da yazılacak)
