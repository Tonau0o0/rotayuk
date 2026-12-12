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

BUG-04 (Low / P3): puanlama formu gönderimden sonra ekranda kalıyor, sayfa yeniden yüklenince de boş olarak tekrar görünüyor (ilk "yenileyince kayboluyor" gözlemi yanlıştı). Yukarıdaki koşulardan sonra elle testte bulundu; düzeltilmedi, retest `Not Run`.
