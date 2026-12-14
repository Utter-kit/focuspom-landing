import { defineConfig } from "vite";

// Keep the public file URLs already used by the Netlify site and shared images.
export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        entryFileNames: "script.js",
        assetFileNames(asset) {
          const name = asset.names[0] ?? "";
          if (name.endsWith(".css")) return "styles.css";
          if (name.endsWith(".png")) return "assets/[name][extname]";
          return "assets/[name]-[hash][extname]";
        },
      },
    },
  },
});
