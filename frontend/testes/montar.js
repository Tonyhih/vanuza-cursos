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
