import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function resolveBuildSiteUrl() {
  const raw =
    process.env.VITE_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '') ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '');
  return raw.replace(/\/+$/, '');
}

function seoHtmlPlugin() {
  const siteUrl = resolveBuildSiteUrl();
  return {
    name: 'seo-html-site-url',
    transformIndexHtml(html) {
      if (!siteUrl) {
        return html
          .replace(/^\s*<[^>]*data-requires-site-url="true"[^>]*>\r?\n?/gm, '')
          .replaceAll('__SITE_URL__', '');
      }
      return html
        .replaceAll(' data-requires-site-url="true"', '')
        .replaceAll('__SITE_URL__', siteUrl);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    seoHtmlPlugin(),
  ],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
      '/robots.txt': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
      '/sitemap.xml': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
})
