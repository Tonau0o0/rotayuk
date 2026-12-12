# Kullanıcı Kabul Testi (UAT) Raporu – RotaYük

> **ŞABLON – UAT henüz yapılmadı.** Senaryoları geliştirici ekip hazırladı; "Gerçek sonuç", "Durum", "Geri bildirim" ve "Karar" alanlarını **karşı grup** doldurur.

| | |
|---|---|
| **Test edilen sürüm / commit** | |
| **Tarih ve ortam** | |
| **Yürütenler (karşı grup)** | |
| **Gözlemci (geliştirici ekip)** | |

## 1. Hazırlık

Kurulum ve demo hesaplar: depodaki `README.md`. Tüm hesapların parolası `Rota1234`. Taşıyıcı ve yük sahibi için iki ayrı tarayıcı (veya biri gizli pencere) açın.

## 2. Senaryolar

### UAT-01 – Yük ilanı oluşturma (US-01; AC-01-1, AC-01-2)

- **Given** yük sahibi (`yuk1@rotayuk.test`) giriş yapmış
- **When** Isparta → İstanbul, 18 t, gelecek tarihli, Frigorifik (−18 °C) ilan yayınlar; ardından ağırlığı 45 t olan ikinci bir ilan dener
- **Then** ilk ilan "İlan Açık" durumunda listelenir; ikincisi kaydedilmez ve ağırlık alanının altında hata görünür

| Gerçek sonuç | Durum (Pass/Fail) | Geri bildirim |
|---|---|---|
| | | |

### UAT-02 – İlan filtreleme (US-03; AC-03-1, AC-03-2)

- **Given** taşıyıcı (`sofor1@rotayuk.test`) "Yük İlanları" sayfasında
- **When** Isparta → İstanbul, Frigorifik ve en az 4 puan ile filtreler; ardından eşleşmesi olmayan bir kombinasyon dener
- **Then** yalnız uygun ilanlar görünür; sonuç yoksa "Kriterlerinize uygun ilan bulunamadı" mesajı ve filtre temizleme seçeneği çıkar

| Gerçek sonuç | Durum (Pass/Fail) | Geri bildirim |
|---|---|---|
| | | |

### UAT-03 – Teklif ve eşleşme (US-04; AC-04-1, AC-04-2)

- **Given** UAT-01'deki ilan açık; `sofor2@rotayuk.test` Tenteli (uyumsuz), `sofor1@rotayuk.test` 24 t Frigorifik (uyumlu) araca sahip
- **When** önce `sofor2`, sonra `sofor1` teklif vermeyi dener; yük sahibi gelen teklifi kabul eder
- **Then** uyumsuz teklif gerekçesiyle engellenir; kabulden sonra durum "Eşleşti" olur ve 6 haneli kodu **yalnız yük sahibi** görür

| Gerçek sonuç | Durum (Pass/Fail) | Geri bildirim |
|---|---|---|
| | | |

### UAT-04 – Mola duraklı ve radarlı rota (US-05, US-06)

- **Given** taşıyıcı "Akıllı Rota" sayfasında
- **When** İstanbul → Kayseri için 4,0 saat aralıkla rota oluşturur, sürüş simülasyonunu başlatır; sonra 5,0 saat dener
- **Then** her biri en az 45 dk molalar, toplam süre ve radar işaretleri görünür; radara 2 km kala uyarı çıkar; 5,0 saat "geçerli aralık 1,0–4,5 saat" mesajıyla reddedilir

| Gerçek sonuç | Durum (Pass/Fail) | Geri bildirim |
|---|---|---|
| | | |

### UAT-05 – Canlı takip, teslim ve puanlama (US-07, US-08)

- **Given** UAT-03'te eşleşen sevkiyat
- **When** taşıyıcı yola çıkar, simülasyonla konum paylaşır, gecikme bildirir; önce yanlış, sonra doğru kodu girer; iki taraf birbirini puanlar
- **Then** yük sahibi konumu ve gecikme bildirimini görür; yanlış kod teslimi tamamlamaz; doğru kodla konum yayını durur; iki puandan sonra durum "Tamamlandı" olur

| Gerçek sonuç | Durum (Pass/Fail) | Geri bildirim |
|---|---|---|
| | | |

## 3. Karşı gruba özellikle sorulacaklar

- **A-01:** AC-08-1 tek puanlamadan sonra "Tamamlandı" der; biz iki tarafın da puanlamasını bekliyoruz. Bu kabul edilebilir mi?
- **A-08:** Doğrulanmamış aracın rozetle kullanılabilmesi uygun mu?
- **A-11:** Aynı aracın çakışan tarihli iki sevkiyata atanması engellenmeli mi?

## 4. Karar

| Özet | Değer |
|---|---|
| Pass / Fail / yürütülmedi | |
| Kabul kararı (Kabul / Koşullu kabul / Ret) | |
| Koşullar ve açılan Issue'lar | |
| Karşı grup – ad, tarih, imza | |
