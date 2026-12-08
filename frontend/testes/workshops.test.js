import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { CHAVE_SESSAO } from '../src/stores/sessao.js';
import { CHAVE_CONFIGURACOES } from '../src/stores/configuracoes.js';
import { reiniciarArranqueFrio } from '../src/composables/useArranqueFrio.js';
import CartaoSessao from '../src/componentes/workshops/CartaoSessao.vue';
import { estadoVagas, faixaEtaria } from '../src/utilitarios/workshops.js';
import { erroApi, montar, montarApp, respostaApi, simularApi } from './montar.js';

const CONFIG = {
  whatsapp: '+244923456789',
  mensagemWhatsapp: 'Olá, sou {nome}. Pedido {referencia}: {item} ({valor}).',
  contactos: { telefones: [] },
  redes: { instagram: 'https://instagram.com/vanuza' },
  sobre: { titulo: 'Sobre', texto: 'A formadora.' },
};
const ALUNA = { id: 'u1', nome: 'Maria', papel: 'aluno' };

const CRIANCAS = {
  id: 's1',
  publico: 'Crianças',
  idadeMin: 6,
  idadeMax: 12,
  inicio: '2027-03-20T08:00:00.000Z',
  fim: '2027-03-20T11:00:00.000Z',
  precoKz: 15000,
  vagas: 20,
  vagasDisponiveis: 3,
  esgotada: false,
  inscricoesAbertas: true,
};
const ADULTOS = {
  id: 's2',
  publico: 'Adultos',
  idadeMin: null,
  idadeMax: null,
  inicio: '2027-03-20T13:00:00.000Z',
  fim: '2027-03-20T17:00:00.000Z',
  precoKz: 25000,
  vagas: 30,
  vagasDisponiveis: 30,
  esgotada: false,
  inscricoesAbertas: true,
};
const CARTAO = {
  id: 'w1',
  slug: 'etiqueta-social',
  titulo: 'Etiqueta Social',
  resumo: 'Uma tarde prática sobre etiqueta social e à mesa.',
  data: '2027-03-19T23:00:00.000Z',
  local: { nome: 'Hotel Exemplo', cidade: 'Luanda' },
  imagemUrl: null,
  estado: 'publicado',
  precoMinimoKz: 15000,
  esgotado: false,
};
const DETALHE = {
  ...CARTAO,
  descricao: 'Workshop presencial.\n\nCom exercícios práticos.',
  temas: [
    { titulo: 'Etiqueta Social', pontos: ['Apresentações', 'Postura'] },
    { titulo: 'Etiqueta à Mesa', pontos: ['Talheres', 'Copos'] },
  ],
  local: {
    nome: 'Hotel Exemplo',
    endereco: 'Rua 1',
    cidade: 'Luanda',
    mapaUrl: 'https://maps.example/x',
  },
  sessoes: [CRIANCAS, ADULTOS],
};
const PEDIDO = {
  referencia: 'WSH-7K3M9P',
  tipo: 'workshop',
  descricaoItem: 'Workshop Etiqueta Social — Crianças, 20/03/2027 09h00',
  valorKz: 15000,
  estado: 'pendente',
  motivo: null,
  canceladoPor: null,
  workshop: {
    slug: 'etiqueta-social',
    titulo: 'Etiqueta Social',
    data: CARTAO.data,
    estado: 'publicado',
    local: DETALHE.local,
  },
  sessao: { id: 's1', publico: 'Crianças', inicio: CRIANCAS.inicio, fim: CRIANCAS.fim },
  participante: { nome: 'Ana Silva', idade: 8 },
  criadoEm: '2026-12-08T10:00:00.000Z',
  decididoEm: null,
};

const catalogo = (workshops) => [
  'GET',
  /^\/api\/publico\/catalogo$/,
  respostaApi(200, { dados: { cursos: [], workshops, configuracoes: CONFIG, geradoEm: '' } }),
];
const ROTAS_PUBLICAS = [
  ['GET', /^\/api\/saude$/, respostaApi(200, { dados: { estado: 'ok' } })],
  ['GET', /^\/api\/publico\/configuracoes$/, respostaApi(200, { dados: CONFIG })],
  catalogo([CARTAO]),
  ['GET', /^\/api\/publico\/workshops\/etiqueta-social$/, respostaApi(200, { dados: DETALHE })],
];

async function esperar(condicao) {
  await vi.waitFor(async () => {
    await flushPromises();
    expect(condicao()).toBe(true);
  });
}

function entrarComo(utilizador) {
  localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
  localStorage.setItem(CHAVE_CONFIGURACOES, JSON.stringify(CONFIG));
  return ['GET', /^\/api\/auth\/eu$/, respostaApi(200, { dados: utilizador })];
}

