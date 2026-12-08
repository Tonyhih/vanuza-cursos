/** Rotas da administração (API.md 7). Devolvem só os "dados" da resposta. */
import { pedido } from './cliente.js';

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
