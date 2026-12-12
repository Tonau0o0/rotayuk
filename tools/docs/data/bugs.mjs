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
];
