import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { createMemoryHistory } from 'vue-router';
import { createPinia } from 'pinia';
import App from '../src/App.vue';
import { criarRouter } from '../src/router/index.js';

async function montarEm(caminho) {
  const router = criarRouter(createMemoryHistory());
  router.push(caminho);
  await router.isReady();
  const wrapper = mount(App, { global: { plugins: [router, createPinia()] } });
  return { wrapper, router };
}

describe('App', () => {
  it('mostra a página inicial com o link "Saltar para o conteúdo"', async () => {
    const { wrapper } = await montarEm('/');
    expect(wrapper.find('a.saltar-conteudo').attributes('href')).toBe('#conteudo');
    expect(wrapper.find('h1').text()).toBe('A arte de se apresentar');
    expect(document.title).toBe('Vanuza Cursos');
  });

  it('a página inicial tem as secções ligadas pelo menu', async () => {
    const { wrapper } = await montarEm('/');
    for (const id of ['workshops', 'cursos', 'sobre', 'contactos']) {
      expect(wrapper.find(`#${id}`).exists()).toBe(true);
    }
  });

  it('mostra os termos e a privacidade', async () => {
    let { wrapper } = await montarEm('/termos');
    expect(wrapper.find('h1').text()).toBe('Termos de utilização');
    ({ wrapper } = await montarEm('/privacidade'));
    expect(wrapper.find('h1').text()).toBe('Política de privacidade');
    expect(document.title).toBe('Política de privacidade | Vanuza Cursos');
  });

  it('mostra a página 404 numa rota inexistente', async () => {
    const { wrapper } = await montarEm('/nao/existe');
    expect(wrapper.find('h1').text()).toBe('Esta página não existe.');
    expect(document.title).toBe('Página não encontrada | Vanuza Cursos');
  });
});
