/** Statik analiz raporu için ölçüm yapılandırması: önce/sonra ölçümleri bu dosyayla, aynı ayarla alınır. */
import sonarjs from "eslint-plugin-sonarjs";
import tseslint from "typescript-eslint";

const metricsConfig = [
  { ignores: ["src/generated/**", "src/components/ui/**", "**/*.d.ts"] },
  { linterOptions: { reportUnusedDisableDirectives: "off" } },
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname, ecmaFeatures: { jsx: true } },
    },
    plugins: { ...sonarjs.configs.recommended.plugins },
    rules: {
      ...sonarjs.configs.recommended.rules,
      "sonarjs/cognitive-complexity": ["warn", 15],
      // Eşik 0: her fonksiyonun çevrimsel karmaşıklığı raporlanır; dağılım betikte hesaplanır.
      complexity: ["warn", 0],
    },
  },
];

export default metricsConfig;
