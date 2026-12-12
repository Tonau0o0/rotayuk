# Kullanıcı Kabul Testi (UAT) Raporu – RotaYük

UAT'ı işveren ekibi yürüttü. **Değerlendiricinin asıl raporu `UAT_Report_Isveren.pdf` dosyasıdır**; varsayım kararları `Employer_Feedback.pdf`, kullanılabilirlik ölçümü `Usability_Form_Isveren.pdf` içindedir. Bu belge sonuçları özetler ve geliştirici ekibin yanıtlarını içerir.

| | |
|---|---|
| **Test edilen sürüm** | v1.0 (`git checkout v1.0` talimatı verildi; işveren commit'i doğrulamadı) |
| **Tarih ve ortam** | 12.12.2026, tarayıcı üzerinden demo uygulama |
| **Yürüten** | Halil Yaşar (işveren ekibi) |
| **Gözlemci (geliştirici ekip)** | Belirtilmedi |
| **İşverenin kararı** | **Koşullu kabul**: 3 Pass, 2 Fail |

## 1. Senaryolar ve işveren sonuçları

| Senaryo | Given / When / Then | İşveren sonucu | Durum |
|---|---|---|---|
| UAT-01 (US-01; AC-01-1, AC-01-2) | Yük sahibi giriş yapmış / 18 t Frigorifik ilan yayınlar, sonra 45 t dener / ilk ilan "İlan Açık", ikincisi alan hatasıyla reddedilir | Başarılı (önceki oturum kaydı) | Pass |
| UAT-02 (US-03; AC-03-1, AC-03-2) | Taşıyıcı "Yük İlanları"nda / filtreler, sonra eşleşmesi olmayan kombinasyon dener / uygun ilanlar veya boş sonuç mesajı ve temizleme seçeneği | Temizleme sonrası 7 ilan listelendi, eski filtre değerleri formda kaldı | **Fail** |
| UAT-03 (US-04; AC-04-1, AC-04-2) | İlan açık / önce Tenteli, sonra Frigorifik araçla teklif verilir, yük sahibi kabul eder / uyumsuz teklif engellenir, kodu yalnız yük sahibi görür | Başarılı (önceki oturum kaydı) | Pass |
| UAT-04 (US-05, US-06) | Taşıyıcı "Akıllı Rota"da / İstanbul–Kayseri 4,0 saat, simülasyon, sonra 5,0 saat / molalar, radar işaretleri, 2 km uyarısı; 5,0 saat reddedilir | Rota, mola ve 5 saat reddi doğru; onaylanan radar bildirimi görünmedi, 2 km uyarısı test edilemedi | **Fail** |
| UAT-05 (US-07, US-08) | Sevkiyat eşleşmiş / yola çıkış, konum, gecikme, yanlış ve doğru kod, karşılıklı puan / konum ve gecikme görünür, doğru kodla yayın durur, durum "Tamamlandı" | Başarılı (önceki oturum kaydı) | Pass |

## 2. Geliştirici yanıtları ve kararlar

### 2.1 Senaryolar

| Senaryo | Yanıt | Karar | Kayıt |
|---|---|---|---|
| UAT-01 | Ek kanıt istendi. AC-01-1 ve AC-01-2, v1.1'de TC-S-01, TC-S-02 ve TC-I-02 ile yeniden doğrulandı | Değişiklik yok | – |
| UAT-02 | v1.0'da bilinen BUG-03 ile aynı belirti. Frigorifik filtre kombinasyonu ve alanların sıfırlanması v1.1'de TC-S-04 ve TC-I-14 ile yeniden doğrulandı | v1.1'de düzeltildi (`c6b920b`); işveren retest'i bekleniyor | BUG-03, [#4](https://github.com/Tonau0o0/rotayuk/issues/4) |
| UAT-03 | Ek kanıt istendi. Uyumsuz teklif ve kod gizliliği v1.1'de TC-S-05, TC-I-03 ve TC-I-04 ile yeniden doğrulandı | Değişiklik yok; eşleşme kuralları CR-02 ile sıkılaştı | CR-02, [#10](https://github.com/Tonau0o0/rotayuk/issues/10) |
| UAT-04 | Yeni ve gerçek bir hata (Bölüm 2.2) | v1.1'de düzeltildi (`6cb5f4a`); işveren retest'i bekleniyor | BUG-05, [#9](https://github.com/Tonau0o0/rotayuk/issues/9) |
| UAT-05 | Ek kanıt istendi. Konum, gecikme, kod ve puanlama v1.1'de TC-S-08, TC-S-09, TC-N-04 ve TC-I-05…I-07 ile yeniden doğrulandı | Değişiklik yok | – |

### 2.2 UAT-04 incelemesi

| Olasılık | Bulgu |
|---|---|
| Onay kalıcı değil | Elendi: kayıt veritabanında `VERIFIED` |
| Bildirim rotadan uzak | Elendi: 39.88545, 32.61191 noktası 777,8 km'lik OSRM rotasına 5,5 m uzakta (sınır 1 km) |
| Önbellek | Elendi: rota ve radar sonucu önbelleğe alınmıyor |
| **Kök neden** | Harici radar servisi yanıt verdiğinde topluluk katmanı hiç okunmuyordu; onaylı bildirimler yalnız servis hata verdiğinde görünüyordu |

**Onaydan önceki "Radar ve çevirme (0)" değeri** ayrı bir veri kısıtıdır, hata değildir (A-03). Sentetik radar noktaları il merkezleri arasındaki doğrular üzerindedir; bu rotaya en yakını 2,29 km'dedir. Harici servisin işaretlerini görmek için İzmir–Uşak rotası kullanılabilir (ölçümde 1 nokta).

### 2.3 Varsayım kararları ve diğer geri bildirim

| Konu | İşveren | Yanıt |
|---|---|---|
| A-01…A-07, A-09, A-10 | Onay | STP güncellendi |
| A-08 doğrulanmamış araç | Koşullu onay: kaydedilebilir, sevkiyata atanamaz | CR-02 ile uygulandı (`b03172b`) |
| A-11 çakışan sevkiyatlar | Ret: engellenmeli | CR-02 ile uygulandı; kuralın yorumu `Change_Request_CR-02.pdf` Bölüm 2'de, işveren onayı bekliyor |
| A-12 konum sorgusunda 401 / 403 | Sorulmadı (UAT'tan sonra eklendi) | İşverene iletilecek |
| CR-01 | Halil Yaşar: Onay; iki üye bekleniyor | `CR-01_Isveren_Onayli.pdf` |
| TC-N-05 | 1/5 katılımcı, 3/3 görev başarılı | Kısmi; 4 katılımcı daha gerekir, NFR-06 doğrulanmadı |

## 3. İşveren retest'i için adımlar (v1.1)

1. Commit'i kaydedin: `git rev-parse --short HEAD`.
2. **UAT-02:** "Yük İlanları"nda filtreleyin, "Filtreleri temizle"ye basın. Liste ve tüm form alanları sıfırlanmalı.
3. **UAT-04:** İstanbul–Kayseri, 4 saat. Simülasyonu başlatın, konumu boş bırakıp radar bildirin. Yönetici olarak doğrulayın, rotayı yeniden oluşturun: sayaç artmalı ve simülasyon noktaya yaklaşınca 2 km uyarısı çıkmalı.
4. **CR-02:** yeni bir araç kaydedip doğrulanmadan teklif verin: gerekçeyle reddedilmeli.

## 4. Açık koşullar

- BUG-03, BUG-05 ve CR-02 için işveren retest'i.
- TC-N-05 için dört katılımcı.
- İşveren ekibinden İbrahim Harun Vardar ve Melih Uğurlu'nun onayı; raporlardaki imza alanları boş.
