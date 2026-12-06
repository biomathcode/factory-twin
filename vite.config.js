import { defineConfig } from 'vite';

const input = process.env.SITE_URL;
const site = input ? new URL(input) : null;
if (site) {
  if (site.protocol !== 'https:' || site.username || site.password || site.search || site.hash) {
    throw new Error('SITE_URL must be a public HTTPS URL without credentials, a query, or a fragment.');
  }
  site.pathname = site.pathname.replace(/\/*$/, '/');
}
const xml = (value) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const jsonForHtml = (value) => JSON.stringify(value)
  .replaceAll('<', '\\u003c')
  .replaceAll('>', '\\u003e')
  .replaceAll('&', '\\u0026')
  .replaceAll('\u2028', '\\u2028')
  .replaceAll('\u2029', '\\u2029');
const description = 'Explore an interactive factory and practice fire extinguisher use and emergency evacuation.';

export default defineConfig({
  base: site?.pathname ?? './',
  resolve: {
    alias: [
      { find: /^three$/, replacement: 'three/webgpu' },
    ],
  },
  build: {
    rollupOptions: {
      output: {
        onlyExplicitManualChunks: true,
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core';
          if (id.endsWith('/three/build/three.webgpu.js') || id.endsWith('/three/build/three.tsl.js')) return 'three-webgpu';
        },
      },
    },
  },
  plugins: [{
    name: 'factory-site-metadata',
    transformIndexHtml(html) {
      const image = site && new URL('factory-preview.jpg', site).href;
      const application = {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Factory Twin',
        description,
        applicationCategory: 'EducationalApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Modern web browser with JavaScript. WebGPU or WebGL 2 is required for the 3D viewer.',
        inLanguage: 'en',
        ...(site ? { url: site.href, image } : {}),
      };
      const metadata = site ? [
        `<link rel="canonical" href="${xml(site.href)}">`,
        `<meta property="og:url" content="${xml(site.href)}">`,
        `<meta property="og:image" content="${xml(image)}">`,
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta property="og:image:alt" content="Isometric view of the Factory Twin production floor">',
        `<meta name="twitter:image" content="${xml(image)}">`,
        '<meta name="twitter:image:alt" content="Isometric view of the Factory Twin production floor">',
        '<meta name="robots" content="index,follow">',
      ] : [];
      const jsonLd = jsonForHtml(application);
      metadata.push(`<script type="application/ld+json">${jsonLd}</script>`);
      return html.replace('<!-- SITE_METADATA -->', metadata.join('\n    '));
    },
    generateBundle() {
      if (!site) return;
      const sitemap = new URL('sitemap.xml', site).href;
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${xml(site.href)}</loc></url></urlset>\n`,
      });
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\nSitemap: ${sitemap}\n`,
      });
    },
  }],
});
