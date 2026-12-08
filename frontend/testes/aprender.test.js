import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { CHAVE_SESSAO } from '../src/stores/sessao.js';
import { useNotificacoes } from '../src/stores/notificacoes.js';
import { ADMIN, erroApi, montarApp, respostaApi, simularApi } from './montar.js';
import { CARTAO_PUBLICO } from './dados.js';

const ALUNA = { id: 'u1', nome: 'Maria Silva', papel: 'aluno' };
const aula = (id, titulo, extra = {}) => ({
  id,
  titulo,
  duracaoMin: 5,
  gratuita: false,
  idVideo: 'dQw4w9WgXcQ',
  descricao: null,
  ...extra,
});
const LEITOR = {
  ...CARTAO_PUBLICO,
  estado: 'publicado',
  descricao: 'Curso.',
  aprendizagens: [],
  modulos: [
    {
      id: 'm1',
      titulo: 'Começar',
      aulas: [
        aula('a1', 'Boas-vindas'),
        aula('a2', 'Os talheres', { descricao: 'Primeiro.\n\nSegundo.' }),
      ],
    },
    { id: 'm2', titulo: 'À mesa', aulas: [aula('a3', 'Os copos')] },
  ],
};
const progresso = (extra = {}) => ({
  aulasConcluidas: [],
  ultimaAulaId: null,
  percentagem: 0,
  concluidoEm: null,
  ...extra,
});

async function esperar(condicao) {
  await vi.waitFor(async () => {
    await flushPromises();
    expect(condicao()).toBe(true);
  });
}

function entrarComo(utilizador) {
  localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
  return ['GET', /^\/api\/auth\/eu$/, respostaApi(200, { dados: utilizador })];
}

