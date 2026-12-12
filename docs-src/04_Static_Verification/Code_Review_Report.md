# Kod İnceleme Raporu – RotaYük

> **ŞABLON – henüz doldurulmadı.** Kod incelemesini ekip üyeleri yapar. Aşağıdaki boş alanlar GitHub'daki gerçek inceleme yorumlarına göre doldurulmalıdır; yapılmamış inceleme yazılmamalıdır.

## 1. İncelenen değişiklikler

| PR | Konu | Yazar | İnceleyen | Tarih | Karar |
|---|---|---|---|---|---|
| [PR-1](https://github.com/Tonau0o0/rotayuk/pull/1) | v1.0 çekirdek uygulama (FR-01…12) | Tunahan Karabulut | [EKİP ÜYESİ 2] | | |
| [PR-2](https://github.com/Tonau0o0/rotayuk/pull/6) | v1.1: hata düzeltmeleri ve CR-01 | Tunahan Karabulut | [EKİP ÜYESİ 2] | | |

## 2. Önerilen inceleme sırası (risk öncelikli)

PR-1 büyüktür; süre sınırlıysa aşağıdaki dosyalardan başlanması önerilir.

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

## 4. Bulgular ve yanıtlar

| No | PR / dosya:satır | Bulgu | Önem | Yazarın yanıtı | Düzeltme commit'i | Yorum bağlantısı |
|---|---|---|---|---|---|---|
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |
| 4 | | | | | | |
| 5 | | | | | | |

## 5. Özet

| Ölçüt | Değer |
|---|---|
| İnceleme süresi (kişi-saat) | |
| Bulgu sayısı (kritik / büyük / küçük) | |
| Düzeltilen / kabul edilen | |
| İnceleyenin kararı | |
