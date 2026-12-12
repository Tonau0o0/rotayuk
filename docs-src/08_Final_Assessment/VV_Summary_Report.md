# V&V Özet Raporu – RotaYük

| | |
|---|---|
| **Sürümler** | v1.0 (`166e17c`), v1.1 (`107235b`; k6, kalıcılık, kapsam ve statik ölçüm `f9ff487`) |
| **Temel** | SRS v1.0, STP v1.4 |
| **Ayrıntı** | `Quality_Metrics_Report.pdf`, `Traceability_Matrix.xlsx` |

## 1. Sonuç

**v1.1'de otomatik testlerin tümü geçiyor; ancak geçerleme tamamlanmış değildir.** İşveren v1.0'ı **koşullu kabul** etti: UAT'ta 3 Pass, 2 Fail (%60). İki hata (BUG-03, BUG-05) ve işverenin iki kural değişikliği (CR-02) v1.1'de giderildi, fakat işveren v1.1'i henüz yeniden test etmedi. Kullanılabilirlik 5 katılımcıdan 1'iyle ölçüldü; NFR-06 doğrulanmadı. Ekip arkadaşı PR-1 ve PR-2'yi inceledi (8 bulgu, `Code_Review_Report.pdf`); birleştirme onayı henüz verilmedi ve inceleme BUG-05 ile CR-02'yi kapsamıyor.

v1.0, ekibin bulduğu üç hata ve UAT'ta bulunan BUG-05 nedeniyle STP çıkış kriterlerini karşılamıyordu. Bilinen beş hatanın tümü v1.1'de düzeltildi ve ekip içi retest'ten geçti (`Regression_Test_Report.pdf`).

## 2. Yürütme özeti

### v1.0

<!-- @table execution v1.0 -->

### v1.1

<!-- @table execution v1.1 -->

## 3. Çıkış kriterleri (STP Bölüm 16)

| Kriter | v1.0 | v1.1 |
|---|---|---|
| Tüm gereksinimler en az bir testle yürütüldü | Hayır: NFR-06 kısmi (1/5 katılımcı) | Hayır: NFR-06 kısmi (1/5 katılımcı) |
| Açık kritik hata yok | Evet (2 yüksek, 1 orta, 1 düşük açık) | Evet (bilinen açık hata yok) |
| Yürütülen testlerin ≥ %95'i Pass | **Hayır** (Bölüm 2) | Evet (Bölüm 2) |
| Statement ≥ %80, branch ≥ %70 | Evet, birleşik ölçümde | Evet, birleşik ölçümde |

**NFR-06 için gerekçe:** ölçüt en az 4/5 katılımcı ister; K1 üç görevi de ölçüt içinde tamamladı, dört katılımcı daha gerekiyor (`Usability_Form_Isveren.pdf`).

## 4. Hatalar

<!-- @table bugs -->

Durum "Resolved": düzeltme `cr/CR-01` dalındadır ve retest geçmiştir; PR-2 birleştirilince kapanır.

**Açık hatalar (v1.1):** bilinen açık hata yok.

## 5. Kalan riskler

| Risk | Etki | Öneri |
|---|---|---|
| v1.1 için işveren retest'i ve inceleme onayı bekliyor | İşverenin göreceği yeni sorunlar kalabilir; kod ve testleri aynı araç yazdı | Teslimden önce işveren retest'i ve PR onayı |
| Yenilenen teslim kodu daha önce geçersiz kılınmış bir kodla aynı olabilir (**kabul edildi, v1.2'ye ertelendi**) | Olasılık, üç yenilemenin tamamını kullanan sevkiyat başına yaklaşık 3 / 1.000.000; eski kodu bilen kişi teslimi yeni kod olmadan onaylayabilir. Etki düşük | v1.2'de kod geçmişi tutulup yeni kod buna karşı denetlenmeli (migration gerekir) |
| Teklif oluşturma ve kabulde yükleme tarihi, kilit beklemesinden önce alınan saatle denetleniyor | Yükleme anına saniyeler kala gelen istek geçmiş tarihli ilanda işlem yapabilir | İptaldeki düzeltme v1.2'de buraya da uygulanmalı |
| A-11 kuralının yorumu onaylanmadı (tarih yerine aktif sevkiyat) | İleri tarihli ikinci iş, ilk sevkiyat bitmeden kabul edilemez | İşverene sorulmalı (CR-02) |
| Sentetik radar noktaları gerçek yolların çoğunda 1 km koridorunun dışında kalıyor | Harici radar işaretleri birçok OSRM rotasında görünmez (ölçülen 4 rotanın 3'ünde 0) | Gerçek sağlayıcı veya yola oturtulmuş veri |
| Önerilen tesis mola noktasının 15 km ilerisinde olabilir | Sürüş, seçilen aralığı birkaç dakika aşabilir | İşverene bildirilmeli |
| Gerçek radar servisi yok (A-03) | Uyarılar gerçek trafiği yansıtmaz | Canlıya geçmeden sağlayıcı seçilmeli |
| Rota süreleri binek araca göre | Ağır vasıtada süre uzar, mola yeri kayar | Kamyon profilli rota servisi |
| Çıkış yalnız tarayıcıdaki çerezi siler | Kopyalanmış bir oturum çerezi 7 gün geçerli kalır | Sunucu taraflı oturum iptali |
| Performans tek bilgisayarda ölçüldü | Gerçek ortam değerleri farklı olur | Hedef ortamda yeniden ölçüm |
