/**
 * Ortak Istanbul enstrümantasyonu. Vitest (vite eklentisi) ve üretim derlemesi (Turbopack yükleyicisi)
 * aynı kaynağı aynı ayarla işler; böylece iki kaynaktan gelen sayaçlar birebir birleştirilebilir.
 * Kapsam dışı: üretilen Prisma istemcisi, shadcn bileşenleri (components/ui), tip bildirimleri.
 */
const path = require("node:path");
const { createInstrumenter } = require("istanbul-lib-instrument");

const ROOT = path.resolve(__dirname, "../..");

function coveredPath(file) {
  const relative = path.relative(ROOT, file.split("?")[0]).replaceAll("\\", "/");
  const included = /^src\/.+\.tsx?$/.test(relative) && !relative.endsWith(".d.ts");
  return included && !/^src\/(generated|components\/ui)\//.test(relative) ? relative : null;
}

function instrument(source, relativePath) {
  const instrumenter = createInstrumenter({
    esModules: true,
    coverageGlobalScopeFunc: false,
    coverageGlobalScope: "globalThis",
    parserPlugins: ["typescript", ...(relativePath.endsWith(".tsx") ? ["jsx"] : [])],
  });
  const code = instrumenter.instrumentSync(source.replaceAll("\r\n", "\n"), relativePath);
  return { code, coverage: instrumenter.lastFileCoverage() };
}

/** Turbopack/webpack yükleyicisi */
module.exports = function coverageLoader(source) {
  const file = coveredPath(this.resourcePath);
  return file ? instrument(source, file).code : source;
};
Object.assign(module.exports, { ROOT, coveredPath, instrument });
