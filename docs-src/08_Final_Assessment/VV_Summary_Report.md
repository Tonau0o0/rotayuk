# V&V Özet Raporu – RotaYük

| | |
|---|---|
| **Sürüm** | v1.0 |
| **Temel** | SRS v1.0, STP v1.1 |
| **Ayrıntı** | `Quality_Metrics_Report.pdf`, `Traceability_Matrix.xlsx` |

## 1. Sonuç

**v1.0 STP çıkış kriterlerini karşılamıyor.** Üç açık hata vardır; ikisi yüksek önemdedir. Sürüm, UAT ve kod incelemesi için kullanılabilir, ancak hatalar v1.1'de kapatılmalıdır.

## 2. Yürütme özeti

<!-- @table execution v1.0 -->

## 3. Çıkış kriterleri

| Kriter (STP) | v1.0 | Durum |
|---|---|---|
| Tüm gereksinimler test edildi | NFR-06 insan katılımcı bekliyor | Karşılanmadı |
| Açık kritik hata yok | Kritik yok; 2 yüksek, 1 düşük | Karşılandı, risk açık |
| Yürütülen testlerin ≥ %95'i Pass | Bölüm 2'deki orana bakınız | Karşılanmadı |
| Statement ≥ %80, branch ≥ %70 | Birleşik ölçümde karşılandı | Karşılandı |

## 4. Açık hatalar

<!-- @table bugs -->

## 5. Kalan riskler

| Risk | Etki | Öneri |
|---|---|---|
| Bağımsız inceleme ve UAT yapılmadı | Geliştiricinin göremediği hatalar kalabilir | Teslimden önce PR-1 incelemesi ve UAT |
| A-11: aynı araç çakışan iki sevkiyata atanabilir | Taşıyıcı tutamayacağı iki iş alabilir | İşverene sorulmalı |
| 5 yanlış koddan sonra teslim kilitlenir | Sevkiyat yalnız yönetici iptaliyle kapanır | CR-01 |
| Önerilen tesis mola noktasının 15 km ilerisinde olabilir | Sürüş, seçilen aralığı birkaç dakika aşabilir | İşverene bildirilmeli |
| Gerçek radar servisi yok (A-03) | Uyarılar gerçek trafiği yansıtmaz | Canlıya geçmeden sağlayıcı seçilmeli |
| Rota süreleri binek araca göre | Ağır vasıtada süre uzar, mola yeri kayar | Kamyon profilli rota servisi |
