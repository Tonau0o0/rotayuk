# V&V Özet Raporu – RotaYük

| | |
|---|---|
| **Sürümler** | v1.0 (`166e17c`), v1.1 (`f9ff487`) |
| **Temel** | SRS v1.0, STP v1.2 |
| **Ayrıntı** | `Quality_Metrics_Report.pdf`, `Traceability_Matrix.xlsx` |

## 1. Sonuç

**v1.1'de otomatik testlerin tümü geçiyor; ancak doğrulama ve geçerleme tamamlanmış değildir.** Bağımsız kod incelemesi, UAT ve kullanılabilirlik oturumu yapılmadı. Bu nedenle ürünün kullanıcı ihtiyacını karşıladığı henüz **geçerlenmemiştir**. Sürüm, bu üç etkinlik için hazırdır.

v1.0 üç hata nedeniyle (ikisi yüksek önemde) STP çıkış kriterlerini karşılamıyordu; üçü de v1.1'de düzeltildi ve retest'ten geçti. v1.1'de elle testte bulunan düşük önemdeki BUG-04 **açıktır**; düzeltmesi ertelendi.

## 2. Yürütme özeti

### v1.0

<!-- @table execution v1.0 -->

### v1.1

<!-- @table execution v1.1 -->

## 3. Çıkış kriterleri (STP Bölüm 16)

| Kriter | v1.0 | v1.1 |
|---|---|---|
| Tüm gereksinimler en az bir testle yürütüldü | Hayır: NFR-06 insan katılımcı bekliyor | Hayır: NFR-06 insan katılımcı bekliyor |
| Açık kritik hata yok | Evet (2 yüksek, 1 düşük açık) | Evet (1 düşük açık: BUG-04) |
| Yürütülen testlerin ≥ %95'i Pass | **Hayır** (Bölüm 2) | Evet (Bölüm 2) |
| Statement ≥ %80, branch ≥ %70 | Evet, birleşik ölçümde | Evet, birleşik ölçümde |

**NFR-06 için gerekçe:** ölçüt gerçek kullanıcı gözlemi ister; otomatik testle veya ekip tarafından doldurularak karşılanamaz. Form hazırdır (`Usability_Form.pdf`).

## 4. Hatalar

<!-- @table bugs -->

Durum "Resolved": düzeltme `cr/CR-01` dalındadır ve retest geçmiştir; PR-2 birleştirilince kapanır.

**Açık hatalar (v1.1):** BUG-04 (Low / P3): puanlama formu gönderimden sonra ekranda kalıyor ve sayfa yeniden yüklenince tekrar görünüyor. Mükerrer kayıt oluşmaz; sunucu ikinci puanı reddeder.

## 5. Kalan riskler

| Risk | Etki | Öneri |
|---|---|---|
| Bağımsız inceleme ve UAT yapılmadı | Geliştiricinin göremediği hatalar kalabilir; kod ve testleri aynı araç yazdı | Teslimden önce PR incelemesi ve UAT |
| A-11: aynı araç çakışan iki sevkiyata atanabilir | Taşıyıcı tutamayacağı iki iş alabilir | İşverene sorulmalı |
| Önerilen tesis mola noktasının 15 km ilerisinde olabilir | Sürüş, seçilen aralığı birkaç dakika aşabilir | İşverene bildirilmeli |
| Gerçek radar servisi yok (A-03) | Uyarılar gerçek trafiği yansıtmaz | Canlıya geçmeden sağlayıcı seçilmeli |
| Rota süreleri binek araca göre | Ağır vasıtada süre uzar, mola yeri kayar | Kamyon profilli rota servisi |
| Çıkış yalnız tarayıcıdaki çerezi siler | Kopyalanmış bir oturum çerezi 7 gün geçerli kalır | Sunucu taraflı oturum iptali |
| Performans tek bilgisayarda ölçüldü | Gerçek ortam değerleri farklı olur | Hedef ortamda yeniden ölçüm |
