// Builds the command line (src/cli and the format, model and checks code it uses) into
// dist-cli/cli.js for Node 20+. bin/syncrel.mjs runs it; `npm install` builds it (prepare).
import { defineConfig } from "vite";
import packageJson from "./package.json";

export default defineConfig({
  publicDir: false,
  define: { __APP_VERSION__: JSON.stringify(packageJson.version) },
  build: {
    ssr: "src/cli/main.ts",
    outDir: "dist-cli",
    emptyOutDir: true,
    target: "node20",
    minify: false,
    sourcemap: false,
    rollupOptions: { output: { entryFileNames: "cli.js", format: "es" } },
  },
});
