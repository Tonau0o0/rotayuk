# Retest ve Regresyon Raporu – v1.1

| | |
|---|---|
| **Değişiklik** | BUG-01…BUG-05 düzeltmeleri, inceleme düzeltmeleri, CR-01 ve CR-02 |
| **Karşılaştırma** | v1.0 (`166e17c`) → v1.1 (`107235b`); k6 ve kalıcılık ölçümleri `f9ff487` |
| **Ortam** | v1.0 ile aynı bilgisayar ve aynı araç sürümleri |
| **Ham sonuçlar** | `05_Dynamic_Testing/results/v1.1/` |

## 1. Kapsam seçimi

Plan en az 5 etkilenen testin yeniden yürütülmesini gerektiriyordu. Otomasyon sayesinde **tüm** otomatik testler yeniden çalıştırıldı. Aşağıda önce hata düzeltmelerinin doğrulaması (retest), sonra değişiklikten doğrudan etkilenen testler (regresyon) ayrı verilir.

## 2. Retest: hata düzeltmeleri

<!-- @table rerun v1.1 I-15,S-04,N-03 -->

Üç test de v1.0'da **kalmıştı**. Hatayı gösteren kontrollerin beklenen sonuçları değiştirilmedi, yalnız "bilinen hata" işareti kaldırıldı. TC-I-15'e ayrıca uyumlu değişiklik ve kabul–güncelleme yarışı kontrolleri eklendi.

## 3. Regresyon: değişiklikten etkilenen testler

<!-- @table rerun v1.1 U-08,U-13,U-14,U-15,I-01,I-03,I-04,I-05,I-06,I-12,S-03,S-05,S-08,S-10,N-01 -->

| Değişiklik | Etkilenen testler |
|---|---|
| BUG-01 (oturum çerezi) | N-03 ve oturum kullanan tüm sistem testleri |
| BUG-02 (araç kilidi ve kabul) | U-08, I-03, I-04, I-12, S-03, S-05, S-10 |
| BUG-03 (filtre formu) | S-04, N-01 |
| CR-01 (teslim kodu) | U-13, U-14, U-15, I-05, I-06, S-08 |

## 4. Yeni testler (CR-01)

<!-- @table rerun v1.1 U-24,I-16,S-11 -->

## 5. Tüm sonuçlar

<!-- @table execution v1.1 -->

## 6. Açık hatalar

Yukarıdaki koşulardan sonra elle testte BUG-04 (Low / P3) bulundu; `0e5e4e3` ile düzeltildi ve retest edildi (Bölüm 7). Bilinen açık hata yoktur.

## 7. İnceleme sonrası düzeltmeler

PR #1 ve PR #6 incelemelerinden sonra `cr/CR-01` dalında yapılan değişiklikler. Her düzeltmeden sonra unit + integration testleri çalıştırıldı; son durumda (`0e5e4e3`) 411/411 unit + integration ve 24/24 sistem testi geçti. Ham sonuçlar: `05_Dynamic_Testing/results/v1.1-review/`. Performans (k6) ve kalıcılık testleri bu turda **yeniden çalıştırılmadı**; Bölüm 2–5'teki tablolar bu turdan sonraki son koşuya (`107235b`, Bölüm 8) göre güncellenmiştir.

| Değişen davranış | Commit | Yeni / güncellenen kontrol | Düzeltmeden önce | Sonra | Regresyon (yeniden koşulan) |
|---|---|---|---|---|---|
| İptal 2 saat eşiği kilit alındıktan sonraki saate göre | `62daeed` | TC-I-08: kilit beklerken eşik geçilirse 409 | Fail | Pass | TC-U-16, TC-I-08 |
| Tamamlama ve `completedAt` tek işlemde | `d37d876` | TC-I-07: eski veriyle ikinci çağrı zaman damgasını ezmez | Fail | Pass | TC-I-07, TC-S-09 |
| Teklif kabul yanıtı güncel aracı döner | `c822d30` | TC-I-15: kilit beklerken değişen araç yanıtta görünür | Fail | Pass | TC-I-04, TC-I-12, TC-I-15, TC-S-05 |
| Puan formu yalnız izin verilen durumda (BUG-04) | `0e5e4e3` | TC-S-09: Yolda ve puanladıktan sonra form yok; eski sekmeden gönderim reddedilir | Elle testte Fail | Pass | TC-I-07, TC-S-08, TC-S-09, TC-N-03 (XSS) |

