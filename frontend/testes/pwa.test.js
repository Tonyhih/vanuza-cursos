import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { ficheirosSoAdmin, politicaSeguranca, semAdmin } from '../scripts/pwa.js';
import { adiarAtualizacao, novaVersao, registarServiceWorker } from '../src/pwa/atualizacao.js';
import { CHAVE_DISPENSADO, CHAVE_VISITAS, iniciarInstalacao } from '../src/pwa/instalacao.js';
import { reiniciarArranqueFrio } from '../src/composables/useArranqueFrio.js';
import { CHAVE_SESSAO } from '../src/stores/sessao.js';
import { ADMIN, montarApp, respostaApi, simularApi } from './montar.js';

const chunk = (fileName, dados = {}) => ({
  type: 'chunk',
  fileName,
  imports: [],
  dynamicImports: [],
  isEntry: false,
  facadeModuleId: null,
  ...dados,
});

describe('build da PWA', () => {
  it('só o que é exclusivo da administração fica fora da pré-cache', async () => {
    const css = (lista) => ({ viteMetadata: { importedCss: new Set(lista) } });
    const bundle = Object.fromEntries(
      [
        chunk('assets/index.js', {
          isEntry: true,
          facadeModuleId: '/app/src/main.js',
          imports: ['assets/partilhado.js'],
          dynamicImports: [
            'assets/PaginaCursos.js',
            'assets/PaginaPainel.js',
            'assets/LayoutAdmin.js',
          ],
          ...css(['assets/index.css']),
        }),
        chunk('assets/partilhado.js', css(['assets/partilhado.css'])),
        chunk('assets/PaginaCursos.js', {
          facadeModuleId: '/app/src/paginas/publico/PaginaCursos.vue',
          imports: ['assets/partilhado.js'],
        }),
        chunk('assets/PaginaPainel.js', {
          facadeModuleId: '/app/src/paginas/admin/PaginaPainel.vue',
          imports: ['assets/partilhado.js', 'assets/admin.js'],
          ...css(['assets/PaginaPainel.css', 'assets/partilhado.css']),
        }),
        chunk('assets/LayoutAdmin.js', {
          facadeModuleId: '/app/src/layouts/LayoutAdmin.vue',
          imports: ['assets/admin.js'],
        }),
        chunk('assets/admin.js', { facadeModuleId: '/app/src/api/admin.js' }),
        { type: 'asset', fileName: 'assets/PaginaPainel.css' },
      ].map((item) => [item.fileName, item]),
    );
    const soAdmin = ficheirosSoAdmin(bundle);
    expect([...soAdmin].sort()).toEqual([
      'assets/LayoutAdmin.js',
      'assets/PaginaPainel.css',
      'assets/PaginaPainel.js',
      'assets/admin.js',
    ]);

    const { manifest } = await semAdmin(soAdmin)([
      { url: 'index.html' },
      { url: 'assets/PaginaPainel.js' },
      { url: 'assets/partilhado.css' },
    ]);
    expect(manifest.map((e) => e.url)).toEqual(['index.html', 'assets/partilhado.css']);
  });

  it('CSP: só scripts do site, a API, o YouTube sem cookies e imagens https', () => {
    const csp = politicaSeguranca('https://vanuza-cursos-api.onrender.com/');
    expect(csp).toContain("script-src 'self';");
    expect(csp).toContain("style-src 'self';");
    expect(csp).not.toContain('unsafe');
    expect(csp).toContain("connect-src 'self' https://vanuza-cursos-api.onrender.com;");
    expect(csp).toContain('frame-src https://www.youtube-nocookie.com;');
    expect(csp).toContain("img-src 'self' data: https:;");
    expect(csp).toContain("object-src 'none'");
  });
});

describe('aviso de nova versão', () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarArranqueFrio();
    vi.stubGlobal(
      'fetch',
      simularApi([['GET', /./, respostaApi(200, { dados: { estado: 'ok' } })]]),
    );
  });
  afterEach(() => {
    adiarAtualizacao();
    vi.unstubAllGlobals();
  });

  it('aparece quando o service worker tem uma versão nova; "Atualizar" ativa-a', async () => {
    const aplicar = vi.fn(async () => {});
    let opcoes;
    await registarServiceWorker({
      registar: (o) => {
        opcoes = o;
        return aplicar;
      },
    });
    const { wrapper } = await montarApp('/privacidade');
    expect(wrapper.text()).not.toContain('Nova versão disponível');

    opcoes.onNeedRefresh();
    await flushPromises();
    expect(novaVersao.value).toBe(true);
    expect(wrapper.text()).toContain('Nova versão disponível.');
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Atualizar')
      .trigger('click');
    expect(aplicar).toHaveBeenCalledWith(true);
    await flushPromises();
    expect(wrapper.text()).not.toContain('Nova versão disponível');
  });
});

