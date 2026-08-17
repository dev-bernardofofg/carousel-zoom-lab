import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    // Exposto na rede para abrir pelo IP no celular — a pinça e o duplo toque
    // só podem ser validados em aparelho real.
    host: true,
    port: 5180,
  },
});