const texto = (elemento) => elemento.text().replace(/\s+/g, ' ').trim();
const botao = (wrapper, nome) => wrapper.findAll('button').find((b) => texto(b) === nome);

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('Os meus cursos', () => {
  it('"Continuar onde parou" em destaque e a lista com o progresso', async () => {
    const lista = [
      {
        curso: { ...CARTAO_PUBLICO, totalAulas: 3 },
        progresso: { percentagem: 33, aulasConcluidas: 1, ultimaAulaId: 'a2', concluidoEm: null },
        certificado: null,
      },
      {
        curso: {
          ...CARTAO_PUBLICO,
          id: 'c2',
          slug: 'protocolo',
          titulo: 'Protocolo',
          totalAulas: 2,
        },
        progresso: {
          percentagem: 100,
          aulasConcluidas: 2,
          ultimaAulaId: 'b2',
          concluidoEm: '2026-12-01T10:00:00Z',
        },
        certificado: null,
      },
    ];
    vi.stubGlobal(
      'fetch',
      simularApi([
        entrarComo(ALUNA),
        ['GET', /^\/api\/eu\/cursos$/, respostaApi(200, { dados: lista })],
      ]),
    );
    const { wrapper } = await montarApp('/conta/cursos');
    await esperar(() => wrapper.text().includes('Continuar onde parou'));

    expect(wrapper.find('h1').text()).toBe('Olá, Maria');
    const continuar = wrapper.find('.continuar');
    expect(continuar.text()).toContain('Etiqueta à Mesa');
    expect(continuar.text()).toContain('1 de 3 aulas concluídas');
    expect(continuar.find('a').attributes('href')).toBe('/aprender/etiqueta-a-mesa');
    expect(continuar.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('33');

    const cartoes = wrapper.findAll('.curso-aluno');
    expect(cartoes).toHaveLength(1);
    expect(cartoes[0].text()).toContain('Curso concluído');
    expect(texto(cartoes[0].find('a'))).toBe('Rever Protocolo');
  });
});

describe('Leitor de aula', () => {
  function rotasLeitor(dados = { curso: LEITOR, progresso: progresso() }, extra = []) {
    return simularApi([
      entrarComo(ALUNA),
      ['GET', /^\/api\/eu\/cursos\/etiqueta-a-mesa$/, respostaApi(200, { dados })],
      ['PUT', /\/ultima-aula$/, respostaApi(204)],
      ...extra,
    ]);
  }

  it('sem aula no endereço, abre a última aula aberta e guarda-a', async () => {
    const api = rotasLeitor({ curso: LEITOR, progresso: progresso({ ultimaAulaId: 'a2' }) });
    vi.stubGlobal('fetch', api);
    const { wrapper, router } = await montarApp('/aprender/etiqueta-a-mesa');
    await esperar(() => router.currentRoute.value.params.aulaId === 'a2');
    await esperar(() => wrapper.find('h1').exists());

    expect(wrapper.find('h1').text()).toBe('Os talheres');
    expect(wrapper.text()).toContain('Aula 2 de 3');
    expect(wrapper.findAll('.aula__descricao p')).toHaveLength(2);
    expect(document.title).toBe('Os talheres · Etiqueta à Mesa | Vanuza Cursos');
    await esperar(() => api.pedidos.some((p) => p.metodo === 'PUT'));
    expect(api.pedidos.find((p) => p.metodo === 'PUT').corpo).toEqual({ aulaId: 'a2' });

    // Anterior e seguinte; sem WhatsApp nem barra inferior no leitor.
    const ligacoes = wrapper.findAll('a').map((a) => [texto(a), a.attributes('href')]);
    expect(ligacoes).toContainEqual(['Anterior', '/aprender/etiqueta-a-mesa/a1']);
    expect(ligacoes).toContainEqual(['Seguinte', '/aprender/etiqueta-a-mesa/a3']);
    expect(wrapper.find('.nav-inferior').exists()).toBe(false);
    expect(wrapper.find('a[href^="https://wa.me"]').exists()).toBe(false);
  });

  it('sem histórico, abre a primeira aula por fazer', async () => {
    vi.stubGlobal(
      'fetch',
      rotasLeitor({
        curso: LEITOR,
        progresso: progresso({ aulasConcluidas: ['a1'], percentagem: 33 }),
      }),
    );
    const { router } = await montarApp('/aprender/etiqueta-a-mesa');
    await esperar(() => router.currentRoute.value.params.aulaId === 'a2');
  });

  it('marcar como concluída: atualiza o progresso, anuncia e mostra os parabéns no fim', async () => {
    const api = rotasLeitor(
      { curso: LEITOR, progresso: progresso({ aulasConcluidas: ['a1', 'a2'], percentagem: 66 }) },
      [
        [
          'PUT',
          /\/aulas\/a3\/concluida$/,
          respostaApi(200, {
            dados: {
              progresso: progresso({
                aulasConcluidas: ['a1', 'a2', 'a3'],
                percentagem: 100,
                concluidoEm: '2026-12-08T10:00:00Z',
              }),
              certificado: null,
            },
          }),
        ],
        [
          'DELETE',
          /\/aulas\/a3\/concluida$/,
          respostaApi(200, {
            dados: {
              progresso: progresso({
                aulasConcluidas: ['a1', 'a2'],
                percentagem: 66,
                concluidoEm: '2026-12-08T10:00:00Z',
              }),
            },
          }),
        ],
      ],
    );
    vi.stubGlobal('fetch', api);
    const { wrapper, pinia } = await montarApp('/aprender/etiqueta-a-mesa/a3');
    await esperar(() => Boolean(botao(wrapper, 'Marcar como concluída')));
    expect(wrapper.find('.aula__topo').text()).toContain('66 %');
    // Última aula: não há "Seguinte".
    expect(wrapper.findAll('a').some((a) => texto(a) === 'Seguinte')).toBe(false);
    expect(botao(wrapper, 'Seguinte').attributes('disabled')).toBeDefined();

    await botao(wrapper, 'Marcar como concluída').trigger('click');
    await esperar(() => Boolean(botao(wrapper, 'Concluída')));
    expect(botao(wrapper, 'Concluída').attributes('aria-pressed')).toBe('true');
    expect(wrapper.find('.aula__topo').text()).toContain('100 %');
    expect(wrapper.text()).toContain('Parabéns, concluiu o curso!');
    expect(useNotificacoes(pinia).toasts.map((t) => t.mensagem)).toContain(
      'Aula marcada como concluída.',
    );
    expect(texto(wrapper.find('.aula__lateral'))).toContain('Os copos (concluída)');

    await botao(wrapper, 'Concluída').trigger('click');
    await esperar(() => Boolean(botao(wrapper, 'Marcar como concluída')));
    expect(api.pedidos.some((p) => p.metodo === 'DELETE')).toBe(true);
  });

  it('sem acesso (403): explica e leva à página do curso', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([
        entrarComo(ALUNA),
        [
          'GET',
          /^\/api\/eu\/cursos\/etiqueta-a-mesa$/,
          erroApi(403, 'SEM_ACESSO_AO_CURSO', 'Sem acesso.'),
        ],
      ]),
    );
    const { wrapper } = await montarApp('/aprender/etiqueta-a-mesa/a1');
    await esperar(() => wrapper.text().includes('Ainda não tem acesso a este curso'));
    expect(wrapper.find('h1').text()).toBe('Ainda não tem acesso a este curso');
    const ver = wrapper.findAll('a').find((a) => texto(a) === 'Ver o curso');
    expect(ver.attributes('href')).toBe('/cursos/etiqueta-a-mesa');
  });

  it('uma aula que já não existe abre a do costume', async () => {
    vi.stubGlobal('fetch', rotasLeitor());
    const { router } = await montarApp('/aprender/etiqueta-a-mesa/apagada');
    await esperar(() => router.currentRoute.value.params.aulaId === 'a1');
  });
});

