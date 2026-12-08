import { ref, toValue, watch } from 'vue';
import { useRouter } from 'vue-router';
import { criarPedidoCurso, obterEstadoCurso } from '../api/pedidos.js';
import { useSessao } from '../stores/sessao.js';

/**
 * Estado do botão da página do curso (DESIGN 12.3): "Inscrever-me", "Pagamento em
 * confirmação" ou "Continuar curso", e a criação do pedido.
 * @param {import('vue').MaybeRefOrGetter<{ id: string, slug: string } | null>} curso
 */
export function useInscricaoCurso(curso) {
  const sessao = useSessao();
  const router = useRouter();
  /** @type {import('vue').Ref<{ temAcesso: boolean, pedidoPendente: { referencia: string, valorKz: number } | null } | null>} */
  const estado = ref(null);
  const aInscrever = ref(false);
  const erro = ref(null);

  async function carregarEstado() {
    const atual = toValue(curso);
    erro.value = null;
    if (!sessao.autenticado || !atual?.slug) {
      estado.value = null;
      return;
    }
    try {
      estado.value = await obterEstadoCurso(atual.slug);
    } catch {
      // Sem estado o botão continua a ser "Inscrever-me"; a API decide ao criar.
      estado.value = null;
    }
  }

  function irParaPedido(referencia) {
    const { slug } = toValue(curso);
    return router.push({ name: 'pedido-criado', params: { slug }, query: { referencia } });
  }

  /** Cria o pedido (o preço é decidido pela API) e mostra-o. Um segundo toque mostra o mesmo. */
  async function inscrever() {
    const atual = toValue(curso);
    if (!atual || aInscrever.value) return;
    aInscrever.value = true;
    erro.value = null;
    try {
      const pedido = await criarPedidoCurso(atual.id);
      await irParaPedido(pedido.referencia);
    } catch (falha) {
      const referencia = falha?.detalhes?.[0]?.referencia;
      if (falha?.codigo === 'PEDIDO_PENDENTE_EXISTE' && referencia) {
        await irParaPedido(referencia);
      } else if (falha?.codigo === 'JA_TEM_ACESSO') {
        estado.value = { temAcesso: true, pedidoPendente: null };
      } else {
        erro.value = falha;
      }
    } finally {
      aInscrever.value = false;
    }
  }

  watch(() => [sessao.autenticado, toValue(curso)?.slug], carregarEstado, { immediate: true });

  return { estado, aInscrever, erro, inscrever, carregarEstado };
}
