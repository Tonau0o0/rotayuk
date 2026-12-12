# V&V Özet Raporu – RotaYük

| | |
|---|---|
| **Sürümler** | v1.0 (`166e17c`), v1.1 (`aeb0411`; uygulama kodu birleştirme commit'i `479e9c7` ile aynı) |
| **Temel** | SRS v1.0, STP v1.5 |
| **Ayrıntı** | `Quality_Metrics_Report.pdf`, `Traceability_Matrix.xlsx` |

## 1. Sonuç

**v1.1'de otomatik testlerin tümü geçiyor; ancak geçerleme tamamlanmış değildir.** İşveren v1.0'ı **koşullu kabul** etti: UAT'ta 3 Pass, 2 Fail (%60). İki hata (BUG-03, BUG-05) ve işverenin iki kural değişikliği (CR-02) v1.1'de giderildi, fakat işveren v1.1'i henüz yeniden test etmedi. Kullanılabilirlik 5 katılımcıdan 1'iyle ölçüldü; NFR-06 doğrulanmadı. Eray Selçuk ERNA PR #1 ve PR #6'yı inceledi (9 bulgu) ve ikisini de onayladı; PR #1, #6 ve #8 `main`'e birleştirildi (`Code_Review_Report.pdf`).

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

**NFR-06 için gerekçe:** ölçüt en az 4/5 katılımcı ister; K1 üç görevi de ölçüt içinde tamamladı, dört katılımcı daha gerekiyor (`Usability_Form_Isveren.pdf`). TC-N-05, v1.0 kaydında `Blocked`, v1.1 için `Not Run` durumundadır.

## 4. Hatalar

<!-- @table bugs -->

"Closed": düzeltme `main`'dedir ve Issue kapanmıştır. "Resolved": düzeltme `main`'dedir ve ekip retest'i geçmiştir, Issue açıktır. BUG-03 ve BUG-05 için işveren retest'i yapılmadı.

**Açık hatalar (v1.1):** bilinen açık hata yok.

## 5. Kalan riskler ve açık işler

### Açık işler

| İş | Durum | Sorumlu |
|---|---|---|
| UAT-02 (BUG-03), UAT-04 (BUG-05) ve CR-02 için v1.1 retest'i | Not Run; adımlar `UAT_Report.pdf` Bölüm 3'te | İşveren |
| A-11 yorumu (tarih yerine aktif sevkiyat) ve A-12 (401 / 403) | Yanıt bekleniyor | İşveren |
| Eksik onay ve imzalar: İ. H. Vardar, M. Uğurlu; işveren belgelerindeki imza alanları; CR belgelerinin geliştirici satırı | Bekleniyor | İşveren, ekip |
| TC-N-05 kullanılabilirlik | Blocked, 1/5 katılımcı; dört kişi daha gerekli | Ekip, işveren |

### Kalan riskler

| Risk | Etki | Öneri |
|---|---|---|
| v1.1 işveren tarafından test edilmedi | İşverenin göreceği yeni sorunlar kalabilir; kod ve testleri aynı araç yazdı | Teslimden önce retest |
| Harici radar servisi ve topluluk sorgusu aynı anda hata verebilir | Rota isteği 500 döner. Tek başına her iki hata da karşılanıyor | v1.2'de radar verisi olmadan rota döndürülmeli |
| Teklif oluşturma ve kabulde yükleme tarihi, kilitten önce okunan saatle denetleniyor | Yükleme anına saniyeler kala gelen istek geçmiş tarihli ilanda işlem yapabilir | İptaldeki düzeltme v1.2'de buraya da uygulanmalı |
| Yenilenen teslim kodu daha önce geçersiz kılınmış bir kodla aynı olabilir (**kabul edildi, v1.2'ye ertelendi**) | Üç yenilemeyi de kullanan sevkiyat başına yaklaşık 3 / 1.000.000; eski kodu bilen kişi teslimi yeni kod olmadan onaylayabilir | v1.2'de kod geçmişi denetlenmeli (migration gerekir) |
| A-11 kuralı tarihe bakmaz | İleri tarihli ikinci iş, ilk sevkiyat bitmeden kabul edilemez | İşveren tarih tabanlı kural isterse yeni CR |
| Test süreci Windows'ta ara sıra 0xC0000409 ile çöküyor; neden bilinmiyor | Koşu yarıda kalabilir | Çöken koşu geçersiz sayılıp yinelenmeli; CI (Linux) sonucu esas alınmalı |
| Sentetik radar noktaları gerçek yolların çoğunda 1 km koridorunun dışında kalıyor | Harici radar işaretleri birçok OSRM rotasında görünmez (ölçülen 4 rotanın 3'ünde 0) | Gerçek sağlayıcı veya yola oturtulmuş veri |
| Önerilen tesis mola noktasının 15 km ilerisinde olabilir | Sürüş, seçilen aralığı birkaç dakika aşabilir | İşverene bildirilmeli |
| Gerçek radar servisi yok (A-03) | Uyarılar gerçek trafiği yansıtmaz | Canlıya geçmeden sağlayıcı seçilmeli |
| Rota süreleri binek araca göre | Ağır vasıtada süre uzar, mola yeri kayar | Kamyon profilli rota servisi |
| Çıkış yalnız tarayıcıdaki çerezi siler | Kopyalanmış bir oturum çerezi 7 gün geçerli kalır | Sunucu taraflı oturum iptali |
| Performans tek bilgisayarda ölçüldü | Gerçek ortam değerleri farklı olur | Hedef ortamda yeniden ölçüm |
