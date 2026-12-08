import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { CHAVE_SESSAO } from '../src/stores/sessao.js';
import { CHAVE_CONFIGURACOES, useConfiguracoes } from '../src/stores/configuracoes.js';
import Separadores from '../src/componentes/base/Separadores.vue';
import { ADMIN, erroApi, montar, montarApp, respostaApi, simularApi } from './montar.js';
import { CURSO_API } from './dados.js';

const CONFIG_ADMIN = {
  whatsapp: '+244923456789',
  mensagemWhatsapp: 'Pedido {referencia} de {nome}',
  contactos: { telefones: ['+244912345678'], email: 'geral@vanuza.ao' },
  redes: { facebook: 'https://www.facebook.com/vanuza' },
  sobre: { titulo: 'Sobre', texto: 'Texto.' },
  certificado: { nomeFormadora: 'Vanuza', cargo: 'Formadora', texto: 'concluiu' },
  versao: 2,
};

const ROTA_EU = ['GET', /^\/api\/auth\/eu$/, respostaApi(200, { dados: ADMIN })];
const ROTA_CONFIG_PUBLICA = [
  'GET',
  /^\/api\/publico\/configuracoes$/,
  respostaApi(200, { dados: {} }),
];

async function esperar(condicao) {
  await vi.waitFor(async () => {
    await flushPromises();
    expect(condicao()).toBe(true);
  });
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador: ADMIN }));
});
afterEach(() => vi.unstubAllGlobals());

describe('store de configurações', () => {
  it('aplica os dados da API e guarda-os para a próxima visita', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([['GET', /configuracoes$/, respostaApi(200, { dados: CONFIG_ADMIN })]]),
    );
    const { pinia } = await montar({ template: '<div />' });
    const configuracoes = useConfiguracoes(pinia);
    expect(configuracoes.whatsapp).toBeNull();
    await configuracoes.carregar();
    expect(configuracoes.whatsapp).toBe('+244923456789');
    expect(JSON.parse(localStorage.getItem(CHAVE_CONFIGURACOES)).redes.facebook).toMatch(
      /facebook/,
    );
  });

  it('sem ligação, mantém a última versão conhecida', async () => {
    localStorage.setItem(CHAVE_CONFIGURACOES, JSON.stringify({ whatsapp: '+244911111111' }));
    const { pinia } = await montar({ template: '<div />' });
    const configuracoes = useConfiguracoes(pinia);
    await configuracoes.carregar();
    expect(configuracoes.whatsapp).toBe('+244911111111');
  });
});

describe('Separadores', () => {
  it('as setas mudam de separador (padrão ARIA tabs)', async () => {
    const { wrapper } = await montar(Separadores, {
      props: {
        modelValue: 'a',
        'onUpdate:modelValue': (valor) => wrapper.setProps({ modelValue: valor }),
        rotulo: 'Partes',
        separadores: [
          { chave: 'a', texto: 'A' },
          { chave: 'b', texto: 'B', contador: 2 },
        ],
      },
      attachTo: document.body,
    });
    const botoes = wrapper.findAll('[role="tab"]');
    expect(botoes[0].attributes('aria-selected')).toBe('true');
    await botoes[0].trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.findAll('[role="tab"]')[1].attributes('aria-selected')).toBe('true');
    expect(botoes[1].text()).toContain('2');
    wrapper.unmount();
  });
});

