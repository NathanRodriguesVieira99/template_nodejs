import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { defineConfig } from "vite-plus";

if (existsSync(".env.dev")) loadEnvFile(".env.dev");

export default defineConfig({
  envDir: false,
  resolve: {
    tsconfigPaths: true,
  },
  lint: {
    plugins: ["vitest", "node", "typescript"],
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    categories: { correctness: "warn", suspicious: "warn", perf: "warn" },
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      "eslint/one-var": ["off"],
      "typescript/no-explicit-any": "off",
      "eslint/no-unused-vars": "warn",
      "eslint/curly": ["off"],
      "vitest/warn-todo": "off",
      "eslint/eqeqeq": "warn",
      "eslint/prefer-template": "warn",
      "eslint/object-shorthand": "warn",
      "eslint/no-unneeded-ternary": "warn",
      "eslint/preserve-caught-error": "off",
      "typescript/no-non-null-assertion": "warn",
      "typescript/no-unsafe-declaration-merging": "error",
      "typescript/prefer-as-const": "warn",
      "typescript/no-floating-promises": "warn",
      "typescript/await-thenable": "warn",
      "typescript/triple-slash-reference": "warn",
      "typescript/no-misused-new": "warn",
      "typescript/no-extraneous-class": "off",
    },
    options: { typeAware: true, typeCheck: true },
  },
  fmt: {
    semi: true,
    singleQuote: false,
    trailingComma: "all",
    tabWidth: 2,
    useTabs: false,
    printWidth: 100,
    bracketSpacing: true,
    arrowParens: "always",
    endOfLine: "lf",
    sortPackageJson: false,
    ignorePatterns: [],
  },
  pack: {
    entry: ["src/main.ts"],
    format: ["esm"],
    outDir: "dist",
    outExtensions: () => ({ js: ".js" }),
  },
  test: {
    globals: true,
    coverage: {
      include: ["src/**"],
      exclude: ["src/application/contracts/**", "src/external/observability/**"],
    },
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
  staged: {
    "*.ts": ["vp lint --fix", "vp fmt"],
  },
});
