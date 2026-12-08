/** Rotas públicas (API.md 5). */
import { pedido } from './cliente.js';

/** @returns {Promise<{ whatsapp: string | null, mensagemWhatsapp: string, contactos: object, redes: object, sobre: object }>} */
export async function obterConfiguracoes() {
  return (await pedido('/api/publico/configuracoes')).dados;
}
