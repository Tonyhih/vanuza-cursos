/**
 * Cliente HTTP único da aplicação (ARCHITECTURE 4.4).
 * Nenhum componente chama fetch diretamente: usa os módulos de src/api/, que usam este cliente.
 */

export const TEMPO_LIMITE_PADRAO_MS = 15_000;

/** Erro de qualquer chamada à API, com o formato do API.md 1.3. */
export class ErroApi extends Error {
  /**
   * @param {object} dados
   * @param {number} dados.estado Código HTTP (0 = sem ligação ou tempo esgotado)
   * @param {string} dados.codigo Código de erro da API (ex.: "SESSAO_ESGOTADA")
   * @param {string} dados.mensagem Mensagem pronta a mostrar
   * @param {Array<object>} [dados.detalhes]
   * @param {string} [dados.idPedido]
   */
  constructor({ estado, codigo, mensagem, detalhes = [], idPedido }) {
    super(mensagem);
    this.name = 'ErroApi';
    this.estado = estado;
    this.codigo = codigo;
    this.detalhes = detalhes;
    this.idPedido = idPedido;
  }
}

/** @type {() => (string | null)} */
let fornecedorToken = () => null;

/**
 * Define a função que devolve o token da sessão atual (ligada pela store de sessão em F4).
 * @param {() => (string | null)} fornecedor
 */
export function definirFornecedorToken(fornecedor) {
  fornecedorToken = fornecedor;
}

/** @type {(erro: ErroApi) => void} */
let tratadorSessaoExpirada = () => {};

/**
 * Chamado quando a API responde 401 NAO_AUTENTICADO a um pedido feito com sessão
 * (token expirado ou revogado). A store de sessão limpa a sessão e leva para /entrar.
 * Um 401 CREDENCIAIS_INVALIDAS (palavra-passe errada) não termina a sessão.
 * @param {(erro: ErroApi) => void} tratador
 */
export function definirTratadorSessaoExpirada(tratador) {
  tratadorSessaoExpirada = tratador;
}

function urlBase() {
  return (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
}

/**
 * Faz um pedido à API e devolve o corpo JSON (ou null em 204).
 * @param {string} caminho Caminho começado por "/api/…"
 * @param {object} [opcoes]
 * @param {'GET'|'POST'|'PUT'|'PATCH'|'DELETE'} [opcoes.metodo]
 * @param {unknown} [opcoes.corpo] Objeto a enviar como JSON
 * @param {number} [opcoes.tempoLimite] Em milissegundos
 * @param {'json'|'blob'} [opcoes.resposta] Tipo de resposta esperado
 * @returns {Promise<any>}
 * @throws {ErroApi}
 */
export async function pedido(
  caminho,
  {
    metodo = 'GET',
    corpo,
    tempoLimite = TEMPO_LIMITE_PADRAO_MS,
    resposta: tipoResposta = 'json',
  } = {},
) {
  const cabecalhos = { Accept: tipoResposta === 'json' ? 'application/json' : '*/*' };
  if (corpo !== undefined) {
    cabecalhos['Content-Type'] = 'application/json';
  }
  const token = fornecedorToken();
  if (token) {
    cabecalhos.Authorization = `Bearer ${token}`;
  }

  let resposta;
  try {
    resposta = await fetch(`${urlBase()}${caminho}`, {
      method: metodo,
      headers: cabecalhos,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      signal: AbortSignal.timeout(tempoLimite),
    });
  } catch (erro) {
    const esgotou = erro?.name === 'TimeoutError';
    throw new ErroApi({
      estado: 0,
      codigo: esgotou ? 'TEMPO_ESGOTADO' : 'SEM_LIGACAO',
      mensagem: esgotou
        ? 'O servidor demorou demasiado a responder. Tente de novo.'
        : 'Não foi possível ligar ao servidor. Verifique a sua ligação à internet.',
    });
  }

  const idPedido = resposta.headers.get('X-Id-Pedido') ?? undefined;

  if (!resposta.ok) {
    const corpoErro = await lerJson(resposta);
    const erro = corpoErro?.erro;
    const erroApi = new ErroApi({
      estado: resposta.status,
      codigo: erro?.codigo ?? 'ERRO_DESCONHECIDO',
      mensagem: erro?.mensagem ?? 'Ocorreu um erro inesperado. Tente de novo.',
      detalhes: erro?.detalhes ?? [],
      idPedido: erro?.idPedido ?? idPedido,
    });
    if (token && erroApi.estado === 401 && erroApi.codigo === 'NAO_AUTENTICADO') {
      tratadorSessaoExpirada(erroApi);
    }
    throw erroApi;
  }

  if (resposta.status === 204) {
    return null;
  }
  if (tipoResposta === 'blob') {
    return resposta.blob();
  }
  return lerJson(resposta);
}

/** @param {Response} resposta */
async function lerJson(resposta) {
  try {
    return await resposta.json();
  } catch {
    // Corpo vazio ou não JSON: quem chama trata a ausência de dados.
    return null;
  }
}
