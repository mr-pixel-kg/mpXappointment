import path from "path";

import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@widget": path.resolve(__dirname, "src/widget"),
    },
  },
  plugins: [vue(), tailwindcss()],
});
