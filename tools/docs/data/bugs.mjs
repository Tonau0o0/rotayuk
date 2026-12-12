// Hata kayıtları (CLAUDE.md 8.4). GitHub Issue'larla aynı içerik; durum değişince ikisi birlikte güncellenir.
const ENV = 'Windows 11, Node 24.15, Chrome, next build + next start, gömülü PostgreSQL';
const repo = 'https://github.com/Tonau0o0/rotayuk';

export const bugs = [
  {
    id: 'BUG-01', issue: `${repo}/issues/2`, req: 'FR-01, NFR-03', test: 'TC-N-03', title: 'Çıkış yaptıktan sonra oturum açık kalıyor', found: 'v1.0', env: ENV,
    steps: '1) Giriş yap 2) /loads sayfasını aç, ön-yüklemeler sürerken hemen "Çıkış" düğmesine bas 3) /shipments adresine git',
    expected: 'Oturum kapanır; /login sayfasına yönlenir, API 401 döner', actual: 'Oturum çerezi geri geliyor; /api/vehicles 200 dönüyor (betikle 20 denemenin 19\'u)',
    severity: 'High', priority: 'P1', evidence: '05_Dynamic_Testing/results/v1.0/system.json',
    cause: 'src/proxy.ts her istekte oturum çerezini yeniliyor; çıkıştan önce başlamış ön-yükleme yanıtları silinen çerezi geri yazıyor',
    status: 'Resolved', fixCommit: '61d6379', fixed: 'v1.1', retest: 'Pass',
  },
  {
    id: 'BUG-02', issue: `${repo}/issues/3`, req: 'BR-02, FR-02, FR-06', test: 'TC-I-15', title: 'Eşleşmiş aracın özellikleri değiştirilerek uyumluluk kuralı aşılabiliyor', found: 'v1.0', env: ENV,
    steps: '1) 20 t, −18 °C yük 24 t frigorifik araçla eşleşir 2) Taşıyıcı PATCH /api/vehicles/{id} ile aracı Tenteli, 5 t yapar 3) Yola çıkar',
    expected: 'Aktif sevkiyattaki aracın uyumluluğu bozan değişikliği 409 ile reddedilir', actual: 'Değişiklik 200, yola çıkış 200; sevkiyat 20 t yük ile 5 t tenteli araç gösteriyor',
    severity: 'High', priority: 'P2', evidence: '05_Dynamic_Testing/results/v1.0/vitest.json',
    cause: 'updateVehicle aktif sevkiyat denetimi yapmıyor; BR-02 yalnız teklif ve kabul anında çalışıyor',
    status: 'Resolved', fixCommit: 'b345057', fixed: 'v1.1', retest: 'Pass',
  },
  {
    id: 'BUG-03', issue: `${repo}/issues/4`, req: 'FR-05', test: 'TC-S-04', title: '"Filtreleri temizle" form alanlarını sıfırlamıyor', found: 'v1.0', env: ENV,
    steps: '1) /loads: çıkış ili Isparta, min. puan 4, en az tonaj 5 ile filtrele 2) "Filtreleri temizle"',
    expected: 'Liste ve form alanları birlikte sıfırlanır', actual: 'Liste sıfırlanıyor; çıkış ili ve min. puan seçimleri formda kalıyor',
    severity: 'Low', priority: 'P3', evidence: '05_Dynamic_Testing/results/v1.0/system.json',
    cause: 'Kontrolsüz <select> alanları istemci geçişinde yeni defaultValue değerini almıyor',
    status: 'Resolved', fixCommit: 'c6b920b', fixed: 'v1.1', retest: 'Pass',
  },
  {
    id: 'BUG-04', issue: `${repo}/issues/7`, req: 'FR-11, BR-05', test: 'TC-S-09', title: 'Puanlama formu gönderimden sonra ekranda kalıyor', found: 'v1.1', env: 'Windows 11, v1.1 (cr/CR-01) yerelde çalışırken elle test',
    steps: '1) Sevkiyatı teslim et 2) Sevkiyat sayfasında puan ver ve "Puanla"ya bas 3) Sayfayı yeniden yükle',
    expected: 'Başarı mesajından sonra form kaybolur, yalnız yorum görünür', actual: 'Form girilen puan ve yorumla ekranda kalıyor; sayfa yeniden yüklenince boş olarak tekrar görünüyor (Tamamlandı durumunda, iki taraf puanladıktan sonra da). Sevkiyat Yolda iken de form görünüyor (PR #1 incelemesi). Tekrar "Puanla" sunucuda "zaten puanladınız" hatası veriyor; mükerrer kayıt yok',
    severity: 'Low', priority: 'P3', evidence: 'Elle test, 12.12.2026 yaklaşık 16:26; yeniden kontrol 20:18: #543 sevkiyatı, sofor1 (Ali Yılmaz), durum Tamamlandı, iki taraf puanlamış, "Mehmet Kaya (Kaya İnşaat) için puanınız" formu boş geliyor',
    cause: 'Kod incelemesi: shipments/[id]/page.tsx formu yalnız rol ve duruma göre gösteriyor, daha önce puanlandığına bakmıyor (router.refresh çağrısı mevcut). Düzeltme notu: ilk gözlemdeki "sekme değiştirip dönünce ya da yenileyince kayboluyor" bilgisi yanlıştı; 20:18 kontrolü yenilemede formun boş olarak göründüğünü gösterdi ve kök nedenle uyumlu',
    status: 'Resolved', fixCommit: '0e5e4e3', fixed: 'v1.1', retest: 'Pass',
  },
  {
    id: 'BUG-05', issue: `${repo}/issues/9`, req: 'FR-08', test: 'TC-UAT-04, TC-I-09, TC-S-07', title: 'Yönetici onaylı radar bildirimi rotada görünmüyor', found: 'v1.0', env: 'İşveren UAT\'ı, 12.12.2026 (commit doğrulanmadı); v1.1 dalında ve gerçek OSRM rotasında yeniden üretildi',
    steps: '1) İstanbul–Kayseri rotası 2) Simülasyon konumundan radar bildir (39.88545, 32.61191) 3) Yönetici doğrular 4) Rotayı yeniden oluştur',
    expected: 'Onaylı nokta rotada işaretlenir ve 2 km kala uyarı verir', actual: 'Radar sayacı 0 kalıyor',
    severity: 'Medium', priority: 'P2', evidence: '06_Validation/UAT_Report_Isveren.pdf; nokta rotaya 5,5 m (777,8 km OSRM), kayıt VERIFIED',
    cause: 'resolveRadars, harici servis yanıt verdiğinde topluluk katmanını okumuyordu; onaylı bildirimler yalnız servis hatasında görünüyordu',
    status: 'Resolved', fixCommit: '6cb5f4a', fixed: 'v1.1', retest: 'Pass',
  },
];
