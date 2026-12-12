# Değişiklik Talebi – CR-02

| | |
|---|---|
| **Başlık** | Doğrulanmamış araç sevkiyata atanamaz; aynı aracın çakışan sevkiyatları engellenir |
| **Issue** | [#10](https://github.com/Tonau0o0/rotayuk/issues/10) |
| **Kaynak** | İşveren: UAT ve varsayım kararları (`06_Validation/Employer_Feedback.pdf`) |
| **Tarih / hedef sürüm** | 12.12.2026 / v1.1 |
| **Öncelik** | P2 |
| **Durum** | Uygulandı (`b03172b`) ve PR #6 ile `main`'e birleştirildi (`479e9c7`); **işveren retest'i bekleniyor** |

## 1. Gerekçe

İşveren, STP'deki iki varsayımı değiştirdi:

- **A-08, koşullu onay:** doğrulanmamış araç kaydedilebilir fakat sevkiyata atanamaz. v1.0'da yalnız rozetle işaretleniyordu.
- **A-11, ret:** aynı aracın çakışan sevkiyatlara atanması engellenmeli. v1.0'da engellenmiyordu.

## 2. Değişiklik

| Kural | Teklif oluşturma | Teklif kabulü |
|---|---|---|
| Araç belgesi doğrulanmamış veya reddedilmiş | Ret, 422 ve gerekçe | Ret, 422 ve gerekçe |
| Araç Eşleşti veya Yolda durumundaki başka bir sevkiyatta | İzin | Ret, 409 ve gerekçe |

- Araç kaydı ve boş araç ilanı serbesttir; "Doğrulanmamış" rozeti kalır.
- Reddedilen kabulde teklif beklemede kalır; araç boşalınca veya doğrulanınca kabul edilebilir.
- Araç bilgisi değişince doğrulama düşer. Bu durumda bekleyen teklif, araç yeniden doğrulanana kadar kabul edilemez.

**A-11 yorumu (ekip kararı):** çakışma, tarih karşılaştırmasıyla değil aracın aktif sevkiyatı olup olmadığıyla belirlenir. SRS sevkiyatın bitiş zamanını tanımlamadığı için tarih aralığı güvenilir biçimde hesaplanamaz. Bu yorum işverenin onayına sunulmalıdır.

## 3. Etki analizi

| Alan | Etki |
|---|---|
| Gereksinim | FR-02, FR-06, BR-02 |
| Modül | `vehicle-eligibility.ts` (yeni), `offer-service.ts`, `vehicle-service.ts`, hata kodları |
| Veritabanı | Değişiklik yok |
| Başlangıç verisi | Değişiklik gerekmedi: demo araçlarının tümü doğrulanmış |
| Yeni test | TC-U-25, TC-I-17, TC-S-12 |
| Regresyon | TC-I-03, I-04, I-12, I-15, I-16; TC-S-03, S-05, S-08…S-11; TC-N-03, N-04 |
| Test altyapısı | Sistem testlerinde her sevkiyat artık kendi doğrulanmış aracını kullanır |

## 4. Risk

| Risk | Değerlendirme |
|---|---|
| Doğrulama gecikirse taşıyıcı teklif veremez | İşveren kararının doğal sonucu; yönetici ekranında bekleyen araçlar önce listelenir |
| İleri tarihli ikinci iş, ilki bitmeden kabul edilemez | Kural tarihe bakmaz; teklif beklemede kalır. İşveren tarih tabanlı kural isterse yeni CR gerekir |
| Aynı araca eşzamanlı iki kabul | Araç satırı kilitlenir; 10 tekrarda yalnız biri geçti (TC-I-17) |
| Değişiklikten önce çakışan sevkiyat | Var olan kayıtlar değişmez; kural yalnız yeni kabulde çalışır |

## 5. Onay

| Rol | Ad | Karar | Tarih | İmza |
|---|---|---|---|---|
| İşveren ekibi | Halil Yaşar | A-08 koşullu onay, A-11 ret; değişikliğin kaynağı olan karar `Employer_Feedback.pdf` Bölüm 2'de | 12.12.2026 | – |
| İşveren ekibi | İbrahim Harun Vardar | Onay / imza bekleniyor | | |
| İşveren ekibi | Melih Uğurlu | Onay / imza bekleniyor | | |
| Geliştirici ekip | | | | |

Uygulanan çözüm ve A-11 yorumu işveren tarafından henüz incelenmedi.
