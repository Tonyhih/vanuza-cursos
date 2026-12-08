import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { CHAVE_CATALOGO, useCatalogo } from '../src/stores/catalogo.js';
import { CHAVE_CONFIGURACOES, useConfiguracoes } from '../src/stores/configuracoes.js';
import { CHAVE_SESSAO } from '../src/stores/sessao.js';
import { reiniciarArranqueFrio } from '../src/composables/useArranqueFrio.js';
import CartaoCurso from '../src/componentes/cursos/CartaoCurso.vue';
import { erroApi, montar, montarApp, respostaApi, simularApi } from './montar.js';
import { CARTAO_PUBLICO, DETALHE_PUBLICO } from './dados.js';

const CONFIG = {
  whatsapp: '+244923456789',
  mensagemWhatsapp: 'Pedido {referencia}',
  contactos: { telefones: [] },
  redes: {},
  sobre: { titulo: 'Sobre', texto: 'A formadora.' },
};
const catalogo = (cursos) => ({
  cursos,
  workshops: [],
  configuracoes: CONFIG,
  geradoEm: '2026-12-08T10:00:00.000Z',
});
const OUTROS = ['b', 'c', 'd'].map((letra, i) => ({
  ...CARTAO_PUBLICO,
  id: letra,
  slug: `curso-${letra}`,
  titulo: `Curso ${letra.toUpperCase()}`,
  destaque: false,
  precoKz: 10000 * (i + 1),
}));

const ROTAS_BASE = [
  ['GET', /^\/api\/saude$/, respostaApi(200, { dados: { estado: 'ok' } })],
  ['GET', /^\/api\/publico\/configuracoes$/, respostaApi(200, { dados: CONFIG })],
];

async function esperar(condicao) {
  await vi.waitFor(async () => {
    await flushPromises();
    expect(condicao()).toBe(true);
  });
}

beforeEach(() => {
  localStorage.clear();
  reiniciarArranqueFrio();
});
afterEach(() => vi.unstubAllGlobals());

describe('store do catálogo (stale-while-revalidate)', () => {
  it('mostra logo o catálogo guardado e substitui-o pela API', async () => {
    localStorage.setItem(CHAVE_CATALOGO, JSON.stringify(catalogo([OUTROS[0]])));
    vi.stubGlobal(
      'fetch',
      simularApi([
        ...ROTAS_BASE,
        ['GET', /catalogo$/, respostaApi(200, { dados: catalogo([CARTAO_PUBLICO]) })],
      ]),
    );
    const { pinia } = await montar({ template: '<div />' });
    const loja = useCatalogo(pinia);
    expect(loja.temDados).toBe(true);
    expect(loja.cursos[0].slug).toBe('curso-b');

    await loja.carregar();
    expect(loja.cursos[0].slug).toBe('etiqueta-a-mesa');
    expect(JSON.parse(localStorage.getItem(CHAVE_CATALOGO)).cursos).toHaveLength(1);
    // As configurações chegam no mesmo pedido.
    expect(useConfiguracoes(pinia).whatsapp).toBe('+244923456789');
  });

  it('sem nada guardado, usa o catalogo.json da build enquanto a API não responde', async () => {
    const api = simularApi([
      ['GET', /^\/catalogo\.json$/, respostaApi(200, catalogo([CARTAO_PUBLICO]))],
      ['GET', /^\/api\/publico\/catalogo$/, erroApi(503, 'INDISPONIVEL', 'Em baixo.')],
    ]);
    vi.stubGlobal('fetch', api);
    const { pinia } = await montar({ template: '<div />' });
    const loja = useCatalogo(pinia);
    await loja.carregar();
    expect(loja.cursos.map((curso) => curso.slug)).toEqual(['etiqueta-a-mesa']);
    expect(loja.erro).not.toBeNull();
    // O ficheiro estático não substitui o que se guarda da API.
    expect(localStorage.getItem(CHAVE_CATALOGO)).toBeNull();
  });
});

describe('CartaoCurso', () => {
  it('título como ligação para o curso, aulas, duração e preço', async () => {
    const { wrapper } = await montar(CartaoCurso, {
      props: { curso: { ...CARTAO_PUBLICO, totalAulas: 1 }, nivel: 2 },
    });
    const ligacao = wrapper.find('h2 a');
    expect(ligacao.attributes('href')).toBe('/cursos/etiqueta-a-mesa');
    expect(wrapper.text()).toContain('1 aula');
    expect(wrapper.text()).toContain('25 min');
    expect(wrapper.text()).toMatch(/25\.000\s?Kz/);
    expect(wrapper.find('img').attributes('src')).toContain('dQw4w9WgXcQ');
    expect(wrapper.findAll('a')).toHaveLength(1);
  });
});

