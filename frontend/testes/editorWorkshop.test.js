import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { CHAVE_SESSAO } from '../src/stores/sessao.js';
import { useNotificacoes } from '../src/stores/notificacoes.js';
import {
  deApi,
  horaLuanda,
  diaLuanda,
  novaSessao,
  paraApi,
  rotuloCampo,
  separadorDoCampo,
  validarWorkshop,
  workshopVazio,
} from '../src/utilitarios/editorWorkshop.js';
import { ADMIN, erroApi, montarApp, respostaApi, simularApi } from './montar.js';

// 20 de março de 2027 em Luanda (UTC+1): meia-noite é 23h00 do dia anterior em UTC.
const WORKSHOP_ADMIN = {
  id: 'w1',
  slug: 'bolos-de-festa',
  titulo: 'Bolos de festa',
  resumo: 'Um dia inteiro a decorar bolos, com crianças de manhã e adultos à tarde.',
  descricao: null,
  temas: [{ titulo: 'Coberturas', pontos: ['Pasta americana', 'Chantilly'] }],
  data: '2027-03-19T23:00:00.000Z',
  local: { nome: 'Sala Exemplo', endereco: null, cidade: 'Luanda', mapaUrl: null },
  imagemUrl: null,
  estado: 'publicado',
  canceladoEm: null,
  motivoCancelamento: null,
  sessoes: [
    {
      id: 's1',
      publico: 'Crianças',
      idadeMin: 6,
      idadeMax: 12,
      inicio: '2027-03-20T08:00:00.000Z',
      fim: '2027-03-20T11:00:00.000Z',
      precoKz: 15000,
      vagas: 20,
      vagasOcupadas: 3,
    },
    {
      id: 's2',
      publico: 'Adultos',
      idadeMin: null,
      idadeMax: null,
      inicio: '2027-03-20T13:00:00.000Z',
      fim: '2027-03-20T17:00:00.000Z',
      precoKz: 25000,
      vagas: 15,
      vagasOcupadas: 0,
    },
  ],
  versao: 4,
  criadoEm: '2026-12-01T10:00:00.000Z',
  atualizadoEm: '2026-12-02T10:00:00.000Z',
};

const ROTA_EU = ['GET', /^\/api\/auth\/eu$/, respostaApi(200, { dados: ADMIN })];
const ROTA_CONFIG_PUBLICA = [
  'GET',
  /^\/api\/publico\/configuracoes$/,
  respostaApi(200, { dados: {} }),
];
const ROTA_WORKSHOP = [
  'GET',
  /^\/api\/admin\/workshops\/w1$/,
  respostaApi(200, { dados: WORKSHOP_ADMIN }),
];

async function esperar(condicao) {
  await vi.waitFor(async () => {
    await flushPromises();
    expect(condicao()).toBe(true);
  });
}

const botao = (wrapper, texto) => wrapper.findAll('button').find((b) => b.text() === texto);
const dialogoAberto = (wrapper) => wrapper.findAll('dialog').find((d) => d.element.open);

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador: ADMIN }));
});
afterEach(() => vi.unstubAllGlobals());

