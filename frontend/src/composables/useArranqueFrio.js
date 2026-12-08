import { readonly, ref } from 'vue';
import { pedido } from '../api/cliente.js';

/** Depois deste tempo sem resposta, mostra-se o aviso "A preparar a plataforma…" (DESIGN 8.2). */
export const LIMIAR_AVISO_MS = 3_000;
/** Tempo máximo para a API do Render acordar. */
export const LIMITE_ARRANQUE_MS = 90_000;

/**
 * @typedef {'inativo' | 'a-verificar' | 'a-acordar' | 'disponivel' | 'indisponivel'} EstadoApi
 */

/** Estado partilhado por toda a aplicação. */
const estado = ref(/** @type {EstadoApi} */ ('inativo'));
/** @type {Promise<void> | null} */
let verificacaoEmCurso = null;

/**
 * Verifica se a API responde (GET /api/saude). Chamadas simultâneas partilham o mesmo pedido.
 * @returns {Promise<void>}
 */
function verificar() {
  if (verificacaoEmCurso) return verificacaoEmCurso;

  estado.value = 'a-verificar';
  const aviso = setTimeout(() => {
    if (estado.value === 'a-verificar') estado.value = 'a-acordar';
  }, LIMIAR_AVISO_MS);

  verificacaoEmCurso = pedido('/api/saude', { tempoLimite: LIMITE_ARRANQUE_MS })
    .then(() => {
      estado.value = 'disponivel';
    })
    .catch(() => {
      estado.value = 'indisponivel';
    })
    .finally(() => {
      clearTimeout(aviso);
      verificacaoEmCurso = null;
    });

  return verificacaoEmCurso;
}

/**
 * Deteção do arranque a frio da API (ARCHITECTURE 4.4, DESIGN 8.2).
 */
export function useArranqueFrio() {
  return { estado: readonly(estado), verificar };
}

/** Só para testes: repõe o estado inicial. */
export function reiniciarArranqueFrio() {
  estado.value = 'inativo';
  verificacaoEmCurso = null;
}
