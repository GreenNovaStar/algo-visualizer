import { defineConfig } from "vitest/config";

// `vite build` produces the library; `vite build --mode demo` builds the demo page.
export default defineConfig(({ mode }) =>
  mode === "demo"
    ? { build: { outDir: "dist-demo" } }
    : {
        build: {
          lib: {
            entry: "src/index.ts",
            name: "AlgoVisualizer",
            fileName: "algo-visualizer",
          },
          copyPublicDir: false,
        },
        test: { include: ["tests/**/*.test.ts"] },
      },
);
