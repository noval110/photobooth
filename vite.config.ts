import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Cloudflare quick tunnel used to open the dev server from other devices.
    allowedHosts: ["intimate-outsourcing-stripes-cloudy.trycloudflare.com"],
  },
});
