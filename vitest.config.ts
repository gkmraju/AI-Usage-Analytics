import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/**/*.test.ts", "apps/local-service/**/*.test.ts"],
    environment: "node"
  }
});
