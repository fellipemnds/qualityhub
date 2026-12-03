import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// O front do QualityHub (C0). Em desenvolvimento, o /api vai para o backend (npm run dev na raiz, porta 3333): a mesma
// origem da produção, onde o Caddy faz esse papel (TRD §7.1). O build vai para deploy/front, a pasta que o Caddy serve
export default defineConfig({
    plugins: [react(), tailwindcss()],
    resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
    server: { proxy: { "/api": "http://127.0.0.1:3333" } },
    build: { outDir: "../deploy/front", emptyOutDir: true },
});