const texto = (elemento) => elemento.text().replace(/\s+/g, ' ').trim();
const botaoComTexto = (wrapper, procurado) =>
  wrapper.findAll('button').find((botao) => texto(botao) === procurado);
const ligacaoComTexto = (wrapper, procurado) =>
  wrapper.findAll('a').find((a) => texto(a) === procurado);

beforeEach(() => {
  localStorage.clear();
  reiniciarArranqueFrio();
});
afterEach(() => vi.unstubAllGlobals());

describe('textos das sessões', () => {
  it('faixa etária e vagas', () => {
    expect(faixaEtaria(CRIANCAS)).toBe('Dos 6 aos 12 anos');
    expect(faixaEtaria(ADULTOS)).toBeNull();
    expect(faixaEtaria({ idadeMin: 18, idadeMax: 120 })).toBe('A partir dos 18 anos');
    expect(estadoVagas(CRIANCAS)).toEqual({ estado: 'ultimas', texto: '3 vagas disponíveis' });
    expect(estadoVagas({ ...CRIANCAS, vagasDisponiveis: 1 }).texto).toBe('Resta 1 vaga');
    expect(estadoVagas({ ...CRIANCAS, esgotada: true }).estado).toBe('esgotada');
    expect(estadoVagas({ ...CRIANCAS, inscricoesAbertas: false }).texto).toBe(
      'Inscrições fechadas',
    );
  });

  it('CartaoSessao mostra público, faixa, horário, preço e vagas; esgotada não se escolhe', async () => {
    const { wrapper } = await montar(CartaoSessao, { props: { sessao: CRIANCAS } });
    const conteudo = texto(wrapper);
    expect(conteudo).toContain('Crianças');
    expect(conteudo).toContain('Dos 6 aos 12 anos');
    expect(conteudo).toContain('9h00–12h00');
    expect(conteudo).toContain('15.000 Kz');
    expect(conteudo).toContain('Últimas vagas');

    const esgotada = await montar(CartaoSessao, {
      props: { sessao: { ...ADULTOS, esgotada: true, vagasDisponiveis: 0 }, selecionavel: true },
    });
    expect(texto(esgotada.wrapper)).toContain('Esgotada');
    expect(esgotada.wrapper.find('input[type=radio]').element.disabled).toBe(true);
  });
});

