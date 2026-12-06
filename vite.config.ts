import { defineConfig } from "vite";
import packageJson from "./package.json";

// Vite runs this file in Node. The browser code has no Node types, so declare
// the one global used here instead of pulling @types/node into every file.
declare const process: { env: Record<string, string | undefined> };

const env = process.env;
const build = {
  sha: env.SYNCREL_BUILD_SHA || "local",
  ref: env.SYNCREL_BUILD_REF || "local",
  milestone: env.SYNCREL_MILESTONE || "local",
  time: new Date().toISOString(),
};

export default defineConfig({
  base: "./",
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version),
    __BUILD__: JSON.stringify(build),
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
  build: {
    target: "es2022",
    sourcemap: true,
    chunkSizeWarningLimit: 1024,
    // scripts/check-bundle.mjs reads the manifest to budget each entry.
    manifest: true,
    rollupOptions: {
      input: {
        landing: "index.html",
        app: "legacy/index.html",
        viewer: "app/index.html",
        gallery: "gallery/index.html",
      },
      output: {
        manualChunks(id) {
          // Rollup's CommonJS helpers are shared by Yjs and Dexie; keep them out of the sync chunk
          // so the viewer does not load Yjs to reach them.
          if (id.includes("commonjsHelpers")) return "commonjs-helpers";
          const normalized = id.replaceAll("\\", "/");
          if (
            normalized.includes("/node_modules/yjs/") ||
            normalized.includes("/node_modules/y-indexeddb/") ||
            normalized.includes("/node_modules/y-webrtc/") ||
            normalized.includes("/node_modules/lib0/")
          ) {
            return "sync";
          }
        },
      },
    },
  },
});