describe('editorWorkshop: conversões e validação', () => {
  it('datas e horas em Luanda', () => {
    expect(diaLuanda('2027-03-19T23:00:00.000Z')).toBe('2027-03-20');
    expect(horaLuanda('2027-03-20T08:00:00.000Z')).toBe('09:00');
  });

  it('ida e volta: mantém ids, versão e envia as horas com +01:00', () => {
    const corpo = paraApi(deApi(WORKSHOP_ADMIN));
    expect(corpo).toEqual({
      slug: 'bolos-de-festa',
      titulo: 'Bolos de festa',
      resumo: WORKSHOP_ADMIN.resumo,
      descricao: undefined,
      temas: [{ titulo: 'Coberturas', pontos: ['Pasta americana', 'Chantilly'] }],
      data: '2027-03-20',
      local: { nome: 'Sala Exemplo', endereco: undefined, cidade: 'Luanda', mapaUrl: undefined },
      imagemUrl: undefined,
      sessoes: [
        {
          id: 's1',
          publico: 'Crianças',
          idadeMin: 6,
          idadeMax: 12,
          inicio: '2027-03-20T09:00:00+01:00',
          fim: '2027-03-20T12:00:00+01:00',
          precoKz: 15000,
          vagas: 20,
        },
        {
          id: 's2',
          publico: 'Adultos',
          inicio: '2027-03-20T14:00:00+01:00',
          fim: '2027-03-20T18:00:00+01:00',
          precoKz: 25000,
          vagas: 15,
        },
      ],
      versao: 4,
    });
    expect(validarWorkshop(deApi(WORKSHOP_ADMIN))).toEqual({});
  });

  it('pontos: um por linha, sem marcadores nem linhas vazias', () => {
    const formulario = deApi(WORKSHOP_ADMIN);
    formulario.temas[0].pontos = '- Pasta americana\n\n• Chantilly  \n';
    expect(paraApi(formulario).temas[0].pontos).toEqual(['Pasta americana', 'Chantilly']);
  });

  it('erros com os caminhos da API', () => {
    const formulario = deApi(WORKSHOP_ADMIN);
    formulario.sessoes[0].horaFim = '08:00';
    formulario.sessoes[0].idadeMax = '4';
    formulario.sessoes[0].vagas = '2';
    formulario.sessoes[1].precoKz = '';
    const erros = validarWorkshop(formulario);
    expect(erros['sessoes.0.fim']).toBe('O fim tem de ser depois do início.');
    expect(erros['sessoes.0.idadeMax']).toMatch(/igual ou superior/);
    expect(erros['sessoes.0.vagas']).toMatch(/Já há 3 inscrições confirmadas/);
    expect(erros['sessoes.1.precoKz']).toBe('Indique o preço em Kz.');

    const vazio = validarWorkshop(workshopVazio());
    expect(Object.keys(vazio)).toEqual(
      expect.arrayContaining(['titulo', 'resumo', 'data', 'local.nome', 'sessoes.0.inicio']),
    );
    expect(rotuloCampo('sessoes.1.vagas')).toBe('Sessão 2: vagas');
    expect(rotuloCampo('temas.0.titulo')).toBe('Tema 1: título');
    expect(rotuloCampo('local.nome')).toBe('Local');
    expect(separadorDoCampo('sessoes.0.publico')).toBe('sessoes');
    expect(separadorDoCampo('temas.0.titulo')).toBe('dados');
    expect(novaSessao().id).toBeNull();
  });
});

describe('Admin › Workshops', () => {
  it('lista os workshops com a ocupação e filtra os cancelados', async () => {
    const api = simularApi([
      ROTA_EU,
      ROTA_CONFIG_PUBLICA,
      ['GET', /^\/api\/admin\/workshops$/, respostaApi(200, { dados: [WORKSHOP_ADMIN] })],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper } = await montarApp('/admin/workshops');
    await esperar(() => wrapper.find('table').exists());
    const corpo = wrapper.find('tbody').text();
    expect(corpo).toContain('Bolos de festa');
    expect(corpo).toContain('20 mar. 2027');
    expect(corpo).toContain('de 35 vagas');

    await wrapper.find('#separador-cancelado').trigger('click');
    await esperar(() => api.pedidos.some((p) => p.pesquisa === '?estado=cancelado'));
  });

  it('a navegação da administração tem Workshops', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([
        ROTA_EU,
        ROTA_CONFIG_PUBLICA,
        ['GET', /^\/api\/admin\/workshops$/, respostaApi(200, { dados: [] })],
      ]),
    );
    const { wrapper } = await montarApp('/admin/workshops');
    await esperar(() => wrapper.text().includes('Ainda não há workshops'));
    const ligacao = wrapper.findAll('nav a').find((a) => a.text().includes('Workshops'));
    expect(ligacao.attributes('href')).toBe('/admin/workshops');
  });
});

