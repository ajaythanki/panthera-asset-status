import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  server: {
    // API is on the same address for the browser, so login cookie works
    proxy: { "/api": "http://localhost:8080" },
  },
  test: {
    environment: "jsdom",
    dir: "src/tests",
    setupFiles: "src/tests/setup.ts",
  },
});
