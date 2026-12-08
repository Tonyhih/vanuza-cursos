/** Rotas públicas (API.md 5). */
import { pedido } from './cliente.js';

/** @returns {Promise<{ whatsapp: string | null, mensagemWhatsapp: string, contactos: object, redes: object, sobre: object }>} */
export async function obterConfiguracoes() {
  return (await pedido('/api/publico/configuracoes')).dados;
}

/** Cursos publicados, configurações públicas e workshops (API.md 5). */
export async function obterCatalogo() {
  return (await pedido('/api/publico/catalogo')).dados;
}

/** CursoDetalhe: `idVideo` só nas aulas gratuitas. */
export async function obterCurso(slug) {
  return (await pedido(`/api/publico/cursos/${encodeURIComponent(slug)}`)).dados;
}