describe('Editor de workshop', () => {
  it('novo: valida, cria com as horas de Luanda e passa para o endereço do workshop', async () => {
    const api = simularApi([
      ROTA_EU,
      ROTA_CONFIG_PUBLICA,
      [
        'POST',
        /^\/api\/admin\/workshops$/,
        respostaApi(201, { dados: { ...WORKSHOP_ADMIN, estado: 'rascunho', versao: 0 } }),
      ],
      ROTA_WORKSHOP,
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper, router } = await montarApp('/admin/workshops/novo', {
      attachTo: document.body,
    });
    await esperar(() => wrapper.find('#campo-titulo').exists());

    await botao(wrapper, 'Criar workshop').trigger('click');
    await flushPromises();
    expect(wrapper.find('[role="alert"]').text()).toContain('Título');
    expect(api.pedidos.some((p) => p.metodo === 'POST')).toBe(false);

    await wrapper.find('#campo-titulo').setValue('Bolos de festa');
    await wrapper.find('#campo-resumo').setValue(WORKSHOP_ADMIN.resumo);
    await wrapper.find('#campo-data').setValue('2027-03-20');
    await wrapper.find('[id="campo-local.nome"]').setValue('Sala Exemplo');
    await wrapper.find('#separador-sessoes').trigger('click');
    await wrapper.find('[id="campo-sessoes.0.publico"]').setValue('Adultos');
    await wrapper.find('[id="campo-sessoes.0.inicio"]').setValue('14:00');
    await wrapper.find('[id="campo-sessoes.0.fim"]').setValue('18:00');
    await wrapper.find('[id="campo-sessoes.0.precoKz"]').setValue('25 000');
    await wrapper.find('[id="campo-sessoes.0.vagas"]').setValue('15');

    // A sessão nova começa à hora a que a anterior acaba.
    await botao(wrapper, 'Adicionar sessão').trigger('click');
    expect(wrapper.find('[id="campo-sessoes.1.inicio"]').element.value).toBe('18:00');
    await wrapper.find('[aria-label="Remover a sessão 2"]').trigger('click');

    await botao(wrapper, 'Criar workshop').trigger('click');
    await esperar(() => router.currentRoute.value.name === 'admin-workshop');

    const { corpo } = api.pedidos.find((p) => p.metodo === 'POST');
    expect(corpo.data).toBe('2027-03-20');
    expect(corpo.sessoes).toEqual([
      {
        publico: 'Adultos',
        inicio: '2027-03-20T14:00:00+01:00',
        fim: '2027-03-20T18:00:00+01:00',
        precoKz: 25000,
        vagas: 15,
      },
    ]);
    expect(corpo).not.toHaveProperty('versao');
    expect(router.currentRoute.value.params.id).toBe('w1');
    wrapper.unmount();
  });

  it('erro da API numa sessão: abre o separador "Sessões" com o erro no campo', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([
        ROTA_EU,
        ROTA_CONFIG_PUBLICA,
        ROTA_WORKSHOP,
        [
          'PUT',
          /^\/api\/admin\/workshops\/w1$/,
          erroApi(409, 'TEM_DEPENDENCIAS', 'A sessão «Adultos» tem pedidos.'),
        ],
      ]),
    );
    const { wrapper } = await montarApp('/admin/workshops/w1');
    await esperar(() => wrapper.find('#campo-titulo').exists());
    // Sessão com inscrições confirmadas: não tem botão de remover.
    expect(wrapper.find('[aria-label="Remover a sessão 1"]').exists()).toBe(false);
    await wrapper.find('[aria-label="Remover a sessão 2"]').trigger('click');
    await botao(wrapper, 'Guardar').trigger('click');
    await esperar(() => wrapper.text().includes('A sessão «Adultos» tem pedidos.'));
  });

  it('encerrar inscrições: confirma no diálogo e envia o estado com a versão', async () => {
    const api = simularApi([
      ROTA_EU,
      ROTA_CONFIG_PUBLICA,
      ROTA_WORKSHOP,
      [
        'PATCH',
        /^\/api\/admin\/workshops\/w1\/estado$/,
        respostaApi(200, { dados: { ...WORKSHOP_ADMIN, estado: 'encerrado', versao: 5 } }),
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper } = await montarApp('/admin/workshops/w1');
    await esperar(() => wrapper.find('#campo-titulo').exists());
    await botao(wrapper, 'Encerrar inscrições').trigger('click');
    await botao(dialogoAberto(wrapper), 'Encerrar inscrições').trigger('click');
    await esperar(() => Boolean(botao(wrapper, 'Reabrir inscrições')));
    expect(api.pedidos.find((p) => p.metodo === 'PATCH').corpo).toEqual({
      estado: 'encerrado',
      versao: 4,
    });
  });

  it('cancelar: pede o motivo, cancela e deixa o workshop só de leitura', async () => {
    const api = simularApi([
      ROTA_EU,
      ROTA_CONFIG_PUBLICA,
      ROTA_WORKSHOP,
      [
        'POST',
        /^\/api\/admin\/workshops\/w1\/cancelar$/,
        respostaApi(200, {
          dados: {
            workshop: {
              ...WORKSHOP_ADMIN,
              estado: 'cancelado',
              motivoCancelamento: 'Falta de luz no local',
              sessoes: WORKSHOP_ADMIN.sessoes.map((s) => ({ ...s, vagasOcupadas: 0 })),
              versao: 5,
            },
            pedidosCancelados: 4,
          },
        }),
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper, pinia } = await montarApp('/admin/workshops/w1');
    await esperar(() => wrapper.find('#campo-titulo').exists());

    await botao(wrapper, 'Cancelar workshop').trigger('click');
    const dialogo = dialogoAberto(wrapper);
    expect(dialogo.text()).toContain('3 confirmadas');
    await botao(dialogo, 'Cancelar workshop').trigger('click');
    expect(dialogo.text()).toContain('Escreva o motivo');
    expect(api.pedidos.some((p) => p.caminho.endsWith('/cancelar'))).toBe(false);

    await dialogo.find('textarea').setValue('  Falta de luz no local ');
    await botao(dialogo, 'Cancelar workshop').trigger('click');
    await esperar(() => wrapper.text().includes('Este workshop foi cancelado'));
    expect(api.pedidos.find((p) => p.caminho.endsWith('/cancelar')).corpo).toEqual({
      motivo: 'Falta de luz no local',
    });
    expect(wrapper.text()).toContain('Motivo: Falta de luz no local');
    expect(wrapper.find('#painel-dados').attributes('disabled')).toBeDefined();
    expect(botao(wrapper, 'Guardar')).toBeUndefined();
    expect(useNotificacoes(pinia).toasts.some((t) => t.mensagem.includes('4 inscrições'))).toBe(
      true,
    );
  });

  it('inscritos: lista, filtra por sessão e imprime', async () => {
    const api = simularApi([
      ROTA_EU,
      ROTA_CONFIG_PUBLICA,
      ROTA_WORKSHOP,
      [
        'GET',
        /^\/api\/admin\/workshops\/w1\/inscritos$/,
        respostaApi(200, {
          dados: [
            {
              referencia: 'WSH-7K3M9P',
              estado: 'confirmado',
              participante: { nome: 'Ana Silva', idade: 8 },
              sessao: { id: 's1', publico: 'Crianças', inicio: '2027-03-20T08:00:00.000Z' },
              responsavel: { nome: 'Maria Silva', telefone: '+244923000000', email: 'm@x.ao' },
            },
          ],
        }),
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const imprimir = vi.fn();
    vi.stubGlobal('print', imprimir);
    const { wrapper } = await montarApp('/admin/workshops/w1');
    await esperar(() => wrapper.find('#separador-inscritos').exists());
    expect(wrapper.find('#separador-inscritos').text()).toContain('Inscritos (3)');

    await wrapper.find('#separador-inscritos').trigger('click');
    await esperar(() => wrapper.text().includes('Ana Silva'));
    const linha = wrapper.find('tbody tr').text();
    expect(linha).toContain('8 anos');
    expect(linha).toContain('Crianças · 9h00');
    expect(linha).toContain('923 000 000');

    await wrapper.find('#inscritos-sessao').setValue('s2');
    await esperar(() => api.pedidos.some((p) => p.pesquisa === '?sessaoId=s2'));

    await botao(wrapper, 'Imprimir lista').trigger('click');
    expect(imprimir).toHaveBeenCalled();
  });

  it('workshop novo não tem separador de inscritos', async () => {
    vi.stubGlobal('fetch', simularApi([ROTA_EU, ROTA_CONFIG_PUBLICA]));
    const { wrapper } = await montarApp('/admin/workshops/novo');
    await esperar(() => wrapper.find('#campo-titulo').exists());
    expect(wrapper.find('#separador-inscritos').exists()).toBe(false);
  });
});
