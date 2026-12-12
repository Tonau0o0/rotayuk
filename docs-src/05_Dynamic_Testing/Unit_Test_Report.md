# Birim Test Raporu – RotaYük

| | |
|---|---|
| **Sürüm** | v1.0 (Bölüm 1–4) ve v1.1 (Bölüm 5) |
| **Nesne** | `03_Application/src/lib` altındaki saf iş kuralı fonksiyonları ve Zod doğrulama şemaları |
| **Araç** | Vitest 5, `npm test` |
| **Ham sonuç** | `05_Dynamic_Testing/results/v1.0/vitest.json` |
| **Testler** | `03_Application/tests/unit/` |

## 1. Yaklaşım

İş kuralları (BR-01…06) çerçeveden bağımsız saf fonksiyonlara ayrıldı. Böylece sınır değerleri, karar tabloları ve durum makinesinin tamamı veritabanı veya tarayıcı olmadan sınanabiliyor. Durum geçişi testleri yalnız seçilmiş örnekleri değil, **tüm durum × olay çiftlerini** kapsar: tabloda olanlar beklenen hedefe gider, olmayanların tümü `INVALID_TRANSITION` döner.

Tasarım teknikleri ve test verileri STP Bölüm 8'de, ayrıntılı adımlar `Test_Cases.xlsx` içindedir. Zamana bağlı kurallarda (iptal, yükleme tarihi) "şimdi" parametre olarak verilir; test sonucu saate bağlı değildir.

## 2. Sonuçlar

<!-- @table results TC-U- v1.0 -->

Her test ID'si birden çok kontrol içerir (sınırın altı, kendisi, üstü gibi). ID'nin geçmesi için tüm kontrolleri geçmelidir.

## 3. Kapsam

İş kuralı katmanının kapsamı için `Coverage_Report/summary-v1.0.json` dosyasına ve Entegrasyon Test Raporu Bölüm 4'e bakınız.

## 4. Değerlendirme

- Hedef ≥ 15 otomatik birim testi idi; 23 test ID'si yürütüldü.
- Birim testleri BUG-02'yi yakalayamadı: `checkCompatibility` doğru çalışıyor, hata bu fonksiyonun araç güncellenirken **çağrılmamasında**. Bu tür eksikler entegrasyon seviyesinde aranmalıdır.

## 5. v1.1 sonuçları

CR-01 için TC-U-24, CR-02 için TC-U-25 eklendi; diğer testler değişmeden yeniden çalıştırıldı.

<!-- @table results TC-U- v1.1 -->