describe('Landing e catálogo', () => {
  it('a landing mostra até 3 cursos e a ligação para todos', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([
        ...ROTAS_BASE,
        ['GET', /catalogo$/, respostaApi(200, { dados: catalogo([CARTAO_PUBLICO, ...OUTROS]) })],
      ]),
    );
    const { wrapper } = await montarApp('/');
    await esperar(() => wrapper.findAll('#cursos article').length > 0);
    expect(wrapper.findAll('#cursos article')).toHaveLength(3);
    const todos = wrapper.findAll('#cursos a').find((a) => a.text() === 'Ver todos os cursos');
    expect(todos.attributes('href')).toBe('/cursos');
  });

  it('a página Cursos mostra todos, com títulos h2', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([
        ...ROTAS_BASE,
        ['GET', /catalogo$/, respostaApi(200, { dados: catalogo([CARTAO_PUBLICO, ...OUTROS]) })],
      ]),
    );
    const { wrapper } = await montarApp('/cursos');
    await esperar(() => wrapper.findAll('article').length === 4);
    expect(wrapper.find('h1').text()).toBe('Cursos');
    expect(wrapper.findAll('article h2')).toHaveLength(4);
    expect(document.title).toBe('Cursos | Vanuza Cursos');
    expect(document.querySelector('meta[name="description"]').content).toMatch(/Cursos online/);
  });

  it('sem cursos publicados: "Novos cursos a caminho" com WhatsApp', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([...ROTAS_BASE, ['GET', /catalogo$/, respostaApi(200, { dados: catalogo([]) })]]),
    );
    const { wrapper } = await montarApp('/cursos');
    await esperar(() => wrapper.text().includes('Novos cursos a caminho'));
    const whatsapp = wrapper.findAll('a').find((a) => a.text().includes('Falar no WhatsApp'));
    expect(whatsapp.attributes('href')).toMatch(/^https:\/\/wa\.me\/244923456789/);
  });

  it('a API responde mas o catálogo falha: erro com "Tentar de novo"', async () => {
    let resposta = erroApi(500, 'ERRO_INTERNO', 'Falhou.');
    vi.stubGlobal(
      'fetch',
      simularApi([...ROTAS_BASE, ['GET', /catalogo$/, () => resposta.clone()]]),
    );
    const { wrapper } = await montarApp('/cursos');
    await esperar(() => wrapper.text().includes('Não foi possível carregar os cursos'));

    resposta = respostaApi(200, { dados: catalogo([CARTAO_PUBLICO]) });
    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Tentar de novo'))
      .trigger('click');
    await esperar(() => wrapper.findAll('article').length === 1);
  });
});

describe('Página do curso', () => {
  const rotasCurso = (detalhe = respostaApi(200, { dados: DETALHE_PUBLICO })) => [
    ...ROTAS_BASE,
    ['GET', /catalogo$/, respostaApi(200, { dados: catalogo([CARTAO_PUBLICO]) })],
    ['GET', /^\/api\/publico\/cursos\/etiqueta-a-mesa$/, detalhe],
  ];

  it('detalhe, título da página e só a aula gratuita pode ser vista', async () => {
    vi.stubGlobal('fetch', simularApi(rotasCurso()));
    const { wrapper } = await montarApp('/cursos/etiqueta-a-mesa');
    await esperar(() => wrapper.text().includes('O que vai aprender'));

    expect(wrapper.find('h1').text()).toBe('Etiqueta à Mesa');
    expect(document.title).toBe('Etiqueta à Mesa | Vanuza Cursos');
    expect(document.querySelector('meta[name="description"]').content).toBe(CARTAO_PUBLICO.resumo);
    expect(wrapper.findAll('.curso__descricao p')).toHaveLength(2);
    // Sem iframe até a pessoa carregar em reproduzir.
    expect(wrapper.find('iframe').exists()).toBe(false);

    const botoesVer = wrapper.findAll('.programa__ver');
    expect(botoesVer).toHaveLength(1);
    await botoesVer[0].trigger('click');
    const iframe = wrapper.find('iframe');
    expect(iframe.attributes('src')).toMatch(
      /^https:\/\/www\.youtube-nocookie\.com\/embed\/aB3_-9xYz01\?/,
    );
    expect(iframe.attributes('title')).toBe('Vídeo da aula: Boas-vindas');
    expect(wrapper.text()).toContain('A ver a aula de amostra');
  });

  it('sem sessão, "Inscrever-me" leva a entrar e volta ao curso', async () => {
    vi.stubGlobal('fetch', simularApi(rotasCurso()));
    const { wrapper } = await montarApp('/cursos/etiqueta-a-mesa');
    await esperar(() => wrapper.text().includes('O que vai aprender'));
    const inscrever = wrapper.findAll('a').filter((a) => a.text() === 'Inscrever-me');
    expect(inscrever.length).toBeGreaterThan(0);
    expect(inscrever[0].attributes('href')).toBe('/entrar?regresso=/cursos/etiqueta-a-mesa');
  });

  it('com sessão, a inscrição combina-se no WhatsApp (até haver pedidos)', async () => {
    const aluna = { id: 'u1', nome: 'Maria', papel: 'aluno' };
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador: aluna }));
    // Configurações de uma visita anterior (na aplicação, main.js pede-as ao arrancar).
    localStorage.setItem(CHAVE_CONFIGURACOES, JSON.stringify(CONFIG));
    vi.stubGlobal(
      'fetch',
      simularApi([
        ['GET', /^\/api\/auth\/eu$/, respostaApi(200, { dados: aluna })],
        ...rotasCurso(),
      ]),
    );
    const { wrapper } = await montarApp('/cursos/etiqueta-a-mesa');
    await esperar(() => wrapper.text().includes('O que vai aprender'));
    const inscrever = wrapper.findAll('a').find((a) => a.text().includes('Inscrever-me'));
    expect(inscrever.attributes('href')).toMatch(/^https:\/\/wa\.me\/244923456789\?text=/);
    expect(decodeURIComponent(inscrever.attributes('href'))).toContain('Etiqueta à Mesa');
  });

  it('curso inexistente: mensagem própria e ligação para os cursos', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi(rotasCurso(erroApi(404, 'NAO_ENCONTRADO', 'Este curso não existe.'))),
    );
    const { wrapper } = await montarApp('/cursos/nao-existe');
    await esperar(() => wrapper.text().includes('Este curso não existe'));
    expect(wrapper.find('h1').text()).toBe('Este curso não existe');
    expect(document.title).toBe('Curso não encontrado | Vanuza Cursos');
  });
});
