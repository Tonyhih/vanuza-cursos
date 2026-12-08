/** Rotas da administração (API.md 7). Devolvem só os "dados" da resposta. */
import { pedido } from './cliente.js';

// --- Painel ---
/** { pedidosPendentes, alunos, inscricoesAtivas, receitaMesKz, pendentesMaisAntigos } (API.md 7) */
export async function obterPainel() {
  return (await pedido('/api/admin/painel')).dados;
}

// --- Configurações ---
export async function obterConfiguracoesAdmin() {
  return (await pedido('/api/admin/configuracoes')).dados;
}

export async function guardarConfiguracoes(dados) {
  return (await pedido('/api/admin/configuracoes', { metodo: 'PUT', corpo: dados })).dados;
}

// --- Cursos ---
/** @param {{ estado?: string }} [filtro] */
export async function listarCursos({ estado } = {}) {
  const consulta = estado ? `?estado=${encodeURIComponent(estado)}` : '';
  return (await pedido(`/api/admin/cursos${consulta}`)).dados;
}

export async function obterCurso(id) {
  return (await pedido(`/api/admin/cursos/${encodeURIComponent(id)}`)).dados;
}

export async function criarCurso(dados) {
  return (await pedido('/api/admin/cursos', { metodo: 'POST', corpo: dados })).dados;
}

export async function guardarCurso(id, dados) {
  return (
    await pedido(`/api/admin/cursos/${encodeURIComponent(id)}`, { metodo: 'PUT', corpo: dados })
  ).dados;
}

/** @param {string} id @param {'rascunho' | 'publicado' | 'arquivado'} estado @param {number} versao */
export async function mudarEstadoCurso(id, estado, versao) {
  return (
    await pedido(`/api/admin/cursos/${encodeURIComponent(id)}/estado`, {
      metodo: 'PATCH',
      corpo: { estado, versao },
    })
  ).dados;
}

export async function apagarCurso(id) {
  await pedido(`/api/admin/cursos/${encodeURIComponent(id)}`, { metodo: 'DELETE' });
}

/** @returns {Promise<{ idVideo: string, titulo?: string, miniaturaUrl: string, verificado: boolean, aviso?: string }>} */
export async function validarYoutube(url) {
  return (await pedido('/api/admin/youtube/validar', { metodo: 'POST', corpo: { url } })).dados;
}

// --- Workshops ---
const caminhoWorkshop = (id) => `/api/admin/workshops/${encodeURIComponent(id)}`;

/** @param {{ estado?: string }} [filtro] */
export async function listarWorkshopsAdmin({ estado } = {}) {
  const consulta = estado ? `?estado=${encodeURIComponent(estado)}` : '';
  return (await pedido(`/api/admin/workshops${consulta}`)).dados;
}

export async function obterWorkshopAdmin(id) {
  return (await pedido(caminhoWorkshop(id))).dados;
}

export async function criarWorkshop(dados) {
  return (await pedido('/api/admin/workshops', { metodo: 'POST', corpo: dados })).dados;
}

export async function guardarWorkshop(id, dados) {
  return (await pedido(caminhoWorkshop(id), { metodo: 'PUT', corpo: dados })).dados;
}

/** @param {string} id @param {'rascunho' | 'publicado' | 'encerrado'} estado @param {number} versao */
export async function mudarEstadoWorkshop(id, estado, versao) {
  return (
    await pedido(`${caminhoWorkshop(id)}/estado`, { metodo: 'PATCH', corpo: { estado, versao } })
  ).dados;
}

/** @returns {Promise<{ workshop: object, pedidosCancelados: number }>} */
export async function cancelarWorkshop(id, motivo) {
  return (
    await pedido(`${caminhoWorkshop(id)}/cancelar`, {
      metodo: 'POST',
      corpo: { motivo: motivo.trim() },
    })
  ).dados;
}