describe('Admin › Configurações', () => {
  it('cada grupo grava os seus campos sobre a última versão, com a versão lida', async () => {
    const api = simularApi([
      ROTA_EU,
      ROTA_CONFIG_PUBLICA,
      ['GET', /^\/api\/admin\/configuracoes$/, respostaApi(200, { dados: CONFIG_ADMIN })],
      [
        'PUT',
        /^\/api\/admin\/configuracoes$/,
        (corpo) =>
          respostaApi(200, { dados: { ...corpo, versao: 3, whatsapp: corpo.whatsapp ?? null } }),
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper } = await montarApp('/admin/configuracoes');
    await esperar(() => wrapper.find('#campo-facebook').exists());

    expect(wrapper.find('#campo-whatsapp').element.value).toBe('923 456 789');
    await wrapper.find('#campo-instagram').setValue('https://www.instagram.com/vanuza');
    await wrapper.findAll('form')[1].trigger('submit');
    await esperar(() => api.pedidos.some((p) => p.metodo === 'PUT'));

    const { corpo } = api.pedidos.find((p) => p.metodo === 'PUT');
    expect(corpo).toEqual({
      whatsapp: '+244923456789',
      mensagemWhatsapp: CONFIG_ADMIN.mensagemWhatsapp,
      contactos: CONFIG_ADMIN.contactos,
      redes: {
        facebook: 'https://www.facebook.com/vanuza',
        instagram: 'https://www.instagram.com/vanuza',
      },
      sobre: CONFIG_ADMIN.sobre,
      certificado: CONFIG_ADMIN.certificado,
      versao: 2,
    });
    // O site passa a usar as configurações novas.
    expect(useConfiguracoes().redes.instagram).toBe('https://www.instagram.com/vanuza');
  });

  it('valida antes de enviar: rede de outro domínio', async () => {
    const api = simularApi([
      ROTA_EU,
      ROTA_CONFIG_PUBLICA,
      ['GET', /^\/api\/admin\/configuracoes$/, respostaApi(200, { dados: CONFIG_ADMIN })],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper } = await montarApp('/admin/configuracoes');
    await esperar(() => wrapper.find('#campo-tiktok').exists());
    await wrapper.find('#campo-tiktok').setValue('https://www.facebook.com/x');
    await wrapper.findAll('form')[1].trigger('submit');
    await flushPromises();
    expect(wrapper.text()).toContain('Indique um endereço de tiktok.com.');
    expect(api.pedidos.some((p) => p.metodo === 'PUT')).toBe(false);
  });

  it('erros da API aparecem no campo certo; versão antiga pede para recarregar', async () => {
    let respostaPut = erroApi(400, 'VALIDACAO', 'Alguns campos não estão corretos.', [
      { campo: 'contactos.telefones.0', mensagem: 'Indique um número válido.' },
    ]);
    vi.stubGlobal(
      'fetch',
      simularApi([
        ROTA_EU,
        ROTA_CONFIG_PUBLICA,
        ['GET', /^\/api\/admin\/configuracoes$/, respostaApi(200, { dados: CONFIG_ADMIN })],
        ['PUT', /^\/api\/admin\/configuracoes$/, () => respostaPut],
      ]),
    );
    const { wrapper } = await montarApp('/admin/configuracoes');
    await esperar(() => wrapper.find('#campo-telefone1').exists());

    await wrapper.findAll('form')[0].trigger('submit');
    await esperar(() => wrapper.find('#campo-telefone1').attributes('aria-invalid') === 'true');

    respostaPut = erroApi(409, 'VERSAO_DESATUALIZADA', 'Alterado entretanto.');
    await wrapper.findAll('form')[2].trigger('submit');
    await esperar(() => wrapper.text().includes('As configurações foram alteradas entretanto'));
  });
});

describe('Admin › Cursos', () => {
  it('lista os cursos e filtra por estado', async () => {
    const api = simularApi([
      ROTA_EU,
      ROTA_CONFIG_PUBLICA,
      [
        'GET',
        /^\/api\/admin\/cursos$/,
        respostaApi(200, {
          dados: [
            {
              ...CURSO_API,
              modulos: undefined,
              inscricoesAtivas: 4,
              atualizadoEm: '2026-12-01T10:00:00.000Z',
            },
          ],
        }),
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper } = await montarApp('/admin/cursos');
    await esperar(() => wrapper.find('table').exists());
    expect(wrapper.find('tbody').text()).toContain('Etiqueta à Mesa');
    expect(wrapper.find('tbody').text()).toContain('25.000 Kz');

    await wrapper.findAll('[role="tab"]')[1].trigger('click');
    await esperar(() => api.pedidos.some((p) => p.pesquisa === '?estado=publicado'));
  });

  it('uma aluna não entra', async () => {
    localStorage.setItem(
      CHAVE_SESSAO,
      JSON.stringify({ token: 't', utilizador: { ...ADMIN, papel: 'aluno' } }),
    );
    vi.stubGlobal(
      'fetch',
      simularApi([
        ['GET', /^\/api\/auth\/eu$/, respostaApi(200, { dados: { ...ADMIN, papel: 'aluno' } })],
      ]),
    );
    const { router } = await montarApp('/admin/cursos');
    expect(router.currentRoute.value.name).toBe('conta-cursos');
  });
});

describe('Editor de curso', () => {
  it('novo curso: valida, mostra o resumo e abre o separador com o erro', async () => {
    const api = simularApi([ROTA_EU, ROTA_CONFIG_PUBLICA]);
    vi.stubGlobal('fetch', api);
    const { wrapper } = await montarApp('/admin/cursos/novo', { attachTo: document.body });
    await esperar(() => wrapper.find('#campo-titulo').exists());

    await wrapper.find('#separador-aulas').trigger('click');
    const botaoGuardar = wrapper.findAll('button').find((b) => b.text() === 'Criar curso');
    await botaoGuardar.trigger('click');
    await flushPromises();

    expect(wrapper.find('[role="alert"]').text()).toContain('Título');
    expect(wrapper.find('#separador-dados').attributes('aria-selected')).toBe('true');
    expect(api.pedidos.some((p) => p.metodo === 'POST')).toBe(false);
    wrapper.unmount();
  });

  it('novo curso: cria e passa para o endereço do curso', async () => {
    const api = simularApi([
      ROTA_EU,
      ROTA_CONFIG_PUBLICA,
      ['POST', /^\/api\/admin\/cursos$/, respostaApi(201, { dados: { ...CURSO_API, versao: 0 } })],
      [
        'POST',
        /^\/api\/admin\/youtube\/validar$/,
        respostaApi(200, {
          dados: { idVideo: 'dQw4w9WgXcQ', titulo: 'Os talheres', verificado: true },
        }),
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper, router } = await montarApp('/admin/cursos/novo');
    await esperar(() => wrapper.find('#campo-titulo').exists());

    await wrapper.find('#campo-titulo').setValue('Etiqueta à Mesa');
    await wrapper.find('#campo-resumo').setValue(CURSO_API.resumo);
    await wrapper.find('#campo-descricao').setValue(CURSO_API.descricao);
    await wrapper.find('#campo-precoKz').setValue('25 000');

    await wrapper.find('#separador-aulas').trigger('click');
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Adicionar módulo')
      .trigger('click');
    await wrapper.find('[id="campo-modulos.0.titulo"]').setValue('Começar');
    const video = wrapper.find('[id="campo-modulos.0.aulas.0.idVideo"]');
    await video.setValue('https://youtu.be/dQw4w9WgXcQ');
    await video.trigger('blur');
    // O título da aula vem do YouTube.
    await esperar(
      () => wrapper.find('[id="campo-modulos.0.aulas.0.titulo"]').element.value === 'Os talheres',
    );
    await wrapper.find('[id="campo-modulos.0.aulas.0.duracaoMin"]').setValue('12');

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Criar curso')
      .trigger('click');
    await esperar(() => router.currentRoute.value.name === 'admin-curso');

    const { corpo } = api.pedidos.find(
      (p) => p.metodo === 'POST' && p.caminho === '/api/admin/cursos',
    );
    expect(corpo.precoKz).toBe(25000);
    expect(corpo.modulos[0].aulas[0]).toEqual({
      titulo: 'Os talheres',
      idVideo: 'dQw4w9WgXcQ',
      duracaoMin: 12,
      gratuita: false,
    });
    expect(router.currentRoute.value.params.id).toBe('c1');
  });

  it('editar: envia a versão; 409 de versão mostra o aviso para recarregar', async () => {
    const api = simularApi([
      ROTA_EU,
      ROTA_CONFIG_PUBLICA,
      ['GET', /^\/api\/admin\/cursos\/c1$/, respostaApi(200, { dados: CURSO_API })],
      ['PUT', /^\/api\/admin\/cursos\/c1$/, erroApi(409, 'VERSAO_DESATUALIZADA', 'Alterado.')],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper } = await montarApp('/admin/cursos/c1');
    await esperar(() => wrapper.find('#campo-titulo').exists());
    expect(wrapper.find('h1').text()).toBe('Etiqueta à Mesa');

    await wrapper.find('#campo-precoKz').setValue('30000');
    expect(wrapper.text()).toContain('Alterações por guardar');
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Guardar')
      .trigger('click');
    await esperar(() => wrapper.text().includes('Este curso foi alterado entretanto'));
    expect(api.pedidos.find((p) => p.metodo === 'PUT').corpo.versao).toBe(3);
  });

  it('publicar sem aulas: mostra a regra da API', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([
        ROTA_EU,
        ROTA_CONFIG_PUBLICA,
        [
          'GET',
          /^\/api\/admin\/cursos\/c1$/,
          respostaApi(200, { dados: { ...CURSO_API, modulos: [] } }),
        ],
        [
          'PATCH',
          /^\/api\/admin\/cursos\/c1\/estado$/,
          erroApi(422, 'REGRA_NEGOCIO', 'Falta conteúdo para publicar este curso.', [
            { campo: 'modulos', mensagem: 'Adicione pelo menos uma aula.' },
          ]),
        ],
      ]),
    );
    const { wrapper } = await montarApp('/admin/cursos/c1');
    await esperar(() => wrapper.find('#campo-titulo').exists());
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Publicar')
      .trigger('click');
    await esperar(() => wrapper.text().includes('Falta conteúdo para publicar este curso.'));
    expect(wrapper.text()).toContain('Adicione pelo menos uma aula.');
    expect(wrapper.find('#separador-aulas').attributes('aria-selected')).toBe('true');
  });

  it('curso inexistente: mensagem e ligação para a lista', async () => {
    vi.stubGlobal('fetch', simularApi([ROTA_EU, ROTA_CONFIG_PUBLICA]));
    const { wrapper } = await montarApp('/admin/cursos/nao-existe');
    await esperar(() => wrapper.text().includes('Este curso não existe'));
  });
});
