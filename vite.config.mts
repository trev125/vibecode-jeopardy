import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';

export default defineConfig({
  root: 'frontend',
  plugins: [
    svelte({
      preprocess: vitePreprocess(),
    })
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
      '/get_state': 'http://localhost:3000',
      '/ready': 'http://localhost:3000',
      '/set_daily_double': 'http://localhost:3000',
      '/correct': 'http://localhost:3000',
      '/incorrect': 'http://localhost:3000',
      '/reset_scores': 'http://localhost:3000',
      '/reset_buzzers': 'http://localhost:3000',
      '/reset_buzzers_exclude': 'http://localhost:3000',
      '/disable_buzzers': 'http://localhost:3000',
      '/enable_single_player': 'http://localhost:3000',
      '/skip_question': 'http://localhost:3000',
      '/ws': {
        target: 'ws://localhost:3000',
        ws: true,
      },
    },
  },
  build: {
    outDir: '../dist/frontend',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        board: resolve(__dirname, 'frontend/index.html'),
        admin: resolve(__dirname, 'frontend/admin.html'),
      },
    },
  },
});
