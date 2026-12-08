import { mount } from '@vue/test-utils';
import { createMemoryHistory } from 'vue-router';
import { createPinia, setActivePinia } from 'pinia';
import { criarRouter } from '../src/router/index.js';

/**
 * Monta um componente com router (em memória) e Pinia, como na aplicação real.
 * @param {import('vue').Component} componente
 * @param {object} [opcoes] opções do mount (props, slots, attachTo…)
 */
export async function montar(componente, opcoes = {}) {
  const router = criarRouter(createMemoryHistory());
  router.push(opcoes.caminho ?? '/');
  await router.isReady();
  const pinia = createPinia();
  setActivePinia(pinia);
  const wrapper = mount(componente, {
    ...opcoes,
    global: { plugins: [router, pinia], ...opcoes.global },
  });
  return { wrapper, router, pinia };
}
