/** Pedidos e estado de acesso do próprio aluno (API.md 6). */
import { pedido } from './cliente.js';

const caminhoPedido = (referencia) => `/api/eu/pedidos/${encodeURIComponent(referencia)}`;

/** Cria um pedido de curso. O preço é decidido pela API. */
export async function criarPedidoCurso(cursoId) {
  return (await pedido('/api/eu/pedidos', { metodo: 'POST', corpo: { tipo: 'curso', cursoId } }))
    .dados;
}

/**
 * Pede um lugar numa sessão de workshop. O preço é decidido pela API; o pedido pendente não
 * reserva a vaga.
 * @param {{ workshopId: string, sessaoId: string, participante: { nome: string, idade?: number } }} dados
 */
export async function criarPedidoWorkshop({ workshopId, sessaoId, participante }) {
  return (
    await pedido('/api/eu/pedidos', {
      metodo: 'POST',
      corpo: { tipo: 'workshop', workshopId, sessaoId, participante },
    })
  ).dados;
}

/** @returns {Promise<{ dados: object[], paginacao: object }>} */
export async function listarPedidos({ pagina = 1, tipo } = {}) {
  const pesquisa = new URLSearchParams({ pagina: String(pagina) });
  if (tipo) pesquisa.set('tipo', tipo);
  return pedido(`/api/eu/pedidos?${pesquisa}`);
}

export async function obterPedido(referencia) {
  return (await pedido(caminhoPedido(referencia))).dados;
}

export async function cancelarPedido(referencia) {
  return (await pedido(`${caminhoPedido(referencia)}/cancelar`, { metodo: 'POST' })).dados;
}

/** { temAcesso, pedidoPendente: { referencia, valorKz } | null } */
export async function obterEstadoCurso(slug) {
  return (await pedido(`/api/eu/cursos/${encodeURIComponent(slug)}/estado`)).dados;
}
