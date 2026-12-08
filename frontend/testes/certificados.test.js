import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { CHAVE_SESSAO } from '../src/stores/sessao.js';
import { useNotificacoes } from '../src/stores/notificacoes.js';
import { normalizarCodigo, nomePdf } from '../src/utilitarios/certificados.js';
import { ADMIN, erroApi, montarApp, respostaApi, simularApi } from './montar.js';
import { CARTAO_PUBLICO } from './dados.js';

const ALUNA = { id: 'u1', nome: 'Maria Silva', papel: 'aluno' };
const CODIGO = 'VC-7K3M-9P2Q';
const PUBLICO = {
  codigo: CODIGO,
  nomeAluno: 'Maria Silva',
  tituloCurso: 'Etiqueta à Mesa',
  cargaHorariaMin: 90,
  concluidoEm: '2026-12-08T10:00:00Z',
  revogado: false,
};
const admin = (extra = {}) => ({
  id: 'k1',
  ...PUBLICO,
  aluno: { id: 'u1', nome: 'Maria Silva', email: 'maria@exemplo.ao' },
  curso: { id: 'c1', slug: 'etiqueta-a-mesa', titulo: 'Etiqueta à Mesa' },
  revogadoEm: null,
  motivoRevogacao: null,
  criadoEm: '2026-12-08T10:00:00Z',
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
const botao = (wrapper, inicio) =>
  wrapper.findAll('button').find((b) => texto(b).startsWith(inicio));
const dialogoAberto = (wrapper) => wrapper.findAll('dialog').find((d) => d.element.open);

/** Simula a descarga: guarda o nome do ficheiro e o Blob entregues ao browser. */
function simularDescarga() {
  const descargas = [];
  // O jsdom não tem estas funções: definem-se aqui, para cada teste.
  URL.createObjectURL = vi.fn(() => 'blob:pdf');
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function clicar() {
    descargas.push({ nome: this.download, href: this.href });
  });
  return descargas;
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('utilitários', () => {
  it('normaliza o código como a API', () => {
    expect(normalizarCodigo(' vc 7k3m 9p2q ')).toBe(CODIGO);
    expect(normalizarCodigo('7K3M9P2Q')).toBe(CODIGO);
    expect(normalizarCodigo('VC-OI1L-0000')).toBe('VC-0111-0000');
    expect(normalizarCodigo('VC-UUUU-0000')).toBeNull();
    expect(normalizarCodigo('VC-123')).toBeNull();
    expect(normalizarCodigo('')).toBeNull();
    expect(nomePdf('etiqueta-a-mesa', CODIGO)).toBe('certificado-etiqueta-a-mesa.pdf');
    expect(nomePdf('', CODIGO)).toBe('certificado-vc-7k3m-9p2q.pdf');
  });
});

describe('Aluno: certificado', () => {
  const aula = (id, titulo) => ({
    id,
    titulo,
    duracaoMin: 5,
    gratuita: false,
    idVideo: 'dQw4w9WgXcQ',
    descricao: null,
  });
  const LEITOR = {
    ...CARTAO_PUBLICO,
    estado: 'publicado',
    descricao: 'Curso.',
    aprendizagens: [],
    modulos: [{ id: 'm1', titulo: 'Começar', aulas: [aula('a1', 'Boas-vindas')] }],
  };

  it('concluir a última aula mostra o cartão com o PDF e o link de verificação', async () => {
    const descargas = simularDescarga();
    const api = simularApi([
      entrarComo(ALUNA),
      [
        'GET',
        /^\/api\/eu\/cursos\/etiqueta-a-mesa$/,
        respostaApi(200, {
          dados: {
            curso: LEITOR,
            progresso: {
              aulasConcluidas: [],
              ultimaAulaId: null,
              percentagem: 0,
              concluidoEm: null,
            },
          },
        }),
      ],
      ['PUT', /\/ultima-aula$/, respostaApi(204)],
      [
        'PUT',
        /\/aulas\/a1\/concluida$/,
        respostaApi(200, {
          dados: {
            progresso: {
              aulasConcluidas: ['a1'],
              ultimaAulaId: 'a1',
              percentagem: 100,
              concluidoEm: '2026-12-08T10:00:00Z',
            },
            certificado: { codigo: CODIGO },
          },
        }),
      ],
      [
        'GET',
        /^\/api\/eu\/certificados\/VC-7K3M-9P2Q\/pdf$/,
        () =>
          new Response(new Blob(['%PDF-1.7'], { type: 'application/pdf' }), {
            status: 200,
            headers: { 'Content-Type': 'application/pdf' },
          }),
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper } = await montarApp('/aprender/etiqueta-a-mesa/a1');
    await esperar(() => Boolean(botao(wrapper, 'Marcar como concluída')));
    expect(wrapper.find('.certificado').exists()).toBe(false);

    await botao(wrapper, 'Marcar como concluída').trigger('click');
    await esperar(() => wrapper.find('.certificado').exists());
    const cartao = wrapper.find('.certificado');
    expect(cartao.classes()).toContain('certificado--brilho');
    expect(texto(cartao)).toContain('Certificado de conclusão');
    expect(texto(cartao)).toContain(CODIGO);
    expect(texto(cartao)).toContain(`/certificados/${CODIGO}`);
    expect(wrapper.text()).toContain('O seu certificado está pronto.');
    const verificar = cartao.findAll('a').find((a) => texto(a).startsWith('Página de verificação'));
    expect(verificar.attributes('href')).toBe(`/certificados/${CODIGO}`);
    expect(verificar.attributes('target')).toBe('_blank');

    await botao(cartao, 'Descarregar certificado').trigger('click');
    await esperar(() => descargas.length === 1);
    expect(descargas[0]).toEqual({ nome: 'certificado-etiqueta-a-mesa.pdf', href: 'blob:pdf' });
    const pedidoPdf = api.pedidos.find((p) => p.caminho.endsWith('/pdf'));
    expect(pedidoPdf.metodo).toBe('GET');
    const blob = URL.createObjectURL.mock.calls[0][0];
    expect(blob.type).toBe('application/pdf');
  });

  it('"Os meus cursos": curso concluído com o botão do PDF; erro da descarga num aviso', async () => {
    simularDescarga();
    vi.stubGlobal(
      'fetch',
      simularApi([
        entrarComo(ALUNA),
        [
          'GET',
          /^\/api\/eu\/cursos$/,
          respostaApi(200, {
            dados: [
              {
                curso: { ...CARTAO_PUBLICO, totalAulas: 1 },
                progresso: {
                  percentagem: 100,
                  aulasConcluidas: 1,
                  ultimaAulaId: 'a1',
                  concluidoEm: '2026-12-08T10:00:00Z',
                },
                certificado: { codigo: CODIGO },
              },
            ],
          }),
        ],
        [
          'GET',
          /\/pdf$/,
          erroApi(409, 'ESTADO_INVALIDO', 'Este certificado foi revogado e já não é válido.'),
        ],
      ]),
    );
    const { wrapper, pinia } = await montarApp('/conta/cursos');
    await esperar(() => wrapper.find('.curso-aluno__certificado').exists());
    const bloco = wrapper.find('.curso-aluno__certificado');
    expect(bloco.find('a').attributes('href')).toBe(`/certificados/${CODIGO}`);
    expect(texto(bloco)).toContain(`Verificar o certificado ${CODIGO}`);

    await botao(bloco, 'Descarregar certificado').trigger('click');
    await esperar(() =>
      useNotificacoes(pinia)
        .toasts.map((t) => t.mensagem)
        .includes('Este certificado foi revogado e já não é válido.'),
    );
    expect(HTMLAnchorElement.prototype.click).not.toHaveBeenCalled();
  });
});

describe('Verificação pública', () => {
  const verificacao = (resposta) => [
    'GET',
    /^\/api\/publico\/certificados\/VC-7K3M-9P2Q$/,
    resposta,
  ];

  it('certificado válido: estado, nome, curso, carga horária e data', async () => {
    vi.stubGlobal('fetch', simularApi([verificacao(respostaApi(200, { dados: PUBLICO }))]));
    const { wrapper } = await montarApp(`/certificados/${CODIGO}`);
    await esperar(() => wrapper.find('.resultado').exists());
    const resultado = wrapper.find('.resultado');
    expect(resultado.classes()).toContain('resultado--valido');
    expect(resultado.find('h2').text()).toBe('Certificado válido');
    expect(texto(resultado)).toContain('Maria Silva');
    expect(texto(resultado)).toContain('Etiqueta à Mesa');
    expect(texto(resultado)).toContain('1 h 30 min');
    expect(texto(resultado)).toContain('8 dez. 2026');
    expect(texto(resultado)).toContain(CODIGO);
    expect(document.title).toBe('Certificado válido | Vanuza Cursos');
    // Sem sessão: nada de e-mail nem telefone na página.
    expect(wrapper.text()).not.toContain('@');
  });

  it('certificado revogado: estado em erro', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([verificacao(respostaApi(200, { dados: { ...PUBLICO, revogado: true } }))]),
    );
    const { wrapper } = await montarApp(`/certificados/${CODIGO}`);
    await esperar(() => wrapper.find('.resultado').exists());
    expect(wrapper.find('.resultado').classes()).toContain('resultado--revogado');
    expect(wrapper.find('.resultado h2').text()).toBe('Certificado revogado');
    expect(wrapper.text()).toContain('já não é válido');
  });

  it('não encontrado; e o código escrito à mão fica na forma canónica', async () => {
    const api = simularApi([
      verificacao(erroApi(404, 'NAO_ENCONTRADO', 'Este certificado não existe.')),
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper, router } = await montarApp('/certificados/vc-7k3m-9p2q');
    await esperar(() => router.currentRoute.value.params.codigo === CODIGO);
    await esperar(() => wrapper.text().includes('Certificado não encontrado'));
    expect(api.pedidos.filter((p) => p.caminho.startsWith('/api/publico/certificados'))).toEqual([
      expect.objectContaining({ caminho: `/api/publico/certificados/${CODIGO}` }),
    ]);
  });

  it('formato impossível: não chama a API', async () => {
    const api = simularApi([]);
    vi.stubGlobal('fetch', api);
    const { wrapper } = await montarApp('/certificados/abc');
    await esperar(() => wrapper.text().includes('Código inválido'));
    expect(api.pedidos.some((p) => p.caminho.startsWith('/api/publico/certificados'))).toBe(false);
  });

  it('demasiadas tentativas (429): explica e deixa tentar de novo', async () => {
    let tentativas = 0;
    vi.stubGlobal(
      'fetch',
      simularApi([
        verificacao(() => {
          tentativas += 1;
          return tentativas === 1
            ? erroApi(429, 'LIMITE_EXCEDIDO', 'Demasiados pedidos.')
            : respostaApi(200, { dados: PUBLICO });
        }),
      ]),
    );
    const { wrapper } = await montarApp(`/certificados/${CODIGO}`);
    await esperar(() => wrapper.text().includes('Não foi possível verificar o certificado'));
    expect(wrapper.text()).toContain('Fez demasiadas tentativas');
    await botao(wrapper, 'Tentar de novo').trigger('click');
    await esperar(() => wrapper.find('.resultado').exists());
  });

  it('sem código: o formulário valida e abre a verificação do código escrito', async () => {
    const api = simularApi([verificacao(respostaApi(200, { dados: PUBLICO }))]);
    vi.stubGlobal('fetch', api);
    const { wrapper, router } = await montarApp('/certificados');
    await esperar(() => wrapper.find('#campo-codigo').exists());
    expect(wrapper.find('h1').text()).toBe('Verificar certificado');

    const form = wrapper.find('form.verificacao__formulario');
    await form.trigger('submit');
    expect(wrapper.text()).toContain('Escreva o código do certificado.');
    await wrapper.find('#campo-codigo').setValue('VC-12');
    await form.trigger('submit');
    expect(wrapper.text()).toContain('Use o formato VC-XXXX-XXXX');

    await wrapper.find('#campo-codigo').setValue('7k3m 9p2q');
    await form.trigger('submit');
    await esperar(() => router.currentRoute.value.params.codigo === CODIGO);
    await esperar(() => wrapper.find('.resultado').exists());
  });
});

describe('Admin › Certificados', () => {
  it('pesquisa, revoga com motivo e mostra o novo estado', async () => {
    const api = simularApi([
      entrarComo(ADMIN),
      [
        'GET',
        /^\/api\/admin\/certificados$/,
        respostaApi(200, {
          dados: [admin(), admin({ id: 'k2', codigo: 'VC-AAAA-BBBB', revogado: true })],
          paginacao: { pagina: 1, limite: 20, total: 2, totalPaginas: 1 },
        }),
      ],
      [
        'POST',
        /^\/api\/admin\/certificados\/VC-7K3M-9P2Q\/revogar$/,
        (corpo) =>
          respostaApi(200, {
            dados: admin({
              revogado: true,
              revogadoEm: '2026-12-09T10:00:00Z',
              motivoRevogacao: corpo.motivo,
            }),
          }),
      ],
    ]);
    vi.stubGlobal('fetch', api);
    const { wrapper, router, pinia } = await montarApp('/admin/certificados');
    await esperar(() => wrapper.findAll('tbody tr').length === 2);

    // Navegação da administração com a secção Certificados.
    expect(wrapper.find('a[href="/admin/certificados"]').exists()).toBe(true);
    const linhas = wrapper.findAll('tbody tr');
    expect(texto(linhas[0])).toContain('Válido');
    expect(linhas[0].find('a[href="/admin/alunos/u1"]').exists()).toBe(true);
    expect(texto(linhas[1])).toContain('Revogado');
    expect(botao(linhas[1], 'Revogar')).toBeUndefined();

    await wrapper.find('#campo-pesquisa').setValue('  maria ');
    await wrapper.find('form[role="search"]').trigger('submit');
    await esperar(() => router.currentRoute.value.query.q === 'maria');
    const pesquisas = api.pedidos.filter((p) => p.caminho === '/api/admin/certificados');
    expect(pesquisas.at(-1).pesquisa).toBe('?pagina=1&q=maria');
    await esperar(() => wrapper.findAll('tbody tr').length === 2);

    await botao(wrapper.findAll('tbody tr')[0], 'Revogar').trigger('click');
    const dialogo = dialogoAberto(wrapper);
    expect(dialogo.text()).toContain(`Revogar o certificado ${CODIGO}?`);
    await botao(dialogo, 'Revogar certificado').trigger('click');
    expect(dialogo.text()).toContain('Escreva o motivo');
    expect(api.pedidos.some((p) => p.metodo === 'POST')).toBe(false);

    await wrapper.find('#campo-motivo-revogacao').setValue('Emitido por engano.');
    await botao(dialogo, 'Revogar certificado').trigger('click');
    await esperar(() => !dialogoAberto(wrapper));
    expect(api.pedidos.find((p) => p.metodo === 'POST').corpo).toEqual({
      motivo: 'Emitido por engano.',
    });
    const primeira = wrapper.findAll('tbody tr')[0];
    expect(texto(primeira)).toContain('Revogado');
    expect(texto(primeira)).toContain('Emitido por engano.');
    expect(useNotificacoes(pinia).toasts.map((t) => t.mensagem)).toContain(
      `Certificado ${CODIGO} revogado.`,
    );
  });

  it('a ficha do aluno lista os certificados com ligação para a pesquisa', async () => {
    vi.stubGlobal(
      'fetch',
      simularApi([
        entrarComo(ADMIN),
        [
          'GET',
          /^\/api\/admin\/alunos\/u1$/,
          respostaApi(200, {
            dados: {
              id: 'u1',
              nome: 'Maria Silva',
              email: 'maria@exemplo.ao',
              telefone: '+244923456789',
              ativo: true,
              criadoEm: '2026-11-01T10:00:00Z',
              ultimoAcessoEm: null,
              inscricoes: [],
              pedidos: [],
              certificados: [admin()],
            },
          }),
        ],
        ['GET', /^\/api\/admin\/cursos$/, respostaApi(200, { dados: [] })],
      ]),
    );
    const { wrapper } = await montarApp('/admin/alunos/u1');
    await esperar(() => wrapper.text().includes('Certificados'));
    const ligacao = wrapper.find(`a[href="/admin/certificados?q=${CODIGO}"]`);
    expect(ligacao.exists()).toBe(true);
    const linha = wrapper.findAll('.pedido-linha').find((l) => l.text().includes(CODIGO));
    expect(texto(linha)).toContain('Etiqueta à Mesa');
    expect(texto(linha)).toContain('Válido');
  });
});
