import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const page = path => fileURLToPath(new URL(path, import.meta.url));

// Both pages share the runtime. Keep direct links to the full-size previews stable.
export default defineConfig({
  build: {
    rolldownOptions: {
      input: { zh: page("./index.html"), en: page("./en/index.html") },
      output: {
        entryFileNames: "assets/[name]-[hash].js",
        assetFileNames(asset) {
          const name = asset.names[0] ?? "";
          if (name.endsWith(".css")) return "assets/[name]-[hash].css";
          if (name.endsWith(".png") || name === "focuspom-overview-en.webp") return "assets/[name][extname]";
          return "assets/[name]-[hash][extname]";
        },
      },
    },
  },
});
