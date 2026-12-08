import { mount } from '@vue/test-utils';
import { createMemoryHistory } from 'vue-router';
import { createPinia, setActivePinia } from 'pinia';
import App from '../src/App.vue';
import { criarRouter } from '../src/router/index.js';

/**
 * Monta um componente com router (em memória) e Pinia, como na aplicação real.
 * A Pinia fica ativa antes da primeira navegação, porque as guardas usam a store de sessão.
 * @param {import('vue').Component} componente
 * @param {object} [opcoes] opções do mount (props, slots, attachTo…) e `caminho` inicial
 */
export async function montar(componente, opcoes = {}) {
  const { caminho = '/', ...opcoesMount } = opcoes;
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = criarRouter(createMemoryHistory());
  router.push(caminho);
  await router.isReady();
  const wrapper = mount(componente, {
    ...opcoesMount,
    global: { plugins: [router, pinia], ...opcoesMount.global },
  });
  return { wrapper, router, pinia };
}

/** Monta a aplicação inteira num caminho. */
export function montarApp(caminho, opcoes = {}) {
  return montar(App, { caminho, ...opcoes });
}

/**
 * Resposta JSON da API, para simular o fetch.
 * @param {number} estado
 * @param {unknown} [corpo]
 */
export function respostaApi(estado, corpo) {
  return new Response(corpo === undefined ? null : JSON.stringify(corpo), {
    status: estado,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Erro no formato da API (API.md 1.3). */
export function erroApi(estado, codigo, mensagem = 'Erro.', detalhes) {
  return respostaApi(estado, { erro: { codigo, mensagem, detalhes, idPedido: 'teste' } });
}

/**
 * Simula a API por método e caminho. Cada rota: [método, regex do caminho, resposta], onde a
 * resposta é um Response ou uma função (corpo, url) => Response. Pedidos sem rota → 404.
 * @param {Array<[string, RegExp, Response | ((corpo: any, url: string) => Response)]>} rotas
 * @returns {import('vitest').Mock & { pedidos: Array<{ metodo: string, caminho: string, corpo: any }> }}
 */
export function simularApi(rotas) {
  const pedidos = [];
  const fetchFalso = async (url, opcoes = {}) => {
    const metodo = opcoes.method ?? 'GET';
    const caminho = new URL(url, 'http://localhost').pathname;
    const pesquisa = new URL(url, 'http://localhost').search;
    const corpo = opcoes.body ? JSON.parse(opcoes.body) : undefined;
    pedidos.push({ metodo, caminho, pesquisa, corpo });
    const rota = rotas.find(([m, regex]) => m === metodo && regex.test(caminho));
    if (!rota) return erroApi(404, 'NAO_ENCONTRADO', 'Não existe.');
    const resposta = rota[2];
    return typeof resposta === 'function' ? resposta(corpo, url) : resposta.clone();
  };
  return Object.assign(fetchFalso, { pedidos });
}

/** Sessão de administradora guardada (as guardas confirmam-na com GET /api/auth/eu). */
export const ADMIN = {
  id: 'a1',
  nome: 'Vanuza Admin',
  email: 'admin@exemplo.ao',
  telefone: '+244923000000',
  papel: 'admin',
};
