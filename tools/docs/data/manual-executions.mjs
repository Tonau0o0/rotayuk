/**
 * İnsanların yürüttüğü testler. Kaynak: 06_Validation/*_Isveren.pdf (12.12.2026).
 * İşveren test ettiği commit'i doğrulamadı; v1.0 bilgisi geliştirici ekibin kurulum talimatına dayanır.
 */
const uat = (n, status, actual, bug = '') => ({
  id: `TC-UAT-0${n}`, version: 'v1.0', commit: '', date: '2026-12-12', status, bug, by: 'Halil Yaşar (işveren)',
  actual: `${actual} (commit işverence doğrulanmadı)`, evidence: '06_Validation/UAT_Report_Isveren.pdf',
});

export const manualExecutions = [
  uat(1, 'Pass', 'Başarılı (işverenin önceki oturum kaydı)'),
  uat(2, 'Fail', 'Temizleme sonrası 7 ilan listelendi ancak eski filtre değerleri formda kaldı', 'BUG-03'),
  uat(3, 'Pass', 'Başarılı (işverenin önceki oturum kaydı); uyumlu teklif kabulü ve eşleşme gözlendi'),
  uat(4, 'Fail', '777,8 km rota, 45 dk mola ve 5 saat reddi görüldü; onaylanan radar bildirimi rotada görünmedi, 2 km uyarısı test edilemedi', 'BUG-05'),
  uat(5, 'Pass', 'Başarılı (işverenin önceki oturum kaydı)'),
  {
    id: 'TC-N-05', version: 'v1.0', commit: '', date: '2026-12-12', status: 'Blocked', bug: '', by: 'Halil Yaşar (işveren)',
    actual: 'Kısmi, 1/5 katılımcı: K1 üç görevi 18, 23 ve 11 sn\'de, 0 hata ile yardımsız tamamladı (beyan). Ölçüt en az 4/5 katılımcı ister; 4 katılımcı daha gerekiyor',
    evidence: '06_Validation/Usability_Form_Isveren.pdf',
  },
];