describe('Admin › Alunos', () => {
  const ALUNO = {
    id: 'u1',
    nome: 'Maria Silva',
    email: 'maria@exemplo.ao',
    telefone: '+244923111222',
    ativo: true,
    criadoEm: '2026-11-01T10:00:00Z',
    ultimoAcessoEm: '2026-12-07T10:00:00Z',
    cursosAtivos: 1,
  };
  const INSCRICAO = {
    curso: { id: 'c1', slug: 'etiqueta-a-mesa', titulo: 'Etiqueta à Mesa', totalAulas: 3 },
    ativa: true,
    origem: 'pedido',
    concedidaEm: '2026-11-02T10:00:00Z',
    retiradaEm: null,
    motivoRetirada: null,
    progresso: { percentagem: 33, aulasConcluidas: 1, concluidoEm: null },
  };
  const CURSOS_ADMIN = [
    { id: 'c1', titulo: 'Etiqueta à Mesa', estado: 'publicado' },
    { id: 'c2', titulo: 'Protocolo', estado: 'publicado' },
    { id: 'c3', titulo: 'Antigo', estado: 'arquivado' },
  ];

  it('lista e pesquisa', async () => {
    const api = simularApi([
      entrarComo(ADMIN),
      [
        'GET',
        /^\/api\/admin\/alunos$/,
        respostaApi(200, {
          dados: [ALUNO],
          paginacao: { pagina: 1, limite: 20, total: 1, totalPaginas: 1 },
        }),
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper } = await montarApp('/admin/alunos');
    await esperar(() => wrapper.text().includes('Maria Silva'));
    expect(wrapper.find('a[href="/admin/alunos/u1"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('+244 923 111 222');
    expect(wrapper.text()).toContain('1 curso');

    await wrapper.find('input[name="pesquisa"]').setValue('maria');
    await wrapper.find('form[role="search"]').trigger('submit');
    await flushPromises();
    expect(api.pedidos.filter((p) => p.caminho === '/api/admin/alunos').at(-1).pesquisa).toBe(
      '?pagina=1&q=maria',
    );
  });

  it('ficha: dar acesso, retirar com motivo e desativar a conta', async () => {
    let ficha = { ...ALUNO, inscricoes: [INSCRICAO], pedidos: [], certificados: [] };
    const api = simularApi([
      entrarComo(ADMIN),
      ['GET', /^\/api\/admin\/alunos\/u1$/, () => respostaApi(200, { dados: ficha })],
      ['GET', /^\/api\/admin\/cursos$/, respostaApi(200, { dados: CURSOS_ADMIN })],
      [
        'POST',
        /^\/api\/admin\/alunos\/u1\/acessos$/,
        respostaApi(201, {
          dados: { ...INSCRICAO, curso: { ...INSCRICAO.curso, titulo: 'Protocolo' } },
        }),
      ],
      [
        'POST',
        /^\/api\/admin\/alunos\/u1\/acessos\/c1\/retirar$/,
        () => {
          ficha = {
            ...ficha,
            inscricoes: [
              {
                ...INSCRICAO,
                ativa: false,
                retiradaEm: '2026-12-08T10:00:00Z',
                motivoRetirada: 'Devolvido.',
              },
            ],
          };
          return respostaApi(200, { dados: ficha.inscricoes[0] });
        },
      ],
      [
        'PATCH',
        /^\/api\/admin\/alunos\/u1$/,
        () => {
          ficha = { ...ficha, ativo: false };
          return respostaApi(200, { dados: { ...ALUNO, ativo: false } });
        },
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper, pinia } = await montarApp('/admin/alunos/u1');
    await esperar(() => wrapper.text().includes('Etiqueta à Mesa'));
    expect(wrapper.find('h1').text()).toBe('Maria Silva');
    expect(document.title).toBe('Maria Silva | Vanuza Cursos');

    // Só os cursos sem acesso e não arquivados.
    const opcoes = wrapper.findAll('#curso-conceder option').map((o) => o.text());
    expect(opcoes).toEqual(['Escolha um curso', 'Protocolo']);
    await wrapper.find('#curso-conceder').setValue('c2');
    await wrapper.find('.ficha__conceder').trigger('submit');
    await esperar(() => api.pedidos.some((p) => p.caminho.endsWith('/acessos')));
    expect(api.pedidos.find((p) => p.caminho.endsWith('/acessos')).corpo).toEqual({
      cursoId: 'c2',
    });

    // Retirar exige motivo.
    await botao(wrapper, 'Retirar acesso a Etiqueta à Mesa').trigger('click');
    const dialogo = wrapper.find('dialog');
    expect(dialogo.text()).toContain('Retirar o acesso a Etiqueta à Mesa?');
    await botao(dialogo, 'Retirar acesso').trigger('click');
    expect(dialogo.find('[role="alert"]').text()).toContain('Escreva o motivo');
    await dialogo.find('textarea[name="motivo"]').setValue('Devolvido.');
    await botao(dialogo, 'Retirar acesso').trigger('click');
    await esperar(() => wrapper.text().includes('Acesso retirado'));
    expect(wrapper.text()).toContain('Devolvido.');
    expect(Boolean(botao(wrapper, 'Devolver acesso a Etiqueta à Mesa'))).toBe(true);

    await botao(wrapper, 'Desativar conta').trigger('click');
    await botao(wrapper.find('dialog'), 'Desativar conta').trigger('click');
    await esperar(() => wrapper.text().includes('Conta desativada'));
    expect(api.pedidos.find((p) => p.metodo === 'PATCH').corpo).toEqual({ ativo: false });
    expect(Boolean(botao(wrapper, 'Reativar conta'))).toBe(true);
    expect(useNotificacoes(pinia).toasts.map((t) => t.mensagem)).toContain(
      'Conta desativada. As sessões abertas terminaram.',
    );
  });
});
