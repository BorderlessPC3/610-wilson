import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  envDir: path.resolve(__dirname, "../.."),
  resolve: {
    alias: {
      "@qi/config": path.resolve(__dirname, "../../packages/config/src/index.ts"),
      "@qi/contracts": path.resolve(__dirname, "../../packages/contracts/src/index.ts"),
      "@qi/domain": path.resolve(__dirname, "../../packages/domain/src/index.ts"),
    },
  },
  server: { port: 5173 },
  build: {
    outDir: "dist",
    sourcemap: true,
  },
});
