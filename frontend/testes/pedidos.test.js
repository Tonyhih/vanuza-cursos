import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { CHAVE_SESSAO } from '../src/stores/sessao.js';
import { CHAVE_CONFIGURACOES } from '../src/stores/configuracoes.js';
import { useNotificacoes } from '../src/stores/notificacoes.js';
import { reiniciarArranqueFrio } from '../src/composables/useArranqueFrio.js';
import { gerarLinkWhatsapp, preencherMensagem } from '../src/utilitarios/whatsapp.js';
import { ADMIN, erroApi, montarApp, respostaApi, simularApi } from './montar.js';
import { CARTAO_PUBLICO, DETALHE_PUBLICO } from './dados.js';

const CONFIG = {
  whatsapp: '+244923456789',
  mensagemWhatsapp: 'Olá, sou {nome}. Pedido {referencia}: {item} ({valor}).',
  contactos: { telefones: [] },
  redes: {},
  sobre: { titulo: 'Sobre', texto: 'A formadora.' },
};
const ALUNA = { id: 'u1', nome: 'Maria', papel: 'aluno' };
const PEDIDO = {
  referencia: 'CUR-7K3M9P',
  tipo: 'curso',
  descricaoItem: 'Etiqueta à Mesa',
  valorKz: 25000,
  estado: 'pendente',
  motivo: null,
  canceladoPor: null,
  curso: { id: 'c1', slug: 'etiqueta-a-mesa', titulo: 'Etiqueta à Mesa' },
  criadoEm: '2026-12-08T10:00:00.000Z',
  decididoEm: null,
};
const PEDIDO_ADMIN = {
  ...PEDIDO,
  id: 'p1',
  aluno: { id: 'u1', nome: 'Maria Silva', email: 'maria@exemplo.ao', telefone: '+244923111222' },
  formaPagamento: null,
  notaInterna: null,
  decididoPor: null,
};
const PAGINACAO = { pagina: 1, porPagina: 20, total: 1, totalPaginas: 1 };

const ROTAS_PUBLICAS = [
  ['GET', /^\/api\/saude$/, respostaApi(200, { dados: { estado: 'ok' } })],
  ['GET', /^\/api\/publico\/configuracoes$/, respostaApi(200, { dados: CONFIG })],
  [
    'GET',
    /^\/api\/publico\/catalogo$/,
    respostaApi(200, {
      dados: { cursos: [CARTAO_PUBLICO], workshops: [], configuracoes: CONFIG, geradoEm: '' },
    }),
  ],
  [
    'GET',
    /^\/api\/publico\/cursos\/etiqueta-a-mesa$/,
    respostaApi(200, { dados: DETALHE_PUBLICO }),
  ],
];

async function esperar(condicao) {
  await vi.waitFor(async () => {
    await flushPromises();
    expect(condicao()).toBe(true);
  });
}

function entrarComo(utilizador) {
  localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador }));
  // Configurações de uma visita anterior (na aplicação, main.js pede-as ao arrancar).
  localStorage.setItem(CHAVE_CONFIGURACOES, JSON.stringify(CONFIG));
  return ['GET', /^\/api\/auth\/eu$/, respostaApi(200, { dados: utilizador })];
}

const botaoComTexto = (wrapper, texto) =>
  wrapper.findAll('button').find((botao) => botao.text().replace(/\s+/g, ' ').trim() === texto);

beforeEach(() => {
  localStorage.clear();
  reiniciarArranqueFrio();
});
afterEach(() => vi.unstubAllGlobals());

