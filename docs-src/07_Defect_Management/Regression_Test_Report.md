# Retest ve Regresyon Raporu – v1.1

| | |
|---|---|
| **Değişiklik** | BUG-01, BUG-02, BUG-03 düzeltmeleri ve CR-01 |
| **Karşılaştırma** | v1.0 (`166e17c`) → v1.1 (`f9ff487`) |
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

PR #1 ve PR #6 incelemelerinden sonra `cr/CR-01` dalında yapılan değişiklikler. Her düzeltmeden sonra unit + integration testleri çalıştırıldı; son durumda (`0e5e4e3`) 411/411 unit + integration ve 24/24 sistem testi geçti. Ham sonuçlar: `05_Dynamic_Testing/results/v1.1-review/`. Performans (k6) ve kalıcılık testleri bu turda **yeniden çalıştırılmadı**; Bölüm 2–5'teki tablolar `f9ff487` koşusuna aittir.

| Değişen davranış | Commit | Yeni / güncellenen kontrol | Düzeltmeden önce | Sonra | Regresyon (yeniden koşulan) |
|---|---|---|---|---|---|
| İptal 2 saat eşiği kilit alındıktan sonraki saate göre | `62daeed` | TC-I-08: kilit beklerken eşik geçilirse 409 | Fail | Pass | TC-U-16, TC-I-08 |
| Tamamlama ve `completedAt` tek işlemde | `d37d876` | TC-I-07: eski veriyle ikinci çağrı zaman damgasını ezmez | Fail | Pass | TC-I-07, TC-S-09 |
| Teklif kabul yanıtı güncel aracı döner | `c822d30` | TC-I-15: kilit beklerken değişen araç yanıtta görünür | Fail | Pass | TC-I-04, TC-I-12, TC-I-15, TC-S-05 |
| Puan formu yalnız izin verilen durumda (BUG-04) | `0e5e4e3` | TC-S-09: Yolda ve puanladıktan sonra form yok; eski sekmeden gönderim reddedilir | Elle testte Fail | Pass | TC-I-07, TC-S-08, TC-S-09, TC-N-03 (XSS) |

Not: `62daeed` sonrasındaki ilk tam koşuda Vitest işlenmemiş bir hata bildirdi (392/409 test sayıldı, 7 dosyadan 6'sı tamamlandı). Hata ayrıntısı kaydedilmedi; ardından yapılan altı tam koşuda (409/409) ve sonraki koşularda tekrarlanmadı. Nedeni belirlenemedi.
