import { describe, expect, it } from 'vitest';
import CabecalhoPublico from '../src/componentes/layout/CabecalhoPublico.vue';
import Rodape from '../src/componentes/layout/Rodape.vue';
import { useConfiguracoes } from '../src/stores/configuracoes.js';
import { montar } from './montar.js';

describe('CabecalhoPublico', () => {
  it('abre o menu móvel, prende o scroll e fecha com Esc', async () => {
    const { wrapper } = await montar(CabecalhoPublico, { attachTo: document.body });
    const botaoMenu = wrapper.find('[aria-controls="menu-movel"]');
    expect(botaoMenu.attributes('aria-expanded')).toBe('false');

    await botaoMenu.trigger('click');
    const menu = wrapper.find('#menu-movel');
    expect(menu.attributes('role')).toBe('dialog');
    expect(botaoMenu.attributes('aria-expanded')).toBe('true');
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.activeElement.textContent.trim()).toBe('Cursos');

    await menu.trigger('keydown', { key: 'Escape' });
    expect(wrapper.find('#menu-movel').exists()).toBe(false);
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(botaoMenu.element);
    wrapper.unmount();
  });
});

describe('Rodape', () => {
  it('mostra só as redes sociais configuradas', async () => {
    const { wrapper } = await montar(Rodape);
    const configuracoes = useConfiguracoes();
    configuracoes.redes = { instagram: 'https://www.instagram.com/exemplo' };
    await wrapper.vm.$nextTick();

    const redes = wrapper.findAll('a[target="_blank"][aria-label*="da Vanuza Cursos"]');
    expect(redes).toHaveLength(1);
    expect(redes[0].attributes('href')).toBe('https://www.instagram.com/exemplo');
    expect(redes[0].attributes('rel')).toBe('noopener noreferrer');
  });

  it('tem ligações para a privacidade e os termos', async () => {
    const { wrapper } = await montar(Rodape);
    const destinos = wrapper.findAll('a').map((a) => a.attributes('href'));
    expect(destinos).toContain('/privacidade');
    expect(destinos).toContain('/termos');
  });
});
