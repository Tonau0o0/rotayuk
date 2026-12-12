# Değişiklik Talebi – CR-01

| | |
|---|---|
| **Başlık** | Kilitlenen teslim kodunu yük sahibi yenileyebilmeli |
| **Issue** | [#5](https://github.com/Tonau0o0/rotayuk/issues/5) |
| **Kaynak** | Geliştirici ekip, v1.0'da bilinen kısıt |
| **Tarih / hedef sürüm** | 12.12.2026 / v1.1 |
| **Öncelik** | P2 |
| **Durum** | Uygulandı ve PR #6 ile `main`'e birleştirildi (`479e9c7`); işverenden Halil Yaşar onayladı, **diğer iki onay bekleniyor** |

## 1. Gerekçe

FR-10 teslimi 6 haneli koda bağlar; kaba kuvvete karşı kod 5 hatalı denemede kilitlenir. v1.0'da bu kilidin çıkışı yoktu: yük fiilen teslim edilse bile sevkiyat "Yolda" kalıyor, yalnız yönetici iptal edebiliyordu. Birkaç yazım hatası, tamamlanmış bir işi iptale dönüştürebiliyordu.

## 2. Değişiklik

- İlgili yük sahibi, sevkiyat **Yolda** ve kod **kilitliyken** yeni kod üretir: `POST /api/shipments/{id}/code`.
- Eski kod geçersiz olur, deneme sayacı sıfırlanır. Sevkiyat başına en çok **3** yenileme.
- Taşıyıcıya yalnız "kod yenilendi" bildirimi gider; kod bildirimde veya API yanıtında yer almaz.

## 3. Etki analizi

| Alan | Etki |
|---|---|
| Gereksinim | FR-10, BR-03 (durum tablosu değişmez; yalnız YOLDA içinde bir işlem eklenir) |
| Modül | `delivery-code.ts`, `shipment-service.ts`, `dto.ts`, sevkiyat sayfası, yeni API ucu |
| Veritabanı | `Shipment.codeRenewals` sütunu ve yeni bildirim türü (`npm run db:deploy` gerekir) |
| Yeni test | TC-U-24, TC-I-16, TC-S-11 |
| Regresyon | TC-U-13, U-14, U-15, I-04, I-05, I-06, S-05, S-08 |

## 4. Risk

| Risk | Değerlendirme |
|---|---|
| Daha çok kod tahmini | En çok 4 kod × 5 deneme = 20 tahmin; 1.000.000 olasılıkta yaklaşık %0,002 |
| Taşıyıcının kodu öğrenmesi | TC-I-16; yanıtta, bildirimde ve taşıyıcının sevkiyat verisinde kodun bulunmadığını denetler |
| Eşzamanlı yenileme | Satır kilidi; üç eşzamanlı istekten yalnız biri geçer (TC-I-16) |
| Geri alma | Yeni sütunun varsayılan değeri vardır; önceki sürümün kayıt eklemesini engellemez. Geri alma denenmedi |

## 5. Aynı sürümdeki hata düzeltmeleri

<!-- @table bugs -->

**BUG-01 düzeltmesinin yan etkisi:** oturum süresi artık her istekte uzamaz; kullanıcı girişten 7 gün sonra yeniden giriş yapar.

## 6. Onay

İşverenin onay kaydı: `CR-01_Isveren_Onayli.pdf` (imza sütunu boştur). Geliştirici ekip satırını ekip doldurur.

| Rol | Ad | Karar (Onay / Ret) | Tarih | İmza |
|---|---|---|---|---|
| Geliştirici ekip | | | | |
| İşveren ekibi | Halil Yaşar | Onay | 12.12.2026 | – |
| İşveren ekibi | İbrahim Harun Vardar | İmza bekleniyor | | |
| İşveren ekibi | Melih Uğurlu | İmza bekleniyor | | |
