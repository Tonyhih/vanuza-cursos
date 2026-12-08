import { defineStore } from 'pinia';
import { ref } from 'vue';

export const DURACAO_TOAST_MS = 4000;

/**
 * Toasts de confirmação rápida (DESIGN.md 6.7). Nunca para erros que exijam ação.
 */
export const useNotificacoes = defineStore('notificacoes', () => {
  /** @type {import('vue').Ref<Array<{ id: number, mensagem: string }>>} */
  const toasts = ref([]);
  let proximoId = 1;

  /**
   * @param {string} mensagem
   * @returns {number} id do toast
   */
  function mostrar(mensagem) {
    const id = proximoId++;
    toasts.value.push({ id, mensagem });
    return id;
  }

  /** @param {number} id */
  function fechar(id) {
    toasts.value = toasts.value.filter((toast) => toast.id !== id);
  }

  return { toasts, mostrar, fechar };
});
