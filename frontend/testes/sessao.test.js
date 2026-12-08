import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { CHAVE_SESSAO, useSessao } from '../src/stores/sessao.js';
import { decidirAcesso, tratarSessaoExpirada } from '../src/router/guardas.js';
import { regressoSeguro } from '../src/utilitarios/regresso.js';
import {
  definirFornecedorToken,
  definirTratadorSessaoExpirada,
  pedido,
} from '../src/api/cliente.js';
import { erroApi, respostaApi } from './montar.js';

const ALUNA = { id: '1', nome: 'Maria João', email: 'maria@exemplo.ao', papel: 'aluno' };
const ADMIN = { ...ALUNA, id: '2', nome: 'Vanuza', papel: 'admin' };

function guardarSessao(utilizador = ALUNA, token = 'token.guardado') {
  localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token, utilizador }));
}

beforeEach(() => {
  localStorage.clear();
  setActivePinia(createPinia());
});

afterEach(() => {
  vi.unstubAllGlobals();
  definirFornecedorToken(() => null);
  definirTratadorSessaoExpirada(() => {});
});

describe('regressoSeguro', () => {
  it('aceita caminhos internos', () => {
    expect(regressoSeguro('/conta/perfil')).toBe('/conta/perfil');
    expect(regressoSeguro('/cursos/maquilhagem?x=1')).toBe('/cursos/maquilhagem?x=1');
  });

  it('recusa endereços externos e valores estranhos', () => {
    for (const valor of ['//mal.com', 'https://mal.com', '/\\mal.com', 'conta', '', null, ['/a']]) {
      expect(regressoSeguro(valor)).toBeNull();
    }
  });
});

describe('decidirAcesso', () => {
  const rota = (meta, extra = {}) => ({ meta, fullPath: '/conta/perfil', query: {}, ...extra });
  const visitante = { autenticado: false, eAdmin: false };
  const aluna = { autenticado: true, eAdmin: false };
  const admin = { autenticado: true, eAdmin: true };

  it('páginas públicas ficam abertas a todos', () => {
    expect(decidirAcesso(rota({}), visitante)).toBe(true);
  });

  it('sem sessão, leva para /entrar com o regresso', () => {
    expect(decidirAcesso(rota({ requerSessao: true }), visitante)).toEqual({
      name: 'entrar',
      query: { regresso: '/conta/perfil' },
    });
    expect(decidirAcesso(rota({ requerAdmin: true }), visitante).name).toBe('entrar');
  });

  it('a área de administração é só para a administradora', () => {
    expect(decidirAcesso(rota({ requerAdmin: true }), aluna)).toEqual({ name: 'conta-cursos' });
    expect(decidirAcesso(rota({ requerAdmin: true }), admin)).toBe(true);
  });

  it('com sessão, /entrar leva à área própria ou ao regresso', () => {
    expect(decidirAcesso(rota({ apenasVisitantes: true }), aluna)).toEqual({
      name: 'conta-cursos',
    });
    expect(decidirAcesso(rota({ apenasVisitantes: true }), admin)).toEqual({ name: 'admin' });
    const comRegresso = rota({ apenasVisitantes: true }, { query: { regresso: '/conta/pedidos' } });
    expect(decidirAcesso(comRegresso, aluna)).toBe('/conta/pedidos');
    expect(decidirAcesso(rota({ apenasVisitantes: true }), visitante)).toBe(true);
  });
});

