import { URL, fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import viteTsConfigPaths from "vite-tsconfig-paths";

import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

// TanStack Start and Nitro pull a second copy of React into the Vitest module
// graph, which breaks every component test with "invalid hook call" (#185).
// Tests render plain React and mock server functions, so they don't need them.
const isTest = process.env.VITEST === "true";

const config = defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  plugins: [
    devtools(),
    // this is the plugin that enables path aliases
    viteTsConfigPaths({
      projects: ["./tsconfig.json"],
    }),
    tailwindcss(),
    ...(isTest ? [] : [tanstackStart(), nitro()]),
    viteReact(),
  ],
  test: {
    environment: "jsdom",
    globals: true,
    css: true,
    setupFiles: ["./src/test/setup.ts"],
    env: { VITE_API_URL: "http://localhost:5000" },
  },
});

export default config;
