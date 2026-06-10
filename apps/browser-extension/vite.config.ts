import react from "@vitejs/plugin-react";
import fs from "node:fs/promises";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "copy-extension-assets",
      async closeBundle() {
        await fs.copyFile("manifest.json", "dist/manifest.json");
        await fs.cp("icons", "dist/icons", { recursive: true });
      }
    }
  ],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: "popup.html",
        options: "options.html",
        background: "src/background.ts"
      },
      output: {
        entryFileNames: "assets/[name].js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name].[ext]"
      }
    }
  }
});