describe('mensagem e link do WhatsApp', () => {
  it('preenche os marcadores conhecidos e deixa os outros', () => {
    expect(
      preencherMensagem('Olá {nome}, {referencia} {desconhecido}', {
        nome: 'Ana',
        referencia: 'CUR-1',
      }),
    ).toBe('Olá Ana, CUR-1 {desconhecido}');
    expect(preencherMensagem('{item} {valor}', {})).toBe('{item} {valor}');
  });

  it('gera o link wa.me com a mensagem codificada, ou null sem número', () => {
    const link = gerarLinkWhatsapp(CONFIG, {
      nome: 'Ana & Rui',
      item: 'Etiqueta à Mesa',
      valor: '25 000 Kz',
      referencia: 'CUR-7K3M9P',
    });
    expect(link).toMatch(/^https:\/\/wa\.me\/244923456789\?text=/);
    expect(link).not.toContain(' ');
    expect(decodeURIComponent(link.split('?text=')[1])).toBe(
      'Olá, sou Ana & Rui. Pedido CUR-7K3M9P: Etiqueta à Mesa (25 000 Kz).',
    );
    expect(gerarLinkWhatsapp({ ...CONFIG, whatsapp: null }, { referencia: 'x' })).toBeNull();
  });
});

describe('botão da página do curso', () => {
  const estadoCurso = (dados) => [
    'GET',
    /^\/api\/eu\/cursos\/etiqueta-a-mesa\/estado$/,
    respostaApi(200, { dados }),
  ];

  it('"Inscrever-me" cria o pedido (só com o id do curso) e mostra-o', async () => {
    const api = simularApi([
      entrarComo(ALUNA),
      ...ROTAS_PUBLICAS,
      estadoCurso({ temAcesso: false, pedidoPendente: null }),
      ['POST', /^\/api\/eu\/pedidos$/, respostaApi(201, { dados: PEDIDO })],
      ['GET', /^\/api\/eu\/pedidos\/CUR-7K3M9P$/, respostaApi(200, { dados: PEDIDO })],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper, router } = await montarApp('/cursos/etiqueta-a-mesa');
    await esperar(() => Boolean(botaoComTexto(wrapper, 'Inscrever-me')));

    await botaoComTexto(wrapper, 'Inscrever-me').trigger('click');
    await esperar(() => wrapper.text().includes('Pedido registado'));

    const criar = api.pedidos.find((p) => p.metodo === 'POST');
    expect(criar.corpo).toEqual({ tipo: 'curso', cursoId: 'c1' });
    expect(router.currentRoute.value.fullPath).toBe(
      '/checkout/etiqueta-a-mesa?referencia=CUR-7K3M9P',
    );
    expect(wrapper.find('.pedido-criado__codigo').text()).toBe('CUR-7K3M9P');
    const whatsapp = wrapper.findAll('a').find((a) => a.attributes('href')?.includes('wa.me'));
    expect(decodeURIComponent(whatsapp.attributes('href'))).toContain(
      'Olá, sou Maria. Pedido CUR-7K3M9P: Etiqueta à Mesa',
    );
  });

  it('um pedido pendente já existente (409) leva a esse pedido', async () => {
    const api = simularApi([
      entrarComo(ALUNA),
      ...ROTAS_PUBLICAS,
      // O estado ainda não sabia do pedido (outra janela, por exemplo).
      estadoCurso({ temAcesso: false, pedidoPendente: null }),
      [
        'POST',
        /^\/api\/eu\/pedidos$/,
        erroApi(409, 'PEDIDO_PENDENTE_EXISTE', 'Já tem um pedido.', [{ referencia: 'CUR-AAAAAA' }]),
      ],
      [
        'GET',
        /^\/api\/eu\/pedidos\/CUR-AAAAAA$/,
        respostaApi(200, { dados: { ...PEDIDO, referencia: 'CUR-AAAAAA' } }),
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper, router } = await montarApp('/cursos/etiqueta-a-mesa');
    await esperar(() => Boolean(botaoComTexto(wrapper, 'Inscrever-me')));
    await botaoComTexto(wrapper, 'Inscrever-me').trigger('click');
    await esperar(() => wrapper.text().includes('CUR-AAAAAA'));
    expect(router.currentRoute.value.query.referencia).toBe('CUR-AAAAAA');
  });

  it('com pedido pendente mostra "Pagamento em confirmação" e o WhatsApp', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([
        entrarComo(ALUNA),
        ...ROTAS_PUBLICAS,
        estadoCurso({
          temAcesso: false,
          pedidoPendente: { referencia: 'CUR-7K3M9P', valorKz: 25000 },
        }),
      ]),
    );
    const { wrapper } = await montarApp('/cursos/etiqueta-a-mesa');
    await esperar(() => wrapper.text().includes('Pagamento em confirmação'));
    expect(botaoComTexto(wrapper, 'Inscrever-me')).toBeUndefined();
    expect(wrapper.text()).toContain('Referência CUR-7K3M9P');
    const verPedido = wrapper.findAll('a').find((a) => a.text() === 'Ver o pedido');
    expect(verPedido.attributes('href')).toBe('/checkout/etiqueta-a-mesa?referencia=CUR-7K3M9P');
    expect(
      wrapper.findAll('a').some((a) => a.attributes('href')?.startsWith('https://wa.me/')),
    ).toBe(true);
  });

  it('com acesso mostra "Continuar curso"', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([
        entrarComo(ALUNA),
        ...ROTAS_PUBLICAS,
        estadoCurso({ temAcesso: true, pedidoPendente: null }),
      ]),
    );
    const { wrapper } = await montarApp('/cursos/etiqueta-a-mesa');
    await esperar(() => wrapper.text().includes('Continuar curso'));
    expect(botaoComTexto(wrapper, 'Inscrever-me')).toBeUndefined();
  });
});