Not: `62daeed` sonrasındaki ilk tam koşuda Vitest işlenmemiş bir hata bildirdi (392/409 test sayıldı, 7 dosyadan 6'sı tamamlandı). Hata ayrıntısı kaydedilmedi; ardından yapılan altı tam koşuda (409/409) ve sonraki koşularda tekrarlanmadı. Nedeni belirlenemedi.

## 8. UAT sonrası: BUG-05 ve CR-02

Son tam koşu (`107235b`): **430/430 unit + integration, 26/26 sistem testi geçti**; lint, tip denetimi ve üretim derlemesi temiz. Ham sonuçlar: `05_Dynamic_Testing/results/v1.1/`.

### 8.1 BUG-05 – onaylı radar bildirimi (UAT-04)

| Kontrol | Düzeltmeden önce | Sonra (`6cb5f4a`) |
|---|---|---|
| TC-I-09: harici servis çalışırken onaylı bildirim rotada; bekleyen ve reddedilen görünmez | Fail | Pass |
| TC-S-07: UAT-04 adımları arayüzden; işaret ve 2 km uyarısı | Yürütülmedi (test düzeltmeyle birlikte yazıldı) | Pass |
| Gerçek OSRM rotası ve işverenin koordinatı (tekil ölçüm) | Rotada 0 nokta | Bildirim rotada; ilk uyarı 1,83 km'de |

Regresyon: TC-I-09 (servis gecikmesi, 503, bağlantı hatası), TC-I-10, TC-U-20, TC-S-06, TC-S-07.

### 8.2 CR-02 – araç doğrulama ve çakışma engeli

<!-- @table rerun v1.1 U-25,I-17,S-12 -->

TC-I-17'nin yeni kuralı sınayan 8 kontrolü uygulamadan önce kaldı, sonra geçti. Etkilenen mevcut testler:

<!-- @table rerun v1.1 I-03,I-04,I-12,I-15,I-16,S-03,S-05,S-08,S-09,S-10,S-11,N-03,N-04 -->

Test altyapısı değişikliği: entegrasyon testlerinin varsayılan aracı artık doğrulanmış; sistem testlerinde her sevkiyat kendi aracını kullanıyor. Önceki testlerin beklenen sonuçları değiştirilmedi.

### 8.3 BUG-03 – UAT-02 retest'i

<!-- @table rerun v1.1 S-04 -->

İşveren BUG-03'ü v1.0'da yeniden gördü; v1.1'deki düzeltme (`c6b920b`) geçiyor.

**İşveren retest'i (BUG-03, BUG-05, CR-02): Not Run.**

**Koşu notu:** önceki tam koşuda (`b03172b`) 22/26 sistem testi geçti. Playwright çalışan süreci TC-S-08 başında çöktü (0xC0000409, v1.0'da da görülen Windows çökmesi); yeniden başlayan süreç test yardımcısının plaka sayacını sıfırladığı için üç test daha plaka çakışmasıyla kaldı. Yardımcı düzeltildi (`107235b`, uygulama kodu değişmedi) ve tüm testler yeniden koşuldu. Çökmenin nedeni bilinmiyor.

## 9. PR #6 ek incelemesi: radar hata yönetimi

BUG-05 düzeltmesi (`6cb5f4a`) yeni bir hata yolu açmıştı: harici radar servisi çalışırken topluluk sorgusu hata verirse `/api/routes` 500 dönüyordu. `dd60dcd` ile rota harici radarlarla döner, hata günlüğe yazılır ve kullanıcıya bilgi notu gösterilir.

| Kontrol | Düzeltmeden önce | Sonra (`dd60dcd`) |
|---|---|---|
| TC-I-09: harici servis başarılı, topluluk sorgusu hatalı (yeni) | Fail (500) | Pass |
| Radar ve rota sağlayıcı testleri (TC-I-09, TC-I-10, TC-I-13) | 19/20 | 20/20 |
| Tüm unit + integration | – | 432/432 |
| TC-S-06, TC-S-07 (BUG-05 senaryosu dahil) | – | 4/4 |

Diğer sistem testleri, k6, kalıcılık, kapsam ve statik ölçüm bu değişiklikten sonra **yeniden çalıştırılmadı**; Execution_Log ve RTM `107235b` koşusuna aittir.

**Kalan sınır:** harici servis ve topluluk sorgusu aynı anda hata verirse rota yine 500 döner. Konaklama noktaları da aynı veritabanından okunduğu için genel bir veritabanı kesintisinde rota zaten üretilemez.
