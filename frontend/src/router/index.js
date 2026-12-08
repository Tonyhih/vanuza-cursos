import { createRouter, createWebHistory } from 'vue-router';

/**
 * Rotas da aplicação (PRD 7, ARCHITECTURE 4.1). As páginas carregam-se de forma diferida.
 * Meta: titulo, publico, requerSessao, requerAdmin, apenasVisitantes, semNavAluno.
 * As guardas de sessão chegam em F4 (T4.7).
 */
export const rotas = [
  {
    path: '/',
    name: 'inicio',
    component: () => import('../paginas/publico/PaginaInicio.vue'),
    meta: { publico: true },
  },
  ...(import.meta.env.DEV
    ? [
        {
          path: '/_design',
          name: 'design',
          component: () => import('../paginas/interno/PaginaDesign.vue'),
          meta: { publico: true, titulo: 'Sistema de design' },
        },
      ]
    : []),
  {
    path: '/:caminho(.*)*',
    name: 'nao-encontrada',
    component: () => import('../paginas/publico/PaginaNaoEncontrada.vue'),
    meta: { publico: true, titulo: 'Página não encontrada' },
  },
];

const NOME_SITE = 'Vanuza Cursos';

/**
 * @param {import('vue-router').RouterHistory} [historia]
 */
export function criarRouter(historia = createWebHistory(import.meta.env.BASE_URL)) {
  const router = createRouter({
    history: historia,
    routes: rotas,
    scrollBehavior(_para, _de, posicaoGuardada) {
      return posicaoGuardada ?? { top: 0 };
    },
  });

  router.afterEach((para) => {
    document.title = para.meta.titulo ? `${para.meta.titulo} | ${NOME_SITE}` : NOME_SITE;
  });

  return router;
}