describe('pedido criado', () => {
  it('sem referência, abre o pedido pendente do curso', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([
        entrarComo(ALUNA),
        ...ROTAS_PUBLICAS,
        [
          'GET',
          /^\/api\/eu\/cursos\/etiqueta-a-mesa\/estado$/,
          respostaApi(200, {
            dados: { temAcesso: false, pedidoPendente: { referencia: 'CUR-7K3M9P' } },
          }),
        ],
        ['GET', /^\/api\/eu\/pedidos\/CUR-7K3M9P$/, respostaApi(200, { dados: PEDIDO })],
      ]),
    );
    const { wrapper } = await montarApp('/checkout/etiqueta-a-mesa');
    await esperar(() => wrapper.text().includes('Pedido registado'));
    expect(document.title).toBe('Pedido registado | Vanuza Cursos');
  });

  it('pedido rejeitado mostra o motivo, sem WhatsApp para pagar', async () => {
    const rejeitado = { ...PEDIDO, estado: 'rejeitado', motivo: 'Comprovativo ilegível.' };
    vi.stubGlobal(
      'fetch',
      simularApi([
        entrarComo(ALUNA),
        ...ROTAS_PUBLICAS,
        ['GET', /^\/api\/eu\/pedidos\/CUR-7K3M9P$/, respostaApi(200, { dados: rejeitado })],
      ]),
    );
    const { wrapper } = await montarApp('/checkout/etiqueta-a-mesa?referencia=CUR-7K3M9P');
    await esperar(() => wrapper.text().includes('Pedido rejeitado'));
    expect(wrapper.text()).toContain('Motivo: Comprovativo ilegível.');
    expect(wrapper.text()).not.toContain('Envie-nos a mensagem no WhatsApp');
  });

  it('referência de outra pessoa (404) leva aos meus pedidos', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([
        entrarComo(ALUNA),
        ...ROTAS_PUBLICAS,
        [
          'GET',
          /^\/api\/eu\/pedidos\?/,
          respostaApi(200, { dados: [], paginacao: { ...PAGINACAO, total: 0 } }),
        ],
        [
          'GET',
          /^\/api\/eu\/pedidos$/,
          respostaApi(200, { dados: [], paginacao: { ...PAGINACAO, total: 0 } }),
        ],
      ]),
    );
    const { router } = await montarApp('/checkout/etiqueta-a-mesa?referencia=CUR-ZZZZZZ');
    await vi.waitFor(async () => {
      await flushPromises();
      expect(router.currentRoute.value.name).toBe('conta-pedidos');
    });
  });
});

