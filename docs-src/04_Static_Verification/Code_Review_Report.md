# Kod İnceleme Raporu – RotaYük

> İnceleme yorumları GitHub'daki gerçek kayıtlardan aktarılmıştır. Yazar yanıtları ve düzeltmeler Claude Code ile hazırlanmıştır. Kontrol listesi, inceleme süresi ve nihai onay **insanlar tarafından doldurulacaktır**.

## 1. İncelenen değişiklikler

| PR | Konu | Yazar | İnceleyen | Tarih | İncelenen commit | GitHub durumu |
|---|---|---|---|---|---|---|
| [PR-1](https://github.com/Tonau0o0/rotayuk/pull/1) | v1.0 çekirdek uygulama (FR-01…12) | Tunahan Karabulut | Foq-XIII | 12.12.2026 | `0f62d8a` | **Approved** (12.12.2026, tarihsel v1.0 sürümü olarak) |
| [PR-2](https://github.com/Tonau0o0/rotayuk/pull/6) | v1.1: hata düzeltmeleri ve CR-01 | Tunahan Karabulut | Foq-XIII | 12.12.2026 | `e0c2d4b`; ek yorum `bd0da6b` üzerinde | Commented (onay verilmedi) |

## 2. İnceleme odağı (risk öncelikli)

| Sıra | Dosya | Bakılacak nokta | Risk |
|---|---|---|---|
| 1 | `src/server/services/offer-service.ts` | Kabul işleminde kilit sırası, tek işlem, kodun taşıyıcıya sızmaması | R-05, R-07 |
| 2 | `src/server/services/shipment-service.ts` | Teslim kodu deneme sayacı, iptal, puanlama | R-06 |
| 3 | `src/lib/domain/` | Durum makinesi ve karar tabloları SRS ile aynı mı | R-06 |
| 4 | `src/server/dto.ts` | Hangi role hangi alan dönüyor | R-04 |
| 5 | `src/auth.config.ts`, `src/proxy.ts` | Oturum ve rol denetimi (BUG-01) | R-04 |

## 3. Kontrol listesi

| Madde | Uygun / Değil | Not |
|---|---|---|
| Her API ucunda oturum, rol ve sahiplik denetimi var | | |
| Girdiler sunucuda doğrulanıyor | | |
| Hata yanıtları iç ayrıntı sızdırmıyor | | |
| Durum değişiklikleri yalnız durum makinesi üzerinden yapılıyor | | |
| Eşzamanlı istekler veri bütünlüğünü bozmuyor | | |
| İsimlendirme ve sorumluluk ayrımı anlaşılır | | |
| Testler davranışı doğruluyor, uygulama ayrıntısını değil | | |
| Depoda gizli bilgi veya gerçek kişisel veri yok | | |

## 4. Bulgular ve kararlar

Önem sütunu yazarın değerlendirmesidir; inceleyen önem derecesi belirtmemiştir. Bütün düzeltmeler `cr/CR-01` (v1.1) dalındadır; v1.0 (`0f62d8a`) değiştirilmemiştir.

| No | PR / dosya:satır | Bulgu | Önem | Karar ve yanıt | Commit | Yorum |
|---|---|---|---|---|---|---|
| 1 | PR-1 `vehicle-service.ts:19` | Aktif sevkiyattaki araç güncellenince uyumluluk denetlenmeli; kabul ve güncelleme aynı araç satırını kilitlemeli | Büyük | Kabul. İncelemeden önce BUG-02 olarak düzeltilmişti; iki yol da `lockVehicle` kullanıyor, ek kilit gerekmedi | `b345057` | [r4899447488](https://github.com/Tonau0o0/rotayuk/pull/1#discussion_r4899447488) |
| 2 | PR-1 `delivery-code.ts:26` | Kilitlenen kod teslimi tıkıyor; sınırlı kod yenileme | Büyük | Kabul. CR-01 ile çözülmüştü | `2b11b38` | [r4899451768](https://github.com/Tonau0o0/rotayuk/pull/1#discussion_r4899451768) |
| 3 | PR-1 `shipment-service.ts:141` | İptal saati kilit beklemesinden önce alınıyor | Küçük | Kabul, düzeltildi | `62daeed` | [r4899461105](https://github.com/Tonau0o0/rotayuk/pull/1#discussion_r4899461105) |
| 4 | PR-1 `shipments/[id]/page.tsx:145` | Puan formu izin verilmeyen durumlarda görünüyor | Küçük | Kabul, düzeltildi (BUG-04) | `0e5e4e3` | [r4899464073](https://github.com/Tonau0o0/rotayuk/pull/1#discussion_r4899464073) |
| 5 | PR-1 `shipment-service.ts:178` | Anonim konum isteği 401, BR-06 ise 403 diyor | Küçük | Kod değişmedi. Oturumsuz 401 (NFR-03), oturumlu yetkisiz 403 (BR-06); STP'ye A-12 eklendi | – | [r4899466990](https://github.com/Tonau0o0/rotayuk/pull/1#discussion_r4899466990) |
| 6 | PR-1 `shipment-service.ts:50` | Durum ve `completedAt` ayrı yazılıyor | Küçük | Kabul, düzeltildi | `d37d876` | [r4899472512](https://github.com/Tonau0o0/rotayuk/pull/1#discussion_r4899472512) |
| 7 | PR-2 `offer-service.ts:127` | Kabul yanıtı kilit öncesi okunan aracı döndürüyor | Küçük | Kabul, düzeltildi | `c822d30` | [r4899497629](https://github.com/Tonau0o0/rotayuk/pull/6#discussion_r4899497629) |
| 8 | PR-2 `delivery-code.ts:43` | Yenilemede daha önce geçersiz kılınan kod yeniden üretilebilir | Küçük | Kabul edilen risk, v1.2'ye ertelendi (kod geçmişi için migration gerekir). Olasılık yaklaşık 3 / 1.000.000, etki düşük | – | [r4899500462](https://github.com/Tonau0o0/rotayuk/pull/6#discussion_r4899500462) |
| 9 | PR-2 `radar.ts:61` | Harici radar başarılıyken topluluk sorgusu hata verirse `/api/routes` 500 dönüyor | Küçük | Kabul, düzeltildi. Hata BUG-05 düzeltmesiyle (`6cb5f4a`) gelmişti. Rota harici radarlarla döner, hata günlüğe yazılır, kullanıcıya bilgi notu gösterilir; önerilen regresyon testi eklendi (TC-I-09) | `dd60dcd` | [r4900271514](https://github.com/Tonau0o0/rotayuk/pull/6#discussion_r4900271514) |

Bulgu 1, 2 ve 4'teki sorunlar incelemeden önce ekip tarafından da tespit edilmişti (BUG-02, CR-01, BUG-04). Bulgu 9'daki açık, yorum GitHub'da görünmeden önce yazar tarafında da fark edilmişti; düzeltme yorumdan sonra yapıldı.

## 5. Özet

| Ölçüt | Değer |
|---|---|
| İnceleme süresi (kişi-saat) | |
| Bulgu sayısı (kritik / büyük / küçük) | 0 / 2 / 7 |
| Düzeltilen / kod değişmeden açıklanan / ertelenen | 7 / 1 / 1 |
| İnceleyenin kararı | PR-1: onay (12.12.2026). PR-2: bekleniyor |
