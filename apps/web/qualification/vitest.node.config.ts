import { fileURLToPath } from "node:url";
import { defineConfig } from "vite-plus";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const lib = fileURLToPath(new URL("../src/lib", import.meta.url));

export default defineConfig({
  root,
  resolve: {
    alias: { "#lib": lib, "$lib": lib },
  },
  test: {
    include: [
      "apps/web/qualification/**/*.node.test.ts",
      "apps/web/src/**/*.{test,spec}.{ts,js}",
      "packages/contracts/src/**/*.{test,spec}.{ts,js}",
      "packages/views/src/**/*.{test,spec}.{ts,js}",
    ],
    exclude: ["**/*.browser.{test,spec}.{ts,js}", "**/node_modules/**", "**/build/**"],
    environment: "node",
  },
});
