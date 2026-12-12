/**
 * Araç çıktılarından yürütme kaydı üretir (elle sonuç yazılmaz).
 * Kullanım: node record-executions.mjs <sürüm> <commit> [k6 ve kalıcılık ölçümünün commit'i]
 * Girdi: 05_Dynamic_Testing/results/<sürüm>/{vitest,system,TC-N-01,TC-N-02,persistence}.json (bulunanlar)
 * Bir test ID'sinin tüm kontrolleri geçerse Pass; biri bile kalırsa Fail. "Bilinen hata" işaretli
 * (it.fails / test.fail) testler araçta yeşil görünse de burada Fail sayılır.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { manualExecutions } from './data/manual-executions.mjs';
import { testCases } from './data/testcases.mjs';

const [version, commit, measuredCommit = commit] = process.argv.slice(2);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const shotDir = `05_Dynamic_Testing/evidence/${version}`;
const rel = `05_Dynamic_Testing/results/${version}`;
const read = (name) => { const f = path.join(root, rel, name); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null; };
const when = (ms) => new Date(new Date(ms).getTime() + 3 * 36e5).toISOString().slice(0, 16).replace('T', ' ');
const clean = (s = '') => s.replace(/\u001b\[[0-9;]*m/g, '').split('\n')[0].slice(0, 220);
const ID = /TC-[A-Z]+-\d+/;
const checks = []; // { id, title, ok, note, date, file }

const vitest = read('vitest.json');
for (const file of vitest?.testResults ?? []) {
  // Sürümün kendi commit'inden okunur; sonradan kaldırılan işaret eski sonucu değiştirmesin.
  const source = execFileSync('git', ['show', `${commit}:03_Application/${file.name.replace(/\\/g, '/').split('/03_Application/')[1]}`], { cwd: root, encoding: 'utf8' });
  for (const t of file.assertionResults) {
    const id = t.fullName.match(ID)?.[0];
    if (!id) continue;
    const knownBug = source.includes(`it.fails("${t.title}"`);
    checks.push({ id, title: t.title, ok: t.status === 'passed' && !knownBug, date: file.startTime, file: `${rel}/vitest.json`,
      note: knownBug ? 'beklenen sonuç sağlanmadı (bilinen hata)' : clean(t.failureMessages?.[0]) });
  }
}

const system = read('system.json');
const walk = (s) => [...(s.specs ?? []), ...(s.suites ?? []).flatMap(walk)];
for (const spec of (system?.suites ?? []).flatMap(walk)) {
  const id = spec.title.match(ID)?.[0];
  if (!id) continue;
  const t = spec.tests[0], run = t.results.at(-1);
  checks.push({ id, title: spec.title, ok: run.status === 'passed', date: run.startTime, file: `${rel}/system.json`, note: clean(run.error?.message).replace(/^Error: /, ''),
    measured: t.annotations.filter((a) => a.type === 'ölçüm').map((a) => a.description) });
}

const entries = [];
for (const { id } of testCases) {
  const own = checks.filter((c) => c.id === id);
  if (!own.length) continue;
  const failed = own.filter((c) => !c.ok);
  const shots = readdirSync(path.join(root, shotDir)).filter((f) => f.startsWith(id)).map((f) => `${shotDir}/${f}`);
  const actual = [`${own.length - failed.length}/${own.length} kontrol geçti`, ...own.flatMap((c) => c.measured ?? []), ...failed.map((c) => `KALDI: ${c.title} – ${c.note}`)].join('; ');
  entries.push({ id, version, commit, date: when(own[0].date), actual, status: failed.length ? 'Fail' : 'Pass', evidence: [own[0].file, ...shots].join('; '),
    bug: [...new Set(failed.flatMap((c) => c.title.match(/BUG-\d+/) ?? []))].join(', '), by: 'Otomatik koşu (Claude Code)' });
}

const LIMITS = { 'TC-N-01': 2000, 'TC-N-02': 3000 };
for (const [id, limit] of Object.entries(LIMITS)) {
  const k6 = read(`${id}.json`);
  if (!k6) continue;
  const d = k6.metrics.islem_suresi.values, failedRate = k6.metrics.http_req_failed.values.rate, checkRate = k6.metrics.checks.values.rate;
  const ok = d['p(95)'] <= limit && failedRate < 0.01 && checkRate > 0.99;
  const osrm = id === 'TC-N-02' ? read('osrm.json') : null;
  entries.push({ id, version, commit: measuredCommit, date: when(k6.recordedAt), status: ok ? 'Pass' : 'Fail', bug: '', by: 'Otomatik koşu (Claude Code)',
    actual: `${k6.metrics.http_reqs.values.count} istek, ${k6.metrics.vus_max.values.max} VU; p95 ${d['p(95)'].toFixed(0)} ms (sınır ${limit}), ortalama ${d.avg.toFixed(0)} ms, en yüksek ${d.max.toFixed(0)} ms; HTTP hata %${(failedRate * 100).toFixed(2)}; içerik denetimi %${(checkRate * 100).toFixed(2)}`
      + (osrm ? `. Ayrıca gerçek OSRM ile tekil: ${osrm.map((o) => `${o.km} km ${o.ms} ms (${o.source})`).join(', ')}` : ''),
    evidence: [`${rel}/${id}.json`, osrm && `${rel}/osrm.json`].filter(Boolean).join('; ') });
}

const p = read('persistence.json');
if (p) entries.push({ id: 'TC-N-06', version, commit: measuredCommit, date: when(p.recordedAt), actual: p.actual, status: p.ok ? 'Pass' : 'Fail', evidence: `${rel}/persistence.json`, bug: '', by: 'Otomatik koşu (Claude Code)' });

for (const t of testCases.filter((x) => x.id === 'TC-N-05' || x.id.startsWith('TC-UAT'))) {
  const manual = manualExecutions.find((e) => e.id === t.id && e.version === version);
  entries.push(manual ?? { id: t.id, version, commit: '', date: '', actual: 'Yürütülmedi: işveren oturumu bekleniyor', status: 'Not Run', evidence: '', bug: '', by: '' });
}

const out = path.join(root, 'tools/docs/data/executions.json');
const others = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')).filter((e) => e.version !== version) : [];
writeFileSync(out, `${JSON.stringify([...others, ...entries], null, 2)}\n`);
const count = (s) => entries.filter((e) => e.status === s).length;
console.log(version, { Pass: count('Pass'), Fail: count('Fail'), Blocked: count('Blocked'), 'Not Run': count('Not Run') }, entries.filter((e) => e.status === 'Fail').map((e) => `${e.id} ${e.bug}`));
