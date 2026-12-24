import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // Its files import each other without extensions, which only bundlers understand.
    server: { deps: { inline: ["@material/material-color-utilities"] } },
  },
});
