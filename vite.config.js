import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative asset URLs work on a custom domain, Cloudflare, and a GitHub
  // Pages repository subpath without platform-specific builds.
  base: './',
  plugins: [tailwindcss()],
  build: {
    assetsInlineLimit: 0,
  },
});
