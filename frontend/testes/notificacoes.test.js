import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import Toasts from '../src/componentes/base/Toasts.vue';
import { DURACAO_TOAST_MS, useNotificacoes } from '../src/stores/notificacoes.js';

describe('notificacoes', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setActivePinia(createPinia());
  });

  afterEach(() => vi.useRealTimers());

  it('mostrar() acrescenta um toast e fechar() remove-o', () => {
    const notificacoes = useNotificacoes();
    const id = notificacoes.mostrar('Guardado');
    expect(notificacoes.toasts).toEqual([{ id, mensagem: 'Guardado' }]);
    notificacoes.fechar(id);
    expect(notificacoes.toasts).toEqual([]);
  });

  it('o toast desaparece sozinho ao fim de 4 s', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const wrapper = mount(Toasts, { global: { plugins: [pinia] } });
    const notificacoes = useNotificacoes();

    notificacoes.mostrar('Aula marcada como concluída');
    await nextTick();
    expect(wrapper.text()).toContain('Aula marcada como concluída');
    expect(wrapper.find('[aria-live="polite"]').exists()).toBe(true);

    vi.advanceTimersByTime(DURACAO_TOAST_MS - 1);
    expect(notificacoes.toasts).toHaveLength(1);
    vi.advanceTimersByTime(1);
    await nextTick();
    expect(notificacoes.toasts).toHaveLength(0);
  });
});
