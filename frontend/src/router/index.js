import { createRouter, createWebHistory } from 'vue-router';
import { useSessao } from '../stores/sessao.js';
import { decidirAcesso } from './guardas.js';
import { aplicarTitulo } from '../composables/useTitulo.js';

/**
 * Rotas da aplicação (PRD 7, ARCHITECTURE 4.1). As páginas carregam-se de forma diferida.
 * Meta: titulo, descricao (meta description), layout ('publico' | 'focado' | 'conta' | 'admin'), requerSessao, requerAdmin,
 * apenasVisitantes, semNavAluno, semWhatsapp.
 */
export const rotas = [
  {
    path: '/',
    name: 'inicio',
    component: () => import('../paginas/publico/PaginaInicio.vue'),
  },
  {
    path: '/cursos',
    name: 'cursos',
    component: () => import('../paginas/publico/PaginaCursos.vue'),
    meta: {
      titulo: 'Cursos',
      descricao:
        'Cursos online de etiqueta, protocolo e imagem pessoal. Veja o programa e uma aula de amostra grátis.',
    },
  },
  {
    path: '/cursos/:slug',
    name: 'curso',
    component: () => import('../paginas/publico/PaginaCurso.vue'),
    // O título real (nome do curso) é aplicado pela página com useTitulo.
    // Sem o botão flutuante de WhatsApp: no telemóvel a barra de compra ocupa o fundo.
    meta: { titulo: 'Curso', semWhatsapp: true },
  },
  {
    // Pedido criado (DESIGN 12.4): ?referencia= vem da página do curso.
    path: '/checkout/:slug',
    name: 'pedido-criado',
    component: () => import('../paginas/aluno/PaginaPedidoCriado.vue'),
    meta: { titulo: 'Pedido registado', layout: 'focado', requerSessao: true },
  },
  {
    path: '/workshops',
    name: 'workshops',
    component: () => import('../paginas/publico/PaginaWorkshops.vue'),
    meta: {
      titulo: 'Workshops',
      descricao:
        'Workshops presenciais de etiqueta para crianças e adultos, em Luanda. Datas, sessões e inscrições.',
    },
  },
  {
    path: '/workshops/:slug',
    name: 'workshop',
    component: () => import('../paginas/publico/PaginaWorkshop.vue'),
    // O título real (nome do workshop) é aplicado pela página com useTitulo.
    meta: { titulo: 'Workshop' },
  },
  {
    // Inscrição (DESIGN 12.6): sessão, participante e idade num só passo.
    path: '/workshops/:slug/inscrever',
    name: 'workshop-inscrever',
    component: () => import('../paginas/aluno/PaginaInscricaoWorkshop.vue'),
    meta: { titulo: 'Inscrição no workshop', layout: 'focado', requerSessao: true },
  },
  {
    // Pedido de workshop criado: o mesmo ecrã do pedido de curso (DESIGN 12.4).
    path: '/workshops/:slug/pedido',
    name: 'workshop-pedido',
    component: () => import('../paginas/aluno/PaginaPedidoCriado.vue'),
    meta: { titulo: 'Pedido registado', layout: 'focado', requerSessao: true },
  },
  {
    // Verificação pública de um certificado (DESIGN 12.10): o endereço impresso no PDF.
    path: '/certificados/:codigo?',
    name: 'certificado',
    component: () => import('../paginas/publico/PaginaCertificado.vue'),
    meta: {
      titulo: 'Verificar certificado',
      descricao: 'Confirme se um certificado da Vanuza Cursos é autêntico, pelo seu código.',
    },
  },
  {
    path: '/privacidade',
    name: 'privacidade',
    component: () => import('../paginas/publico/PaginaPrivacidade.vue'),
    meta: { titulo: 'Política de privacidade' },
  },
  {
    path: '/termos',
    name: 'termos',
    component: () => import('../paginas/publico/PaginaTermos.vue'),
    meta: { titulo: 'Termos de utilização' },
  },

  // Entrar e criar conta (DESIGN 12.7): layout focado, sem distrações.
  {
    path: '/entrar',
    name: 'entrar',
    component: () => import('../paginas/publico/PaginaEntrar.vue'),
    meta: { titulo: 'Entrar', layout: 'focado', apenasVisitantes: true },
  },
  {
    path: '/registar',
    name: 'registar',
    component: () => import('../paginas/publico/PaginaRegistar.vue'),
    meta: { titulo: 'Criar conta', layout: 'focado', apenasVisitantes: true },
  },
  {
    path: '/recuperar',
    name: 'recuperar',
    component: () => import('../paginas/publico/PaginaRecuperar.vue'),
    meta: { titulo: 'Recuperar a palavra-passe', layout: 'focado' },
  },
  {
    path: '/redefinir',
    name: 'redefinir',
    component: () => import('../paginas/publico/PaginaRedefinir.vue'),
    meta: { titulo: 'Nova palavra-passe', layout: 'focado' },
  },

  // Leitor de aula (DESIGN 12.9): sem a aula no endereço, abre onde a pessoa parou.
  {
    path: '/aprender/:slug/:aulaId?',
    name: 'aprender',
    component: () => import('../paginas/aluno/PaginaAula.vue'),
    meta: { titulo: 'Aula', layout: 'leitor', requerSessao: true },
  },

  // Área do aluno (PRD 7).
  {
    path: '/conta',
    redirect: { name: 'conta-cursos' },
  },
  {
    path: '/conta/cursos',
    name: 'conta-cursos',
    component: () => import('../paginas/aluno/PaginaMeusCursos.vue'),
    meta: { titulo: 'Os meus cursos', layout: 'conta', requerSessao: true },
  },
  {
    path: '/conta/workshops',
    name: 'conta-workshops',
    component: () => import('../paginas/aluno/PaginaMinhasInscricoes.vue'),
    meta: { titulo: 'As minhas inscrições', layout: 'conta', requerSessao: true },
  },
  {
    path: '/conta/pedidos',
    name: 'conta-pedidos',
    component: () => import('../paginas/aluno/PaginaMeusPedidos.vue'),
    meta: { titulo: 'Os meus pedidos', layout: 'conta', requerSessao: true },
  },
  {
    path: '/conta/perfil',
    name: 'conta-perfil',
    component: () => import('../paginas/aluno/PaginaPerfil.vue'),
    meta: { titulo: 'Perfil', layout: 'conta', requerSessao: true },
  },

  // Administração: bloco separado que o aluno nunca descarrega (ARCHITECTURE 4.1).
  {
    path: '/admin',
    name: 'admin',
    component: () => import('../paginas/admin/PaginaPainel.vue'),
    meta: { titulo: 'Painel', layout: 'admin', requerAdmin: true },
  },
  {
    path: '/admin/cursos',
    name: 'admin-cursos',
    component: () => import('../paginas/admin/PaginaCursos.vue'),
    meta: { titulo: 'Cursos', layout: 'admin', requerAdmin: true },
  },
  {
    path: '/admin/cursos/novo',
    name: 'admin-curso-novo',
    component: () => import('../paginas/admin/PaginaEditorCurso.vue'),
    meta: { titulo: 'Novo curso', layout: 'admin', requerAdmin: true },
  },
  {
    path: '/admin/cursos/:id',
    name: 'admin-curso',
    component: () => import('../paginas/admin/PaginaEditorCurso.vue'),
    meta: { titulo: 'Editar curso', layout: 'admin', requerAdmin: true },
  },
  {
    path: '/admin/workshops',
    name: 'admin-workshops',
    component: () => import('../paginas/admin/PaginaWorkshops.vue'),
    meta: { titulo: 'Workshops', layout: 'admin', requerAdmin: true },
  },
  {
    path: '/admin/workshops/novo',
    name: 'admin-workshop-novo',
    component: () => import('../paginas/admin/PaginaEditorWorkshop.vue'),
    meta: { titulo: 'Novo workshop', layout: 'admin', requerAdmin: true },
  },
  {
    path: '/admin/workshops/:id',
    name: 'admin-workshop',
    component: () => import('../paginas/admin/PaginaEditorWorkshop.vue'),
    meta: { titulo: 'Editar workshop', layout: 'admin', requerAdmin: true },
  },
  {
    path: '/admin/pedidos',
    name: 'admin-pedidos',
    component: () => import('../paginas/admin/PaginaPedidos.vue'),
    meta: { titulo: 'Pedidos', layout: 'admin', requerAdmin: true },
  },
  {
    path: '/admin/alunos',
    name: 'admin-alunos',
    component: () => import('../paginas/admin/PaginaAlunos.vue'),
    meta: { titulo: 'Alunos', layout: 'admin', requerAdmin: true },
  },
  {
    path: '/admin/alunos/:id',
    name: 'admin-aluno',
    component: () => import('../paginas/admin/PaginaAluno.vue'),
    meta: { titulo: 'Aluno', layout: 'admin', requerAdmin: true },
  },
  {
    path: '/admin/certificados',
    name: 'admin-certificados',
    component: () => import('../paginas/admin/PaginaCertificados.vue'),
    meta: { titulo: 'Certificados', layout: 'admin', requerAdmin: true },
  },
  {
    path: '/admin/configuracoes',
    name: 'admin-configuracoes',
    component: () => import('../paginas/admin/PaginaConfiguracoes.vue'),
    meta: { titulo: 'Configurações', layout: 'admin', requerAdmin: true },
  },

  ...(import.meta.env.DEV
    ? [
        {
          path: '/_design',
          name: 'design',
          component: () => import('../paginas/interno/PaginaDesign.vue'),
          meta: { titulo: 'Sistema de design' },
        },
      ]
    : []),
  {
    path: '/:caminho(.*)*',
    name: 'nao-encontrada',
    component: () => import('../paginas/publico/PaginaNaoEncontrada.vue'),
    meta: { titulo: 'Página não encontrada' },
  },
];

/**
 * @param {import('vue-router').RouterHistory} [historia]
 */
export function criarRouter(historia = createWebHistory(import.meta.env.BASE_URL)) {
  const router = createRouter({
    history: historia,
    routes: rotas,
    scrollBehavior(para, _de, posicaoGuardada) {
      if (posicaoGuardada) return posicaoGuardada;
      // Ligações para secções (ex.: "/#cursos"): deixa espaço para o cabeçalho fixo de 64 px.
      if (para.hash) return { el: para.hash, top: 72, behavior: 'smooth' };
      return { top: 0 };
    },
  });

  router.beforeEach(async (para) => {
    const { requerSessao, requerAdmin, apenasVisitantes } = para.meta;
    if (!requerSessao && !requerAdmin && !apenasVisitantes) return true;
    const sessao = useSessao();
    await sessao.iniciar();
    return decidirAcesso(para, sessao);
  });

  router.afterEach((para) => {
    aplicarTitulo(para.meta.titulo, para.meta.descricao);
  });

  return router;
}
