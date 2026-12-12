// [ID, risk, kategori, ilgili gereksinim, olasılık, etki, azaltma, test/izleme, sorumlu]
/** v1.1 sonundaki durum. R-03: gerçek API bulunamadı, sahte servis kullanıldı. R-07: BUG-02 olarak gerçekleşti, v1.1'de düzeltildi. */
const STATUS = { 'R-02': 'Azaltıldı', 'R-03': 'Gerçekleşti', 'R-04': 'Azaltıldı', 'R-05': 'Azaltıldı', 'R-06': 'Azaltıldı', 'R-07': 'Gerçekleşti', 'R-08': 'Azaltıldı', 'R-12': 'Azaltıldı', 'R-13': 'Azaltıldı' };

export const risks = [
  ['R-01', 'Takvim: geliştirme ve testin 1 güne sıkışması', 'Proje', 'Tümü', 5, 5, 'Risk tabanlı önceliklendirme; önce saf alan kuralları ve otomatik testler; prototipten türetme', 'Faz sonlarında DURUM.md kontrolü; P1 testler önce', 'Tunahan Karabulut'],
  ['R-02', 'OSRM demo sunucusunun erişilemezliği / kullanım politikası', 'Teknik', 'FR-07, NFR-02, NFR-05', 3, 4, 'RoutingProvider arayüzü, 5 sn zaman aşımı, yedek sağlayıcı; yük testinde OSRM kullanılmaz', 'TC-I-10, TC-N-02', 'Tunahan Karabulut'],
  ['R-03', 'Gerçek radar/çevirme API\'sinin bulunmaması', 'Teknik', 'FR-08, NFR-05', 5, 3, 'Harici servis arayüzü + depo içi sahte servis + doğrulanmış topluluk katmanı', 'TC-I-09, TC-S-07', 'Tunahan Karabulut'],
  ['R-04', 'Konum verisine yetkisiz erişim', 'Güvenlik', 'FR-09, NFR-04, BR-06', 3, 5, 'Sunucu tarafı tek noktada erişim kararı (saf fonksiyon); varsayılan 403', 'TC-U-21, TC-I-06, TC-N-03, TC-N-04', 'Tunahan Karabulut'],
  ['R-05', 'Eşzamanlı kabulde aynı ilana çift eşleşme', 'Teknik', 'FR-06, BR-03', 3, 4, 'Tek transaction + satır kilidi (SELECT … FOR UPDATE) + benzersiz kısıt', 'TC-I-12', 'Tunahan Karabulut'],
  ['R-06', 'Durum makinesi hatası (geçersiz geçişe izin)', 'Ürün', 'BR-03, FR-10, BR-04', 3, 5, 'Tablo tabanlı saf durum makinesi; tüm durum × olay matrisi testi', 'TC-U-13, TC-U-14, TC-I-05, TC-I-08', 'Tunahan Karabulut'],
  ['R-07', 'BR-02 denetiminin API üzerinden atlanması', 'Ürün', 'BR-02, FR-06', 2, 5, 'Denetim hem teklif oluşturmada hem kabulde sunucuda çalışır', 'TC-U-08, TC-U-09, TC-I-03, TC-S-05', 'Tunahan Karabulut'],
  ['R-08', 'Prototipten devralınan SRS dışı kodun kapsamı ve kaliteyi bozması', 'Proje', 'Tümü', 4, 3, 'SRS dışı modüllerin kaldırılması; başlangıç durumunun beyanı', 'Statik analiz, kapsam raporu', 'Tunahan Karabulut'],
  ['R-09', 'Performans ölçüm ortamının üretimden farklı olması', 'Test', 'NFR-01, NFR-02', 3, 3, 'next build + next start ile ölçüm; ortam özelliklerinin raporlanması', 'TC-N-01, TC-N-02', 'Tunahan Karabulut'],
  ['R-10', 'UAT grubunun takvime yetişememesi', 'Proje', 'NFR-06, US-01..08', 4, 4, 'UAT senaryolarının ve kurulum adımlarının önceden hazırlanması; yapılmazsa Not Run ve kalan risk beyanı', 'TC-UAT-01..05, TC-N-05', 'Eray Selçuk ERNA'],
  ['R-11', 'SRS belirsizlikleri', 'Gereksinim', 'FR-07, FR-08, FR-10, FR-11, BR-04', 4, 3, 'Varsayım tablosu (A-01..A-11); işverene açıklama soruları', 'Varsayım gözden geçirme', 'Eray Selçuk ERNA'],
  ['R-12', 'GPS/geolocation bulunmayan test ortamı', 'Test', 'FR-09, FR-08', 4, 2, 'Rota üzerinde ilerleyen simülasyon modu', 'TC-S-08, TC-N-04', 'Tunahan Karabulut'],
  ['R-13', 'Gizli bilgi sızıntısı (.env, parola, token)', 'Güvenlik', 'NFR-03', 2, 5, '.gitignore, .env.example, commit öncesi kontrol; yalnız sentetik veri', 'Depo taraması', 'Tunahan Karabulut'],
].map(([id, risk, category, req, p, i, mitigation, tests, owner]) => ({ id, risk, category, req, p, i, mitigation, tests, owner, status: STATUS[id] ?? 'Açık' }));
