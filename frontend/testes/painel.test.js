import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { CHAVE_SESSAO } from '../src/stores/sessao.js';
import { ADMIN, erroApi, montarApp, respostaApi, simularApi } from './montar.js';

const pendente = (n, extra = {}) => ({
  referencia: `CUR-00000${n}`,
  tipo: 'curso',
  estado: 'pendente',
  descricaoItem: `Curso ${n}`,
  valorKz: 25000,
  criadoEm: new Date(Date.now() - n * 86_400_000).toISOString(),
  aluno: {
    id: `u${n}`,
    nome: `Maria Silva ${n}`,
    email: 'm@exemplo.ao',
    telefone: '+244923456789',
  },
  ...extra,
});
const PAINEL = {
  pedidosPendentes: 7,
  alunos: 1284,
  inscricoesAtivas: 280,
  receitaMesKz: 450000,
  pendentesMaisAntigos: [pendente(5), pendente(1, { aluno: null })],
};

async function esperar(condicao) {
  await vi.waitFor(async () => {
    await flushPromises();
    expect(condicao()).toBe(true);
  });
}

function api(resposta) {
  localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador: ADMIN }));
  return simularApi([
    ['GET', /^\/api\/auth\/eu$/, respostaApi(200, { dados: ADMIN })],
    ['GET', /^\/api\/admin\/painel$/, resposta],
  ]);
}

const texto = (elemento) => elemento.text().replace(/\s+/g, ' ').trim();

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('Admin › Painel', () => {
  it('mostra os 4 indicadores e os pendentes mais antigos com ações rápidas', async () => {
    vi.stubGlobal('fetch', api(respostaApi(200, { dados: PAINEL })));
    const { wrapper } = await montarApp('/admin');
    await esperar(() => wrapper.find('.indicador').exists());

    const indicadores = wrapper
      .findAll('.indicador')
      .map((i) => [texto(i.find('dt')), texto(i.find('.indicador__valor'))]);
    expect(indicadores).toHaveLength(4);
    expect(indicadores[0]).toEqual(['Pedidos pendentes', '7']);
    expect(indicadores[1][0]).toBe('Alunos');
    expect(indicadores[1][1]).toMatch(/^1\s?284$/);
    expect(indicadores[2]).toEqual(['Inscrições ativas em cursos', '280']);
    expect(indicadores[3][0]).toMatch(/^Receita de \p{L}+$/u);
    expect(indicadores[3][1]).toBe('450.000 Kz');
    expect(wrapper.find('.indicador--destaque').text()).toContain('Pedidos pendentes');

    const linhas = wrapper.findAll('.pendente');
    expect(linhas).toHaveLength(2);
    expect(texto(linhas[0])).toContain('CUR-000005');
    expect(texto(linhas[0])).toContain('há 5 dias');
    expect(texto(linhas[0])).toContain('+244 923 456 789');
    const tratar = linhas[0].findAll('a').find((a) => texto(a).startsWith('Tratar'));
    expect(tratar.attributes('href')).toBe('/admin/pedidos?q=CUR-000005');
    const whatsapp = linhas[0].find('a[href^="https://wa.me/244923456789"]');
    expect(decodeURIComponent(whatsapp.attributes('href'))).toContain(
      'Olá Maria, é a Vanuza Cursos. Sobre o seu pedido CUR-000005',
    );
    // Sem aluno (conta eliminada): sem WhatsApp.
    expect(linhas[1].find('a[href^="https://wa.me"]').exists()).toBe(false);
    expect(texto(wrapper.find('.painel__cabecalho-seccao'))).toContain('Ver os 7 pendentes');
  });

  it('sem pendentes: estado vazio, sem destaque', async () => {
    vi.stubGlobal(
      'fetch',
      api(
        respostaApi(200, {
          dados: { ...PAINEL, pedidosPendentes: 0, pendentesMaisAntigos: [] },
        }),
      ),
    );
    const { wrapper } = await montarApp('/admin');
    await esperar(() => wrapper.text().includes('Nenhum pedido à espera'));
    expect(wrapper.find('.indicador--destaque').exists()).toBe(false);
  });

  it('erro: aviso e tentar de novo', async () => {
    let tentativas = 0;
    vi.stubGlobal(
      'fetch',
      api(() => {
        tentativas += 1;
        return tentativas === 1
          ? erroApi(500, 'ERRO_INTERNO', 'x')
          : respostaApi(200, { dados: PAINEL });
      }),
    );
    const { wrapper } = await montarApp('/admin');
    await esperar(() => wrapper.text().includes('Não foi possível carregar o painel'));
    await wrapper
      .findAll('button')
      .find((b) => texto(b) === 'Tentar de novo')
      .trigger('click');
    await esperar(() => wrapper.findAll('.indicador').length === 4);
  });
});
