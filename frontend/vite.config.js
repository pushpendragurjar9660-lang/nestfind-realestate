import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const { VITE_PROXY_TARGET } = loadEnv(mode, process.cwd(), "VITE_");

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        "/api": VITE_PROXY_TARGET || "http://localhost:5000",
      },
    },
  };
});
