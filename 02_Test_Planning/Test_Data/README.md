# Test verisi

Tüm veriler sentetiktir; gerçek kişi, plaka, belge veya tesis bilgisi içermez.

| Veri kümesi | Üretim | İçerik | Kullanan testler |
|---|---|---|---|
| Demo seed | `npm run db:seed` (`03_Application/prisma/seed.ts`) | 1 yönetici, 3 taşıyıcı (frigorifik 24 t, tenteli 18 t, ADR 20 t, damperli 30 t), 3 yük sahibi, örnek ilanlar (Isparta→İstanbul frigorifik dâhil), puanlar | TC-S-*, TC-N-03, TC-N-04, TC-N-06, TC-UAT-* |
| Konaklama noktaları | Seed içinde, sabit tohumlu rastgele üreteç | 500 nokta; ana koridorlardaki il merkezleri arasındaki doğrular üzerinde ±5 km sapma; `source = SYNTHETIC` | TC-I-10, TC-S-06, TC-N-02 |
| Topluluk radar noktaları | Seed içinde | Yaklaşık 60 nokta; `source = COMMUNITY`, çoğu `VERIFIED`, bir kısmı `PENDING` | TC-I-09, TC-S-07 |
| Performans verisi | `npm run seed:perf` | 1.000 ilan; deterministik dağılım | TC-N-01 |
| Integration test verisi | Her test kendi kaydını oluşturur (`rotayuk_test` veritabanı) | Senaryoya özel kullanıcı, araç, ilan | TC-I-* |

**Determinizm:** Aynı tohumla aynı konaklama ve radar noktaları üretilir. İlan tarihleri, "gelecek tarih" kuralı nedeniyle betiğin çalıştığı ana görelidir.

**Gizlilik:** Parolalar yalnız demo amaçlıdır ve README'de yayımlanır. `.env` depoya yüklenmez.
