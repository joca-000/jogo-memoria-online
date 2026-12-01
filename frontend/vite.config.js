import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],
    server: {
        host: true,  // aceita acessos de outros computadores da rede local
        port: 5173
    },
    preview: {
        host: true,
        port: 5173
    }
});
