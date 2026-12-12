# Retest ve Regresyon Raporu – v1.1

| | |
|---|---|
| **Değişiklik** | BUG-01…BUG-05 düzeltmeleri, inceleme düzeltmeleri, CR-01 ve CR-02 |
| **Karşılaştırma** | v1.0 (`166e17c`) → v1.1 (`aeb0411`, `main`) |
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

## 6. Son koşu ve açık hatalar

Bölüm 2–5 ve 8'deki tablolar, birleştirmelerden sonra `main` üzerinde (`aeb0411`) tek turda yapılan son koşudan üretilir: **432/432 unit + integration, 26/26 sistem testi geçti**; k6, kalıcılık, kapsam ve statik ölçüm aynı turda yenilendi. Bölüm 7–9 ayrıca her değişikliğin kendi "önce / sonra" kaydını verir.

Bilinen açık hata yoktur.

## 7. İnceleme sonrası düzeltmeler

PR #1 ve PR #6 incelemelerinden sonra yapılan değişiklikler. Her düzeltmeden sonra unit + integration testleri çalıştırıldı. Ara koşunun ham çıktısı: `05_Dynamic_Testing/results/v1.1-review/`.

| Değişen davranış | Commit | Yeni / güncellenen kontrol | Düzeltmeden önce | Sonra | Regresyon (yeniden koşulan) |
|---|---|---|---|---|---|
| İptal 2 saat eşiği kilit alındıktan sonraki saate göre | `62daeed` | TC-I-08: kilit beklerken eşik geçilirse 409 | Fail | Pass | TC-U-16, TC-I-08 |
| Tamamlama ve `completedAt` tek işlemde | `d37d876` | TC-I-07: eski veriyle ikinci çağrı zaman damgasını ezmez | Fail | Pass | TC-I-07, TC-S-09 |
| Teklif kabul yanıtı güncel aracı döner | `c822d30` | TC-I-15: kilit beklerken değişen araç yanıtta görünür | Fail | Pass | TC-I-04, TC-I-12, TC-I-15, TC-S-05 |
| Puan formu yalnız izin verilen durumda (BUG-04) | `0e5e4e3` | TC-S-09: Yolda ve puanladıktan sonra form yok; eski sekmeden gönderim reddedilir | Elle testte Fail | Pass | TC-I-07, TC-S-08, TC-S-09, TC-N-03 (XSS) |

Not: `62daeed` sonrasındaki ilk tam koşuda Vitest işlenmemiş bir hata bildirdi (392/409 test sayıldı, 7 dosyadan 6'sı tamamlandı). Hata ayrıntısı kaydedilmedi; ardından yapılan altı tam koşuda (409/409) ve sonraki koşularda tekrarlanmadı. Nedeni belirlenemedi.

## 8. UAT sonrası: BUG-05 ve CR-02

Bu bölümdeki tabloların sonuçları Bölüm 6'daki son koşuya aittir.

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

**Koşu notu:** CR-02 sonrasındaki ilk tam koşuda (`b03172b`) 22/26 sistem testi geçti. Playwright çalışan süreci TC-S-08 başında çöktü (0xC0000409, v1.0'da da görülen Windows çökmesi); yeniden başlayan süreç test yardımcısının plaka sayacını sıfırladığı için üç test daha plaka çakışmasıyla kaldı. Yardımcı düzeltildi (uygulama kodu değişmedi); sonraki tam koşularda 26/26 geçti. Çökmenin nedeni bilinmiyor.

## 9. PR #6 ek incelemesi: radar hata yönetimi

BUG-05 düzeltmesi (`6cb5f4a`) yeni bir hata yolu açmıştı: harici radar servisi çalışırken topluluk sorgusu hata verirse `/api/routes` 500 dönüyordu. `dd60dcd` ile rota harici radarlarla döner, hata günlüğe yazılır ve kullanıcıya bilgi notu gösterilir.

| Kontrol | Düzeltmeden önce | Sonra (`dd60dcd`) |
|---|---|---|
| TC-I-09: harici servis başarılı, topluluk sorgusu hatalı (yeni) | Fail (500) | Pass |
| Radar ve rota sağlayıcı testleri (TC-I-09, TC-I-10, TC-I-13) | 19/20 | 20/20 |
| TC-S-06, TC-S-07 (BUG-05 senaryosu dahil) | – | 4/4 |

Değişiklik, Bölüm 6'daki son koşuya dahildir.

**Kalan sınır:** harici servis ve topluluk sorgusu aynı anda hata verirse rota yine 500 döner. Konaklama noktaları da aynı veritabanından okunduğu için genel bir veritabanı kesintisinde rota zaten üretilemez.
