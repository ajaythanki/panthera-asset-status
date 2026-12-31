import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    dir: "src/tests",
    env: {
      JWT_SECRET: "secret-used-only-in-the-tests-123456",
      COOKIE_SECURE: "false", // tests use http
    },
  },
});
