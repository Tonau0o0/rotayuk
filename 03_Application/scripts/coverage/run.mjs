/**
 * Birleşik kapsam: unit + integration (Vitest) ve system (Playwright, enstrümanlı üretim derlemesi).
 * Kullanım: node scripts/coverage/run.mjs <sürüm> [--report-only]  → ../05_Dynamic_Testing/Coverage_Report/
 * Not: sonunda .next enstrümanlı kalır; ölçüm/teslim için `npm run build` yeniden çalıştırılmalıdır.
 */
import { execSync } from "node:child_process";
import { globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import libCoverage from "istanbul-lib-coverage";
import libReport from "istanbul-lib-report";
import reports from "istanbul-reports";

const { coveredPath, instrument, ROOT } = createRequire(import.meta.url)("./instrument.cjs");
const OUT = "../05_Dynamic_Testing/Coverage_Report";
const LAYERS = [
  ["İş kuralları (lib/domain, lib/geo, lib/validation)", /^src\/lib\/(domain|geo|validation)\//],
  ["Sunucu (server, app/api)", /^src\/(server|app\/api)\//],
  ["Arayüz (app, components)", /^src\/(app|components)\//],
  ["Diğer (lib, auth, proxy)", /./],
];

const label = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "yerel";

if (!process.argv.includes("--report-only")) {
  rmSync(".cov", { recursive: true, force: true });
  const env = { ...process.env, COVERAGE: "1" };
  for (const command of ["npx vitest run", "npm run build", "npx playwright test"]) execSync(command, { env, stdio: "inherit" });
}

const baseline = () => {
  const map = libCoverage.createCoverageMap({});
  for (const file of globSync("src/**/*.{ts,tsx}")) {
    const relative = coveredPath(`${ROOT}/${file}`);
    if (relative) map.addFileCoverage(instrument(readFileSync(file, "utf8"), relative).coverage);
  }
  return map;
};
const merge = (pattern) => {
  const map = baseline();
  for (const file of globSync(pattern)) map.merge(JSON.parse(readFileSync(file, "utf8")));
  return map;
};

const pct = ({ covered, total }) => ({ covered, total, pct: total ? Number(((100 * covered) / total).toFixed(2)) : 100 });
const METRICS = ["statements", "branches", "functions", "lines"];

function summarize(map) {
  const sums = Object.fromEntries([...LAYERS.map(([name]) => name), "Toplam"].map((n) => [n, Object.fromEntries(METRICS.map((m) => [m, { covered: 0, total: 0 }]))]));
  for (const file of map.files()) {
    const data = map.fileCoverageFor(file).toSummary().data;
    const layer = file.startsWith("src/app/api/") ? LAYERS[1][0] : LAYERS.find(([, p]) => p.test(file))[0];
    for (const key of [layer, "Toplam"]) for (const m of METRICS) for (const k of ["covered", "total"]) sums[key][m][k] += data[m][k];
  }
  return Object.fromEntries(Object.entries(sums).map(([n, s]) => [n, Object.fromEntries(METRICS.map((m) => [m, pct(s[m])]))]));
}

const summary = { commit: execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim(), measuredAt: new Date().toISOString(), files: 0, suites: {} };
for (const [name, pattern] of [["unit-integration", ".cov/vitest-*.json"], ["system", ".cov/system-*.json"], ["birlesik", ".cov/*.json"]]) {
  const map = merge(pattern);
  summary.files = map.files().length;
  summary.suites[name] = summarize(map);
  if (name !== "system") {
    rmSync(`${OUT}/${name}`, { recursive: true, force: true });
    mkdirSync(`${OUT}/${name}`, { recursive: true });
    const context = libReport.createContext({ dir: `${OUT}/${name}`, coverageMap: map });
    reports.create("html", { skipEmpty: false }).execute(context);
  }
}
writeFileSync(`${OUT}/summary-${label}.json`, `${JSON.stringify(summary, null, 2)}\n`);
for (const [name, layers] of Object.entries(summary.suites)) {
  console.log(`\n${name}`);
  for (const [layer, m] of Object.entries(layers)) console.log(`  ${layer.padEnd(52)} statement %${m.statements.pct}  branch %${m.branches.pct}  (${m.statements.covered}/${m.statements.total}, ${m.branches.covered}/${m.branches.total})`);
}
