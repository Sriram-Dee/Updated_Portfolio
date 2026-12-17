import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

/**
 * Injects noindex, nofollow on Vercel preview builds while keeping production indexable.
 */
function previewRobotsPlugin() {
  return {
    name: "preview-robots-meta",
    transformIndexHtml(html) {
      const isPreview =
        process.env.PREVIEW_NOINDEX === "true" ||
        process.env.VERCEL_ENV === "preview";
      if (!isPreview) return html;
      return html.replace(
        /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
        '<meta name="robots" content="noindex, nofollow" />',
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), previewRobotsPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "../frontend",
    emptyOutDir: true,
  },
});