/** @param {string} id @param {{ sessaoId?: string, estado?: string }} [filtro] */
export async function listarInscritos(id, { sessaoId, estado } = {}) {
  const pesquisa = new URLSearchParams();
  if (sessaoId) pesquisa.set('sessaoId', sessaoId);
  if (estado) pesquisa.set('estado', estado);
  const consulta = pesquisa.size ? `?${pesquisa}` : '';
  return (await pedido(`${caminhoWorkshop(id)}/inscritos${consulta}`)).dados;
}

export async function apagarWorkshop(id) {
  await pedido(caminhoWorkshop(id), { metodo: 'DELETE' });
}

// Pedidos (API.md 7) -------------------------------------------------------------------------

const caminhoPedido = (referencia) => `/api/admin/pedidos/${encodeURIComponent(referencia)}`;

/** @returns {Promise<{ dados: object[], paginacao: object }>} */
export async function listarPedidosAdmin({ estado, q, pagina = 1 } = {}) {
  const pesquisa = new URLSearchParams({ pagina: String(pagina) });
  if (estado) pesquisa.set('estado', estado);
  if (q?.trim()) pesquisa.set('q', q.trim());
  return pedido(`/api/admin/pedidos?${pesquisa}`);
}

export async function confirmarPedidoAdmin(referencia, { formaPagamento, notaInterna }) {
  const corpo = {
    formaPagamento,
    ...(notaInterna?.trim() ? { notaInterna: notaInterna.trim() } : {}),
  };
  return (await pedido(`${caminhoPedido(referencia)}/confirmar`, { metodo: 'POST', corpo })).dados;
}

export async function rejeitarPedidoAdmin(referencia, motivo) {
  return (
    await pedido(`${caminhoPedido(referencia)}/rejeitar`, {
      metodo: 'POST',
      corpo: { motivo: motivo.trim() },
    })
  ).dados;
}

export async function cancelarPedidoAdmin(referencia, motivo) {
  const corpo = motivo?.trim() ? { motivo: motivo.trim() } : {};
  return (await pedido(`${caminhoPedido(referencia)}/cancelar`, { metodo: 'POST', corpo })).dados;
}

// Alunos e acessos (API.md 7) -----------------------------------------------------------------

const caminhoAluno = (id) => `/api/admin/alunos/${encodeURIComponent(id)}`;

/** @returns {Promise<{ dados: object[], paginacao: object }>} */
export async function listarAlunos({ q, pagina = 1 } = {}) {
  const pesquisa = new URLSearchParams({ pagina: String(pagina) });
  if (q?.trim()) pesquisa.set('q', q.trim());
  return pedido(`/api/admin/alunos?${pesquisa}`);
}

export async function obterAluno(id) {
  return (await pedido(caminhoAluno(id))).dados;
}

export async function mudarAtivoAluno(id, ativo) {
  return (await pedido(caminhoAluno(id), { metodo: 'PATCH', corpo: { ativo } })).dados;
}

export async function concederAcesso(id, cursoId) {
  return (await pedido(`${caminhoAluno(id)}/acessos`, { metodo: 'POST', corpo: { cursoId } }))
    .dados;
}

export async function retirarAcesso(id, cursoId, motivo) {
  const caminho = `${caminhoAluno(id)}/acessos/${encodeURIComponent(cursoId)}/retirar`;
  return (await pedido(caminho, { metodo: 'POST', corpo: { motivo: motivo.trim() } })).dados;
}

// Certificados (API.md 7) --------------------------------------------------------------------

/** @returns {Promise<{ dados: object[], paginacao: object }>} CertificadoAdmin paginado */
export async function pesquisarCertificados({ q, pagina = 1 } = {}) {
  const pesquisa = new URLSearchParams({ pagina: String(pagina) });
  if (q?.trim()) pesquisa.set('q', q.trim());
  return pedido(`/api/admin/certificados?${pesquisa}`);
}

export async function revogarCertificado(codigo, motivo) {
  return (
    await pedido(`/api/admin/certificados/${encodeURIComponent(codigo)}/revogar`, {
      metodo: 'POST',
      corpo: { motivo: motivo.trim() },
    })
  ).dados;
}
