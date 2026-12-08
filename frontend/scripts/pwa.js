/**
 * Ferramentas da build para a PWA (ARCHITECTURE 4.5; T12.4).
 *
 * O service worker pré-guarda a casca da aplicação, mas não o código da administração:
 * o aluno nunca o descarrega (ARCHITECTURE 4.1). `separarAdmin()` descobre, a partir do
 * grafo de módulos da build, os ficheiros que só a administração usa, e `semAdmin` tira-os
 * da lista de pré-cache do Workbox.
 */

/** Módulos de entrada da administração (páginas e layout). */
const ADMIN = /\/src\/(paginas\/admin\/|layouts\/LayoutAdmin\.vue)/;

/**
 * Ficheiros (JS e CSS) que só a administração usa.
 * Parte da entrada e segue os imports estáticos e dinâmicos, sem entrar nas páginas de
 * administração: o que fica por visitar só é alcançável a partir delas.
 * @param {Record<string, object>} bundle o `bundle` do hook generateBundle
 * @returns {Set<string>}
 */
export function ficheirosSoAdmin(bundle) {
  const chunks = Object.values(bundle).filter((item) => item.type === 'chunk');
  const porFicheiro = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const eAdmin = (chunk) => Boolean(chunk.facadeModuleId && ADMIN.test(chunk.facadeModuleId));

  const visitados = new Set();
  const porVisitar = chunks.filter((chunk) => chunk.isEntry && !eAdmin(chunk));
  while (porVisitar.length) {
    const chunk = porVisitar.pop();
    if (visitados.has(chunk.fileName)) continue;
    visitados.add(chunk.fileName);
    for (const ficheiro of [...(chunk.imports ?? []), ...(chunk.dynamicImports ?? [])]) {
      const seguinte = porFicheiro.get(ficheiro);
      if (seguinte && !eAdmin(seguinte) && !visitados.has(ficheiro)) porVisitar.push(seguinte);
    }
  }

  const cssUsado = new Set();
  for (const ficheiro of visitados) {
    for (const css of porFicheiro.get(ficheiro).viteMetadata?.importedCss ?? []) cssUsado.add(css);
  }

  const soAdmin = new Set();
  for (const chunk of chunks) {
    if (visitados.has(chunk.fileName)) continue;
    soAdmin.add(chunk.fileName);
    for (const css of chunk.viteMetadata?.importedCss ?? []) {
      if (!cssUsado.has(css)) soAdmin.add(css);
    }
  }
  return soAdmin;
}

/** Plugin do Vite que regista os ficheiros só da administração em `destino`. */
export function separarAdmin(destino) {
  return {
    name: 'vanuza:separar-admin',
    apply: 'build',
    generateBundle(_opcoes, bundle) {
      destino.clear();
      for (const ficheiro of ficheirosSoAdmin(bundle)) destino.add(ficheiro);
    },
  };
}

/**
 * `manifestTransforms` do Workbox: tira da pré-cache os ficheiros de `soAdmin`.
 * @param {Set<string>} soAdmin
 */
export const semAdmin = (soAdmin) => async (entradas) => ({
  manifest: entradas.filter((entrada) => !soAdmin.has(entrada.url)),
  warnings: [],
});

/**
 * Política de segurança de conteúdo (ARCHITECTURE 4.8; T12.5), por `<meta>` porque o
 * GitHub Pages não permite cabeçalhos. `frame-ancestors` não funciona em `<meta>`.
 * @param {string} urlApi VITE_API_URL
 */
export function politicaSeguranca(urlApi) {
  const api = new URL(urlApi).origin;
  return [
    "default-src 'self'",
    "script-src 'self'",
    // Sem 'unsafe-inline': o Vue aplica os estilos dinâmicos pelo CSSOM (element.style),
    // que a CSP permite; nenhum template tem atributos style estáticos.
    "style-src 'self'",
    "font-src 'self'",
    "img-src 'self' data: https:",
    `connect-src 'self' ${api}`,
    'frame-src https://www.youtube-nocookie.com',
    "media-src 'none'",
    "object-src 'none'",
    "worker-src 'self'",
    "manifest-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

/** Plugin do Vite que acrescenta a CSP ao index.html da build (não em desenvolvimento). */
export function cspNaBuild(urlApi) {
  return {
    name: 'vanuza:csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: () => [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: politicaSeguranca(urlApi) },
          injectTo: 'head-prepend',
        },
      ],
    },
  };
}
