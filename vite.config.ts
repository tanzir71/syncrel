import { defineConfig } from "vite";
import packageJson from "./package.json";

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version),
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
  build: {
    target: "es2022",
    sourcemap: true,
    chunkSizeWarningLimit: 1024,
    rollupOptions: {
      input: {
        app: "index.html",
      },
      output: {
        manualChunks(id) {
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
