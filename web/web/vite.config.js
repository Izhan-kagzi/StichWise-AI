import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Frontend only. The calculation engine, trained model and reference data are
// plain files under src/ (see ../tools/sync_web.py), so no server is needed.
export default defineConfig({
  plugins: [react()],
  build: { outDir: "dist", chunkSizeWarningLimit: 900 },
});
