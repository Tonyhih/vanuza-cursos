import { z } from 'zod';

export const LIMITE_POR_OMISSAO = 20;
export const LIMITE_MAXIMO = 50;

/**
 * Campos de paginação para os esquemas de query (API.md 1.2).
 * Uso: z.strictObject({ ...camposPaginacao, estado: … })
 */
export const camposPaginacao = {
  pagina: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(1).max(LIMITE_MAXIMO).default(LIMITE_POR_OMISSAO),
};

/**
 * @param {{ pagina: number, limite: number }} pedido
 * @returns {number} documentos a saltar
 */
export function saltar({ pagina, limite }) {
  return (pagina - 1) * limite;
}

/**
 * Bloco "paginacao" das respostas de lista.
 * @param {{ pagina: number, limite: number }} pedido
 * @param {number} total
 */
export function blocoPaginacao({ pagina, limite }, total) {
  return { pagina, limite, total, totalPaginas: Math.ceil(total / limite) };
}