describe('store de sessão', () => {
  it('entrar guarda o token e o utilizador no localStorage', async () => {
    const fetchFalso = vi
      .fn()
      .mockResolvedValue(respostaApi(200, { dados: { token: 'novo.token', utilizador: ALUNA } }));
    vi.stubGlobal('fetch', fetchFalso);
    const sessao = useSessao();

    await sessao.entrar({ email: ALUNA.email, palavraPasse: 'segredo123' });

    expect(sessao.autenticado).toBe(true);
    expect(sessao.primeiroNome).toBe('Maria');
    expect(JSON.parse(localStorage.getItem(CHAVE_SESSAO))).toEqual({
      token: 'novo.token',
      utilizador: ALUNA,
    });
  });

  it('reconhece a administradora pela sessão guardada', () => {
    guardarSessao(ADMIN);
    const sessao = useSessao();
    expect(sessao.eAdmin).toBe(true);
    expect(sessao.primeiroNome).toBe('Vanuza');
  });

  it('sair apaga a sessão guardada', () => {
    guardarSessao();
    const sessao = useSessao();
    expect(sessao.autenticado).toBe(true);
    sessao.sair();
    expect(sessao.autenticado).toBe(false);
    expect(localStorage.getItem(CHAVE_SESSAO)).toBeNull();
  });

  it('iniciar confirma a sessão com a API e envia o token', async () => {
    guardarSessao();
    const atualizado = { ...ALUNA, nome: 'Maria J. Santos' };
    const fetchFalso = vi.fn().mockResolvedValue(respostaApi(200, { dados: atualizado }));
    vi.stubGlobal('fetch', fetchFalso);
    const sessao = useSessao();

    await Promise.all([sessao.iniciar(), sessao.iniciar()]);

    expect(fetchFalso).toHaveBeenCalledTimes(1);
    expect(fetchFalso.mock.calls[0][1].headers.Authorization).toBe('Bearer token.guardado');
    expect(sessao.utilizador.nome).toBe('Maria J. Santos');
    expect(sessao.iniciada).toBe(true);
  });

  it('iniciar com 401 esquece a sessão', async () => {
    guardarSessao();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(erroApi(401, 'NAO_AUTENTICADO')));
    const sessao = useSessao();
    await sessao.iniciar();
    expect(sessao.autenticado).toBe(false);
    expect(localStorage.getItem(CHAVE_SESSAO)).toBeNull();
    // Ao abrir uma página com sessão, explica porque tem de entrar de novo.
    expect(sessao.expirou).toBe(true);
    expect(
      decidirAcesso({ fullPath: '/conta', meta: { requerSessao: true }, query: {} }, sessao),
    ).toEqual({ name: 'entrar', query: { regresso: '/conta', motivo: 'sessao-expirada' } });
  });

  it('sem sessão guardada, /entrar não mostra a mensagem de sessão terminada', async () => {
    const sessao = useSessao();
    await sessao.iniciar();
    expect(sessao.expirou).toBe(false);
  });

  it('iniciar sem ligação mantém a sessão guardada', async () => {
    guardarSessao();
    const sessao = useSessao();
    await sessao.iniciar();
    expect(sessao.autenticado).toBe(true);
    expect(sessao.iniciada).toBe(true);
  });
});

describe('sessão expirada', () => {
  it('o cliente avisa só num 401 NAO_AUTENTICADO de um pedido com token', async () => {
    const tratador = vi.fn();
    definirTratadorSessaoExpirada(tratador);

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(erroApi(401, 'NAO_AUTENTICADO')));
    await expect(pedido('/api/auth/eu')).rejects.toMatchObject({ estado: 401 });
    expect(tratador).not.toHaveBeenCalled();

    definirFornecedorToken(() => 'token');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(erroApi(401, 'CREDENCIAIS_INVALIDAS')));
    await expect(pedido('/api/eu/palavra-passe', { metodo: 'PUT' })).rejects.toThrow();
    expect(tratador).not.toHaveBeenCalled();

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(erroApi(401, 'NAO_AUTENTICADO')));
    await expect(pedido('/api/auth/eu')).rejects.toThrow();
    expect(tratador).toHaveBeenCalledTimes(1);
  });

  it('numa página com sessão, limpa e leva para /entrar com o motivo', () => {
    const sessao = { limpar: vi.fn() };
    const router = {
      currentRoute: { value: { meta: { requerSessao: true }, fullPath: '/conta/pedidos' } },
      push: vi.fn(),
    };
    tratarSessaoExpirada(router, sessao);
    expect(sessao.limpar).toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith({
      name: 'entrar',
      query: { regresso: '/conta/pedidos', motivo: 'sessao-expirada' },
    });
  });

  it('numa página pública, só limpa a sessão', () => {
    const sessao = { limpar: vi.fn() };
    const router = { currentRoute: { value: { meta: {}, fullPath: '/' } }, push: vi.fn() };
    tratarSessaoExpirada(router, sessao);
    expect(sessao.limpar).toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });
});
