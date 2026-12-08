import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';
import { cspNaBuild, semAdmin, separarAdmin } from './scripts/pwa.js';

const CREME = '#FBF8F2';

export default defineConfig(({ mode }) => {
  const ambiente = loadEnv(mode, process.cwd(), 'VITE_');
  const soAdmin = new Set();
  return {
    base: ambiente.VITE_BASE || '/',
    plugins: [
      vue(),
      separarAdmin(soAdmin),
      cspNaBuild(ambiente.VITE_API_URL || 'http://localhost:3000'),
      // PWA (ARCHITECTURE 4.5; T12.4). O registo e os avisos estão em src/pwa/.
      VitePWA({
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: ['favicon.svg', 'icones/apple-touch-icon.png'],
        manifest: {
          id: './',
          name: 'Vanuza Cursos',
          short_name: 'Vanuza Cursos',
          description:
            'Cursos online e workshops presenciais de etiqueta, protocolo e imagem, com a Vanuza.',
          lang: 'pt-AO',
          dir: 'ltr',
          display: 'standalone',
          orientation: 'portrait',
          theme_color: CREME,
          background_color: CREME,
          categories: ['education'],
          icons: [
            { src: 'icones/icone-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            {
              src: 'icones/icone-mascaravel-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // Casca: HTML, JS e CSS (sem os da administração), fontes e ícones.
          // Os ícones do manifesto e os includeAssets entram automaticamente.
          globPatterns: ['**/*.{html,js,css,woff2}'],
          manifestTransforms: [semAdmin(soAdmin)],
          // Qualquer navegação abre a casca, com ou sem internet (ARCHITECTURE 4.2, ponto 3).
          navigateFallback: 'index.html',
          // Endereços de ficheiros (catalogo.json, sitemap.xml…) vão sempre à rede.
          navigateFallbackDenylist: [/\/[^/?]+\.[^/?]+$/],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              // Código fora da pré-cache (a administração): guardado depois do 1.º uso.
              urlPattern: ({ sameOrigin, url }) => sameOrigin && url.pathname.includes('/assets/'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'vanuza-assets',
                expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 },
              },
            },
            {
              // Catálogo público da build: rede primeiro; sem internet, a cópia guardada.
              urlPattern: ({ sameOrigin, url }) =>
                sameOrigin && url.pathname.endsWith('/catalogo.json'),
              handler: 'NetworkFirst',
              options: { cacheName: 'vanuza-catalogo', networkTimeoutSeconds: 4 },
            },
            // A API e o YouTube não têm regra: vão sempre à rede e nunca ficam guardados.
          ],
        },
      }),
    ],
    test: {
      environment: 'jsdom',
      include: ['testes/**/*.test.js'],
      setupFiles: ['testes/preparar.js'],
    },
  };
});