describe('os meus pedidos', () => {
  it('cancela um pedido pendente depois de confirmar no diálogo', async () => {
    let lista = [PEDIDO];
    const api = simularApi([
      entrarComo(ALUNA),
      ...ROTAS_PUBLICAS,
      [
        'GET',
        /^\/api\/eu\/pedidos$/,
        () => respostaApi(200, { dados: lista, paginacao: PAGINACAO }),
      ],
      [
        'POST',
        /^\/api\/eu\/pedidos\/CUR-7K3M9P\/cancelar$/,
        () => {
          lista = [{ ...PEDIDO, estado: 'cancelado', canceladoPor: 'aluno' }];
          return respostaApi(200, { dados: lista[0] });
        },
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper, pinia } = await montarApp('/conta/pedidos');
    await esperar(() => wrapper.text().includes('CUR-7K3M9P'));
    expect(wrapper.text()).toContain('Etiqueta à Mesa');

    const abrir = wrapper
      .findAll('button')
      .find((b) => b.text().startsWith('Cancelar pedido') && !b.element.closest('dialog'));
    await abrir.trigger('click');
    const confirmar = wrapper
      .find('dialog')
      .findAll('button')
      .find((b) => b.text() === 'Cancelar pedido');
    await confirmar.trigger('click');
    await esperar(() => api.pedidos.some((p) => p.caminho.endsWith('/cancelar')));
    await esperar(() =>
      useNotificacoes(pinia).toasts.some((t) => t.mensagem.includes('cancelado')),
    );
    await esperar(
      () =>
        !wrapper
          .findAll('button')
          .some((b) => b.text().startsWith('Cancelar pedido') && !b.element.closest('dialog')),
    );
  });
});

describe('Admin › Pedidos', () => {
  function rotasAdmin(extra = []) {
    return [entrarComo(ADMIN), ...ROTAS_PUBLICAS, ...extra];
  }

  it('lista os pendentes, procura pela referência e confirma com a forma de pagamento', async () => {
    let estadoAtual = 'pendente';
    const api = simularApi(
      rotasAdmin([
        [
          'GET',
          /^\/api\/admin\/pedidos$/,
          () =>
            respostaApi(200, {
              dados: estadoAtual === 'pendente' ? [PEDIDO_ADMIN] : [],
              paginacao: PAGINACAO,
            }),
        ],
        [
          'POST',
          /^\/api\/admin\/pedidos\/CUR-7K3M9P\/confirmar$/,
          () => {
            estadoAtual = 'confirmado';
            return respostaApi(200, { dados: { ...PEDIDO_ADMIN, estado: 'confirmado' } });
          },
        ],
      ]),
    );
    vi.stubGlobal('fetch', api);
    const { wrapper, pinia } = await montarApp('/admin/pedidos');
    await esperar(() => wrapper.text().includes('Maria Silva'));
    expect(wrapper.text()).toContain('+244 923 111 222');
    expect(api.pedidos.find((p) => p.caminho === '/api/admin/pedidos').pesquisa).toBe(
      '?pagina=1&estado=pendente',
    );

    // Pesquisa: procura em todos os estados.
    await wrapper.find('input[name="pesquisa"]').setValue(' cur-7k3m9p ');
    await wrapper.find('form[role="search"]').trigger('submit');
    await flushPromises();
    const ultima = api.pedidos.filter((p) => p.caminho === '/api/admin/pedidos').at(-1);
    expect(ultima.pesquisa).toBe('?pagina=1&q=cur-7k3m9p');
    expect(wrapper.text()).toContain('Resultados para "cur-7k3m9p", em todos os estados.');

    await botaoComTexto(wrapper, 'Confirmar CUR-7K3M9P').trigger('click');
    const dialogo = wrapper.find('dialog');
    expect(dialogo.text()).toContain('Confirmar o pedido CUR-7K3M9P?');
    await dialogo.find('input[value="multicaixa_express"]').setValue(true);
    await dialogo.find('textarea[name="notaInterna"]').setValue('Comprovativo no WhatsApp');
    await dialogo
      .findAll('button')
      .find((b) => b.text() === 'Confirmar pagamento')
      .trigger('click');
    await esperar(() => api.pedidos.some((p) => p.caminho.endsWith('/confirmar')));
    expect(api.pedidos.find((p) => p.caminho.endsWith('/confirmar')).corpo).toEqual({
      formaPagamento: 'multicaixa_express',
      notaInterna: 'Comprovativo no WhatsApp',
    });
    await esperar(() =>
      useNotificacoes(pinia).toasts.some((t) => t.mensagem.includes('CUR-7K3M9P confirmado')),
    );
    await esperar(() => wrapper.text().includes('Nenhum pedido encontrado'));
  });

  it('rejeitar exige motivo; um 409 é tratado como "já tratado"', async () => {
    const api = simularApi(
      rotasAdmin([
        [
          'GET',
          /^\/api\/admin\/pedidos$/,
          () => respostaApi(200, { dados: [PEDIDO_ADMIN], paginacao: PAGINACAO }),
        ],
        [
          'POST',
          /^\/api\/admin\/pedidos\/CUR-7K3M9P\/rejeitar$/,
          erroApi(409, 'ESTADO_INVALIDO', 'Este pedido já foi confirmado.'),
        ],
      ]),
    );
    vi.stubGlobal('fetch', api);
    const { wrapper, pinia } = await montarApp('/admin/pedidos');
    await esperar(() => wrapper.text().includes('Maria Silva'));
    const listagensAntes = api.pedidos.filter((p) => p.caminho === '/api/admin/pedidos').length;

    await botaoComTexto(wrapper, 'Rejeitar CUR-7K3M9P').trigger('click');
    const dialogo = wrapper.find('dialog');
    const rejeitar = () => dialogo.findAll('button').find((b) => b.text() === 'Rejeitar');
    await rejeitar().trigger('click');
    expect(dialogo.find('[role="alert"]').text()).toContain('Escreva o motivo');
    expect(api.pedidos.some((p) => p.caminho.endsWith('/rejeitar'))).toBe(false);

    await dialogo.find('textarea[name="motivo"]').setValue('Pagamento não recebido.');
    await rejeitar().trigger('click');
    await esperar(() =>
      useNotificacoes(pinia).toasts.some((t) =>
        t.mensagem.includes('Este pedido já foi confirmado. A lista foi atualizada.'),
      ),
    );
    expect(api.pedidos.find((p) => p.caminho.endsWith('/rejeitar')).corpo).toEqual({
      motivo: 'Pagamento não recebido.',
    });
    expect(api.pedidos.filter((p) => p.caminho === '/api/admin/pedidos').length).toBe(
      listagensAntes + 1,
    );
  });

  it('os separadores filtram pelo estado e ficam no endereço', async () => {
    const api = simularApi(
      rotasAdmin([
        [
          'GET',
          /^\/api\/admin\/pedidos$/,
          () => respostaApi(200, { dados: [], paginacao: { ...PAGINACAO, total: 0 } }),
        ],
      ]),
    );
    vi.stubGlobal('fetch', api);
    const { wrapper, router } = await montarApp('/admin/pedidos');
    await esperar(() => wrapper.text().includes('Está tudo em dia'));
    await wrapper
      .findAll('[role="tab"]')
      .find((t) => t.text() === 'Todos')
      .trigger('click');
    await esperar(() => router.currentRoute.value.query.estado === 'todos');
    const ultima = api.pedidos.filter((p) => p.caminho === '/api/admin/pedidos').at(-1);
    expect(ultima.pesquisa).toBe('?pagina=1');
  });
});
