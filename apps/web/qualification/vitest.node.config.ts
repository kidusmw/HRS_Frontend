import { defineConfig } from "vite-plus";

export default defineConfig({
  test: {
    include: ["qualification/**/*.node.test.ts"],
    environment: "node",
  },
});
