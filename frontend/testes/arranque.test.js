import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LIMIAR_AVISO_MS,
  reiniciarArranqueFrio,
  useArranqueFrio,
} from '../src/composables/useArranqueFrio.js';

function respostaSaude() {
  return new Response(JSON.stringify({ dados: { estado: 'ok' } }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('useArranqueFrio', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    reiniciarArranqueFrio();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('resposta rápida: passa a "disponivel" sem mostrar o aviso', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respostaSaude()));
    const { estado, verificar } = useArranqueFrio();
    await verificar();
    expect(estado.value).toBe('disponivel');
  });

  it('resposta lenta: passa a "a-acordar" ao fim de 3 s e depois a "disponivel"', async () => {
    let responder;
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise((resolver) => (responder = resolver))),
    );
    const { estado, verificar } = useArranqueFrio();
    const verificacao = verificar();
    expect(estado.value).toBe('a-verificar');

    vi.advanceTimersByTime(LIMIAR_AVISO_MS);
    expect(estado.value).toBe('a-acordar');

    responder(respostaSaude());
    await verificacao;
    expect(estado.value).toBe('disponivel');
  });

  it('chamadas simultâneas partilham o mesmo pedido', async () => {
    const fetchFalso = vi.fn().mockResolvedValue(respostaSaude());
    vi.stubGlobal('fetch', fetchFalso);
    const { verificar } = useArranqueFrio();
    await Promise.all([verificar(), verificar()]);
    expect(fetchFalso).toHaveBeenCalledTimes(1);
  });

  it('falha de rede: passa a "indisponivel"', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const { estado, verificar } = useArranqueFrio();
    await verificar();
    expect(estado.value).toBe('indisponivel');
  });
});
