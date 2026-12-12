# V&V Özet Raporu – RotaYük

| | |
|---|---|
| **Sürümler** | v1.0 (`166e17c`), v1.1 (`f9ff487`) |
| **Temel** | SRS v1.0, STP v1.2 |
| **Ayrıntı** | `Quality_Metrics_Report.pdf`, `Traceability_Matrix.xlsx` |

## 1. Sonuç

**v1.1'de otomatik testlerin tümü geçiyor; ancak doğrulama ve geçerleme tamamlanmış değildir.** Ekip arkadaşı PR-1 ve PR-2'yi inceledi (8 bulgu, `Code_Review_Report.pdf`); birleştirme onayı henüz verilmedi. UAT ve kullanılabilirlik oturumu yapılmadı. Bu nedenle ürünün kullanıcı ihtiyacını karşıladığı henüz **geçerlenmemiştir**. Sürüm, bu iki etkinlik için hazırdır.

v1.0 üç hata nedeniyle (ikisi yüksek önemde) STP çıkış kriterlerini karşılamıyordu; üçü de v1.1'de düzeltildi ve retest'ten geçti. v1.1'de elle testte bulunan düşük önemdeki BUG-04 de düzeltildi. İnceleme sonrası düzeltmeler `0e5e4e3` üzerinde doğrulandı (`Regression_Test_Report.pdf` Bölüm 7); aşağıdaki tablolar `f9ff487` koşusuna aittir.

## 2. Yürütme özeti

### v1.0

<!-- @table execution v1.0 -->

### v1.1

<!-- @table execution v1.1 -->

## 3. Çıkış kriterleri (STP Bölüm 16)

| Kriter | v1.0 | v1.1 |
|---|---|---|
| Tüm gereksinimler en az bir testle yürütüldü | Hayır: NFR-06 insan katılımcı bekliyor | Hayır: NFR-06 insan katılımcı bekliyor |
| Açık kritik hata yok | Evet (2 yüksek, 1 düşük açık) | Evet (açık hata yok) |
| Yürütülen testlerin ≥ %95'i Pass | **Hayır** (Bölüm 2) | Evet (Bölüm 2) |
| Statement ≥ %80, branch ≥ %70 | Evet, birleşik ölçümde | Evet, birleşik ölçümde |

**NFR-06 için gerekçe:** ölçüt gerçek kullanıcı gözlemi ister; otomatik testle veya ekip tarafından doldurularak karşılanamaz. Form hazırdır (`Usability_Form.pdf`).

## 4. Hatalar

<!-- @table bugs -->

Durum "Resolved": düzeltme `cr/CR-01` dalındadır ve retest geçmiştir; PR-2 birleştirilince kapanır.

**Açık hatalar (v1.1):** bilinen açık hata yok.

## 5. Kalan riskler

| Risk | Etki | Öneri |
|---|---|---|
| UAT yapılmadı; inceleme onayı bekliyor | Geliştiricinin göremediği hatalar kalabilir; kod ve testleri aynı araç yazdı | Teslimden önce UAT ve PR onayı |
| Yenilenen teslim kodu daha önce geçersiz kılınmış bir kodla aynı olabilir (**kabul edildi, v1.2'ye ertelendi**) | Olasılık, üç yenilemenin tamamını kullanan sevkiyat başına yaklaşık 3 / 1.000.000; eski kodu bilen kişi teslimi yeni kod olmadan onaylayabilir. Etki düşük | v1.2'de kod geçmişi tutulup yeni kod buna karşı denetlenmeli (migration gerekir) |
| Teklif oluşturma ve kabulde yükleme tarihi, kilit beklemesinden önce alınan saatle denetleniyor | Yükleme anına saniyeler kala gelen istek geçmiş tarihli ilanda işlem yapabilir | İptaldeki düzeltme v1.2'de buraya da uygulanmalı |
| A-11: aynı araç çakışan iki sevkiyata atanabilir | Taşıyıcı tutamayacağı iki iş alabilir | İşverene sorulmalı |
| Önerilen tesis mola noktasının 15 km ilerisinde olabilir | Sürüş, seçilen aralığı birkaç dakika aşabilir | İşverene bildirilmeli |
| Gerçek radar servisi yok (A-03) | Uyarılar gerçek trafiği yansıtmaz | Canlıya geçmeden sağlayıcı seçilmeli |
| Rota süreleri binek araca göre | Ağır vasıtada süre uzar, mola yeri kayar | Kamyon profilli rota servisi |
| Çıkış yalnız tarayıcıdaki çerezi siler | Kopyalanmış bir oturum çerezi 7 gün geçerli kalır | Sunucu taraflı oturum iptali |
| Performans tek bilgisayarda ölçüldü | Gerçek ortam değerleri farklı olur | Hedef ortamda yeniden ölçüm |
