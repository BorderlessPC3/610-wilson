import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    exclude: ["tests/e2e/**"],
  },
  resolve: {
    alias: {
      "@qi/config": path.resolve(__dirname, "packages/config/src/index.ts"),
      "@qi/contracts": path.resolve(__dirname, "packages/contracts/src/index.ts"),
      "@qi/domain": path.resolve(__dirname, "packages/domain/src/index.ts"),
      "@qi/validation": path.resolve(__dirname, "packages/validation/src/index.ts"),
    },
  },
});
