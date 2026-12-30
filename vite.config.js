import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Copies the raw /css and /js folders into /dist after build so pure
 * HTML/CSS/JS paths stay intact and human-editable in production output.
 */
function copyStaticFolders() {
  return {
    name: 'copy-static-folders',
    apply: 'build',
    closeBundle(error) {
      if (error) return;
      const distDir = path.resolve(__dirname, 'dist');
      if (!fs.existsSync(distDir)) return;

      for (const folder of ['css', 'js']) {
        const src = path.resolve(__dirname, folder);
        const dest = path.resolve(distDir, folder);
        if (fs.existsSync(src)) {
          fs.cpSync(src, dest, { recursive: true, force: true });
        }
      }

      const vercelFile = path.resolve(__dirname, 'vercel.json');
      if (fs.existsSync(vercelFile)) {
        fs.copyFileSync(vercelFile, path.resolve(distDir, 'vercel.json'));
      }
    },
  };
}

export default defineConfig({
  plugins: [copyStaticFolders()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(__dirname, 'index.html'),
    },
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