describe('convite para instalar', () => {
  const pedidoInstalacao = (escolha = 'accepted') => {
    const evento = new Event('beforeinstallprompt', { cancelable: true });
    evento.prompt = vi.fn(async () => {});
    evento.userChoice = Promise.resolve({ outcome: escolha });
    return evento;
  };
  const botaoInstalar = (wrapper) => wrapper.findAll('button').find((b) => b.text() === 'Instalar');

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    reiniciarArranqueFrio();
    vi.stubGlobal(
      'fetch',
      simularApi([['GET', /./, respostaApi(200, { dados: { estado: 'ok' } })]]),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('não aparece na 1.ª visita; na 2.ª, "Instalar" abre o pedido do browser', async () => {
    iniciarInstalacao();
    expect(localStorage.getItem(CHAVE_VISITAS)).toBe('1');
    const primeira = pedidoInstalacao();
    window.dispatchEvent(primeira);
    expect(primeira.defaultPrevented).toBe(true);
    let { wrapper } = await montarApp('/privacidade');
    expect(botaoInstalar(wrapper)).toBeUndefined();
    wrapper.unmount();

    // Nova sessão do browser: 2.ª visita.
    sessionStorage.clear();
    iniciarInstalacao();
    const evento = pedidoInstalacao();
    window.dispatchEvent(evento);
    ({ wrapper } = await montarApp('/privacidade'));
    await flushPromises();
    expect(wrapper.text()).toContain('Instale a Vanuza Cursos');
    await botaoInstalar(wrapper).trigger('click');
    await flushPromises();
    expect(evento.prompt).toHaveBeenCalled();
    expect(wrapper.text()).not.toContain('Instale a Vanuza Cursos');
  });

  it('dispensar fica lembrado e recarregar a página não conta como visita', async () => {
    localStorage.setItem(CHAVE_VISITAS, '1');
    iniciarInstalacao();
    iniciarInstalacao(); // recarregar na mesma sessão
    expect(localStorage.getItem(CHAVE_VISITAS)).toBe('2');
    window.dispatchEvent(pedidoInstalacao());
    const { wrapper } = await montarApp('/privacidade');
    await flushPromises();
    await wrapper.find('button[aria-label="Dispensar o convite para instalar"]').trigger('click');
    expect(wrapper.text()).not.toContain('Instale a Vanuza Cursos');
    expect(localStorage.getItem(CHAVE_DISPENSADO)).not.toBeNull();
  });

  it('não aparece na administração', async () => {
    localStorage.setItem(CHAVE_VISITAS, '5');
    iniciarInstalacao();
    window.dispatchEvent(pedidoInstalacao());
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token: 't', utilizador: ADMIN }));
    vi.stubGlobal(
      'fetch',
      simularApi([
        ['GET', /^\/api\/auth\/eu$/, respostaApi(200, { dados: ADMIN })],
        [
          'GET',
          /^\/api\/admin\/painel$/,
          respostaApi(200, {
            dados: {
              pedidosPendentes: 0,
              alunos: 0,
              inscricoesAtivas: 0,
              receitaMesKz: 0,
              pendentesMaisAntigos: [],
            },
          }),
        ],
        ['GET', /./, respostaApi(200, { dados: { estado: 'ok' } })],
      ]),
    );
    const { wrapper, router } = await montarApp('/admin');
    await vi.waitFor(async () => {
      await flushPromises();
      expect(wrapper.find('.indicador').exists()).toBe(true);
    });
    expect(router.currentRoute.value.name).toBe('admin');
    expect(wrapper.text()).not.toContain('Instale a Vanuza Cursos');

    await router.push('/privacidade');
    await flushPromises();
    expect(wrapper.text()).toContain('Instale a Vanuza Cursos');
  });
});