describe('páginas públicas', () => {
  it('a landing mostra o próximo workshop com temas, sessões e "Inscrever-me"', async () => {
    vi.stubGlobal('fetch', simularApi(ROTAS_PUBLICAS));
    const { wrapper } = await montarApp('/');
    await esperar(() => wrapper.text().includes('Etiqueta à Mesa'));
    const secao = wrapper.find('#workshops');
    expect(texto(secao)).toContain('Etiqueta Social');
    expect(texto(secao)).toContain('Hotel Exemplo, Luanda');
    expect(texto(secao)).toContain('Adultos');
    expect(ligacaoComTexto(secao, 'Inscrever-me').attributes('href')).toBe(
      '/workshops/etiqueta-social/inscrever',
    );
  });

  it('sem workshops, a landing diz "Sem workshops agendados" com as redes', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([...ROTAS_PUBLICAS.filter((r) => r !== ROTAS_PUBLICAS[2]), catalogo([])]),
    );
    const { wrapper } = await montarApp('/');
    await esperar(() => wrapper.text().includes('Sem workshops agendados'));
    expect(
      wrapper
        .find('#workshops')
        .findAll('a')
        .some((a) => a.attributes('href') === CONFIG.redes.instagram),
    ).toBe(true);
  });

  it('a lista mostra os próximos e os anteriores', async () => {
    const api = simularApi([
      ...ROTAS_PUBLICAS,
      [
        'GET',
        /^\/api\/publico\/workshops$/,
        respostaApi(200, {
          dados: [
            { ...CARTAO, id: 'w0', slug: 'antigo', titulo: 'Workshop Antigo', estado: 'encerrado' },
          ],
        }),
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper } = await montarApp('/workshops');
    await esperar(() => wrapper.text().includes('Workshops anteriores'));
    expect(wrapper.text()).toContain('Etiqueta Social');
    expect(wrapper.text()).toContain('Workshop Antigo');
    expect(wrapper.text()).toContain('desde 15.000 Kz');
    expect(api.pedidos.some((p) => p.pesquisa === '?quando=passados')).toBe(true);
  });

  it('o detalhe mostra a data, o local com mapa, os temas e as sessões', async () => {
    vi.stubGlobal('fetch', simularApi(ROTAS_PUBLICAS));
    const { wrapper } = await montarApp('/workshops/etiqueta-social');
    await esperar(() => wrapper.text().includes('O que vamos abordar'));
    expect(wrapper.find('h1').text()).toBe('Etiqueta Social');
    expect(wrapper.text()).toContain('sábado, 20 de março de 2027');
    expect(wrapper.find('a[href="https://maps.example/x"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Talheres');
    expect(wrapper.findAll('.sessao')).toHaveLength(2);
    expect(ligacaoComTexto(wrapper, 'Inscrever-me').attributes('href')).toBe(
      '/workshops/etiqueta-social/inscrever',
    );
    expect(document.title).toContain('Etiqueta Social');
  });

  it('cancelado: aviso com o motivo e sem inscrição', async () => {
    const cancelado = { ...DETALHE, estado: 'cancelado', motivoCancelamento: 'Chuva forte.' };
    vi.stubGlobal(
      'fetch',
      simularApi([
        ...ROTAS_PUBLICAS.slice(0, 3),
        [
          'GET',
          /^\/api\/publico\/workshops\/etiqueta-social$/,
          respostaApi(200, { dados: cancelado }),
        ],
      ]),
    );
    const { wrapper } = await montarApp('/workshops/etiqueta-social');
    await esperar(() => wrapper.text().includes('Este workshop foi cancelado'));
    expect(wrapper.text()).toContain('Chuva forte.');
    expect(ligacaoComTexto(wrapper, 'Inscrever-me')).toBeUndefined();
  });

  it('inexistente: "Este workshop não existe"', async () => {
    vi.stubGlobal('fetch', simularApi(ROTAS_PUBLICAS.slice(0, 3)));
    const { wrapper } = await montarApp('/workshops/nao-existe');
    await esperar(() => wrapper.text().includes('Este workshop não existe'));
  });
});

describe('inscrição', () => {
  it('pede sessão e idade dentro da faixa; envia só o necessário e mostra o pedido', async () => {
    const api = simularApi([
      entrarComo(ALUNA),
      ...ROTAS_PUBLICAS,
      ['POST', /^\/api\/eu\/pedidos$/, respostaApi(201, { dados: PEDIDO })],
      ['GET', /^\/api\/eu\/pedidos\/WSH-7K3M9P$/, respostaApi(200, { dados: PEDIDO })],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper, router } = await montarApp('/workshops/etiqueta-social/inscrever');
    await esperar(() => Boolean(botaoComTexto(wrapper, 'Confirmar inscrição')));

    // Sem sessão escolhida (há duas possíveis): erro, sem pedido à API.
    await wrapper.find('form').trigger('submit');
    await flushPromises();
    expect(wrapper.text()).toContain('Escolha uma sessão.');
    expect(api.pedidos.some((p) => p.metodo === 'POST')).toBe(false);

    await wrapper.find('input[type=radio][value=s1]').setValue(true);
    await wrapper.find('#campo-nome').setValue('Ana Silva');
    await wrapper.find('#campo-idade').setValue('14');
    await wrapper.find('form').trigger('submit');
    await flushPromises();
    expect(wrapper.text()).toContain('Esta sessão é para participantes dos 6 aos 12 anos.');
    expect(api.pedidos.some((p) => p.metodo === 'POST')).toBe(false);

    await wrapper.find('#campo-idade').setValue('8');
    expect(texto(wrapper.find('.inscricao__resumo'))).toContain('15.000 Kz');
    await wrapper.find('form').trigger('submit');
    await esperar(() => wrapper.text().includes('Pedido registado'));

    expect(api.pedidos.find((p) => p.metodo === 'POST').corpo).toEqual({
      tipo: 'workshop',
      workshopId: 'w1',
      sessaoId: 's1',
      participante: { nome: 'Ana Silva', idade: 8 },
    });
    expect(router.currentRoute.value.fullPath).toBe(
      '/workshops/etiqueta-social/pedido?referencia=WSH-7K3M9P',
    );
    expect(wrapper.text()).toContain('Ana Silva, 8 anos');
    expect(wrapper.text()).toContain('a vaga não está reservada');
    const whatsapp = wrapper.findAll('a').find((a) => a.attributes('href')?.includes('wa.me'));
    expect(decodeURIComponent(whatsapp.attributes('href'))).toContain('Pedido WSH-7K3M9P');
  });

  it('sessão sem faixa etária não pede a idade', async () => {
    const api = simularApi([
      entrarComo(ALUNA),
      ...ROTAS_PUBLICAS,
      ['POST', /^\/api\/eu\/pedidos$/, respostaApi(201, { dados: PEDIDO })],
      ['GET', /^\/api\/eu\/pedidos\/WSH-7K3M9P$/, respostaApi(200, { dados: PEDIDO })],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper } = await montarApp('/workshops/etiqueta-social/inscrever?sessao=s2');
    await esperar(() => Boolean(botaoComTexto(wrapper, 'Confirmar inscrição')));
    expect(wrapper.find('input[value=s2]').element.checked).toBe(true);
    expect(wrapper.find('#campo-idade').exists()).toBe(false);
    await wrapper.find('#campo-nome').setValue('Maria');
    await wrapper.find('form').trigger('submit');
    await esperar(() => api.pedidos.some((p) => p.metodo === 'POST'));
    expect(api.pedidos.find((p) => p.metodo === 'POST').corpo.participante).toEqual({
      nome: 'Maria',
    });
  });

  it('um pedido igual já existente (409) leva a esse pedido', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([
        entrarComo(ALUNA),
        ...ROTAS_PUBLICAS,
        [
          'POST',
          /^\/api\/eu\/pedidos$/,
          erroApi(409, 'PEDIDO_PENDENTE_EXISTE', 'Já tem.', [{ referencia: 'WSH-AAAAAA' }]),
        ],
        [
          'GET',
          /^\/api\/eu\/pedidos\/WSH-AAAAAA$/,
          respostaApi(200, { dados: { ...PEDIDO, referencia: 'WSH-AAAAAA' } }),
        ],
      ]),
    );
    const { wrapper, router } = await montarApp('/workshops/etiqueta-social/inscrever?sessao=s2');
    await esperar(() => Boolean(botaoComTexto(wrapper, 'Confirmar inscrição')));
    await wrapper.find('#campo-nome').setValue('Maria');
    await wrapper.find('form').trigger('submit');
    await esperar(() => wrapper.text().includes('WSH-AAAAAA'));
    expect(router.currentRoute.value.query.referencia).toBe('WSH-AAAAAA');
  });

  it('esgotou entretanto: mensagem e vagas atualizadas', async () => {
    const api = simularApi([
      entrarComo(ALUNA),
      ...ROTAS_PUBLICAS,
      [
        'POST',
        /^\/api\/eu\/pedidos$/,
        erroApi(409, 'SESSAO_ESGOTADA', 'Esta sessão já não tem vagas.'),
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper } = await montarApp('/workshops/etiqueta-social/inscrever?sessao=s2');
    await esperar(() => Boolean(botaoComTexto(wrapper, 'Confirmar inscrição')));
    await wrapper.find('#campo-nome').setValue('Maria');
    await wrapper.find('form').trigger('submit');
    await esperar(() => wrapper.text().includes('Esta sessão já não tem vagas.'));
    const pedidosDetalhe = api.pedidos.filter((p) =>
      p.caminho.endsWith('/workshops/etiqueta-social'),
    );
    expect(pedidosDetalhe.length).toBeGreaterThanOrEqual(2);
  });

  it('sem sessão iniciada, vai para "Entrar"', async () => {
    vi.stubGlobal('fetch', simularApi(ROTAS_PUBLICAS));
    const { router } = await montarApp('/workshops/etiqueta-social/inscrever');
    await flushPromises();
    expect(router.currentRoute.value.name).toBe('entrar');
  });
});

describe('as minhas inscrições', () => {
  it('lista as inscrições com participante, sessão, local e WhatsApp nos pendentes', async () => {
    const confirmado = {
      ...PEDIDO,
      referencia: 'WSH-BBBBBB',
      estado: 'confirmado',
      participante: { nome: 'Maria', idade: null },
    };
    const api = simularApi([
      entrarComo(ALUNA),
      ...ROTAS_PUBLICAS,
      [
        'GET',
        /^\/api\/eu\/pedidos$/,
        respostaApi(200, {
          dados: [PEDIDO, confirmado],
          paginacao: { pagina: 1, porPagina: 20, total: 2, totalPaginas: 1 },
        }),
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper } = await montarApp('/conta/workshops');
    await esperar(() => wrapper.text().includes('WSH-7K3M9P'));
    expect(api.pedidos.find((p) => p.caminho === '/api/eu/pedidos').pesquisa).toContain(
      'tipo=workshop',
    );
    const cartoes = wrapper.findAll('.inscricao');
    expect(texto(cartoes[0])).toContain('Ana Silva, 8 anos');
    expect(texto(cartoes[0])).toContain('Crianças · 9h00–12h00');
    expect(texto(cartoes[0])).toContain('Hotel Exemplo, Rua 1, Luanda');
    expect(cartoes[0].findAll('a').some((a) => a.attributes('href')?.includes('wa.me'))).toBe(true);
    expect(texto(cartoes[1])).toContain('Lugar garantido');
    expect(cartoes[1].find('a[href="https://maps.example/x"]').exists()).toBe(true);
  });
});
