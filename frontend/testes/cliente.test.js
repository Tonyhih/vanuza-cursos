import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErroApi, definirFornecedorToken, pedido } from '../src/api/cliente.js';

function respostaJson(estado, corpo, cabecalhos = {}) {
  return new Response(corpo === undefined ? null : JSON.stringify(corpo), {
    status: estado,
    headers: { 'Content-Type': 'application/json', ...cabecalhos },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  definirFornecedorToken(() => null);
});

describe('pedido', () => {
  it('devolve o JSON em caso de sucesso e envia o corpo como JSON', async () => {
    const fetchFalso = vi.fn().mockResolvedValue(respostaJson(201, { dados: { id: '1' } }));
    vi.stubGlobal('fetch', fetchFalso);

    const resultado = await pedido('/api/eu/pedidos', { metodo: 'POST', corpo: { tipo: 'curso' } });

    expect(resultado).toEqual({ dados: { id: '1' } });
    const [, opcoes] = fetchFalso.mock.calls[0];
    expect(opcoes.method).toBe('POST');
    expect(opcoes.headers['Content-Type']).toBe('application/json');
    expect(opcoes.body).toBe(JSON.stringify({ tipo: 'curso' }));
  });

  it('injeta o token da sessão no cabeçalho Authorization', async () => {
    const fetchFalso = vi.fn().mockResolvedValue(respostaJson(200, { dados: {} }));
    vi.stubGlobal('fetch', fetchFalso);
    definirFornecedorToken(() => 'abc.def.ghi');

    await pedido('/api/auth/eu');

    expect(fetchFalso.mock.calls[0][1].headers.Authorization).toBe('Bearer abc.def.ghi');
  });

  it('não envia Authorization sem sessão', async () => {
    const fetchFalso = vi.fn().mockResolvedValue(respostaJson(200, { dados: {} }));
    vi.stubGlobal('fetch', fetchFalso);

    await pedido('/api/publico/cursos');

    expect(fetchFalso.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  it('devolve null em 204', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(pedido('/api/eu/sair-todas', { metodo: 'POST' })).resolves.toBeNull();
  });

  it('converte o erro da API em ErroApi com código, detalhes e idPedido', async () => {
    const corpo = {
      erro: {
        codigo: 'SESSAO_ESGOTADA',
        mensagem: 'Esta sessão está esgotada.',
        detalhes: [],
        idPedido: 'id-123',
      },
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respostaJson(409, corpo)));

    const erro = await pedido('/api/eu/pedidos', { metodo: 'POST', corpo: {} }).catch((e) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro.estado).toBe(409);
    expect(erro.codigo).toBe('SESSAO_ESGOTADA');
    expect(erro.message).toBe('Esta sessão está esgotada.');
    expect(erro.idPedido).toBe('id-123');
  });

  it('usa uma mensagem genérica quando o erro não vem no formato da API', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>', { status: 502 })));

    const erro = await pedido('/api/saude').catch((e) => e);

    expect(erro.estado).toBe(502);
    expect(erro.codigo).toBe('ERRO_DESCONHECIDO');
  });

  it('converte falhas de rede em estado 0 (SEM_LIGACAO)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const erro = await pedido('/api/saude').catch((e) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro.estado).toBe(0);
    expect(erro.codigo).toBe('SEM_LIGACAO');
  });

  it('converte o tempo esgotado em estado 0 (TEMPO_ESGOTADO)', async () => {
    const erroTempo = new DOMException('Tempo esgotado', 'TimeoutError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(erroTempo));

    const erro = await pedido('/api/saude', { tempoLimite: 10 }).catch((e) => e);

    expect(erro.estado).toBe(0);
    expect(erro.codigo).toBe('TEMPO_ESGOTADO');
  });
});
