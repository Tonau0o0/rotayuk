/**
 * Statik analiz metrikleri. Kullanım: node scripts/static-metrics.mjs <etiket>
 * Çıktı: ../04_Static_Verification/metrics/<etiket>.json
 * Kapsam: src/ (üretilen Prisma istemcisi ve shadcn bileşenleri hariç).
 */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ESLint } from "eslint";

const label = process.argv[2];
if (!/^[\w.-]+$/.test(label ?? "")) throw new Error("Etiket gerekli (ör. once, sonra)");

const run = (command) => {
  try {
    return execSync(command, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64e6 });
  } catch (error) {
    if (error.stdout) return error.stdout; // npm audit bulgu varsa 1 ile çıkar
    throw error;
  }
};

const eslint = new ESLint({ overrideConfigFile: "eslint.metrics.config.mjs" });
const results = await eslint.lintFiles(["src"]);
const complexities = [];
const smells = [];
for (const file of results) {
  for (const m of file.messages) {
    const location = `${path.relative(".", file.filePath).replaceAll("\\", "/")}:${m.line}`;
    if (m.ruleId === "complexity") complexities.push({ location, name: m.message.replace(/ has a complexity.*/, ""), value: Number(/complexity of (\d+)/.exec(m.message)[1]) });
    else smells.push({ rule: m.ruleId ?? "parse-error", location, message: m.message.split("\n")[0] });
  }
}
complexities.sort((a, b) => b.value - a.value);

const loc = results.reduce(
  (sum, { filePath }) => {
    const lines = readFileSync(filePath, "utf8").split(/\r?\n/);
    const blank = lines.filter((l) => l.trim() === "").length;
    const comment = lines.filter((l) => /^\s*(\/\/|\/\*|\*)/.test(l)).length;
    return { files: sum.files + 1, total: sum.total + lines.length, blank: sum.blank + blank, comment: sum.comment + comment, code: sum.code + lines.length - blank - comment };
  },
  { files: 0, total: 0, blank: 0, comment: 0, code: 0 },
);

const cpdDir = ".metrics-tmp";
run(`npx jscpd src --min-lines 5 --min-tokens 50 --format typescript,tsx --ignore "src/generated/**,src/components/ui/**" --reporters json --output ${cpdDir} --silent`);
const cpd = JSON.parse(readFileSync(`${cpdDir}/jscpd-report.json`, "utf8"));
rmSync(cpdDir, { recursive: true, force: true });

const audit = (flags) => JSON.parse(run(`npm audit --json ${flags}`)).metadata.vulnerabilities;

const report = {
  label,
  commit: run("git rev-parse --short HEAD").trim(),
  measuredAt: new Date().toISOString(),
  loc,
  cyclomatic: {
    functions: complexities.length,
    average: Number((complexities.reduce((s, c) => s + c.value, 0) / complexities.length).toFixed(2)),
    max: complexities[0].value,
    above10: complexities.filter((c) => c.value > 10).length,
    top: complexities.slice(0, 10),
  },
  smells: { total: smells.length, byRule: Object.fromEntries(Object.entries(Object.groupBy(smells, (s) => s.rule)).map(([k, v]) => [k, v.length])), items: smells },
  duplication: {
    clones: cpd.statistics.total.clones,
    duplicatedLines: cpd.statistics.total.duplicatedLines,
    percentage: cpd.statistics.total.percentage,
    items: cpd.duplicates.map((d) => ({ first: `${d.firstFile.name}:${d.firstFile.start}`, second: `${d.secondFile.name}:${d.secondFile.start}`, lines: d.lines })),
  },
  audit: { all: audit(""), production: audit("--omit=dev") },
};
const outDir = "../04_Static_Verification/metrics";
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/${label}.json`, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ ...report, smells: { total: report.smells.total, byRule: report.smells.byRule } }, null, 1));
