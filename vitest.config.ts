import { loadEnvFile } from "node:process";
import { defineConfig } from "vitest/config";

loadEnvFile(".env.dev");

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    globals: true,
    coverage: {
      include: ["src/**"],
      exclude: ["src/application/contracts/**", "src/external/observability/**"],
    },
  },
});
