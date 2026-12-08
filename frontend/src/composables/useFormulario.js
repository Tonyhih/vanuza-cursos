import { computed, nextTick, reactive, ref } from 'vue';
import { mensagemErro } from '../utilitarios/mensagensErro.js';

/**
 * Estado e validação de um formulário (DESIGN.md 7.4):
 * - valida ao sair do campo e ao submeter, nunca enquanto se escreve;
 * - ao submeter com erros, mostra o resumo no topo e põe o foco nele;
 * - erros de validação da API ("detalhes") aparecem junto de cada campo;
 * - os dados escritos nunca se apagam.
 *
 * @param {Record<string, unknown>} valoresIniciais
 * @param {Record<string, (valor: unknown, valores: Record<string, unknown>) => string>} regras
 * @param {{ rotulos?: Record<string, string>, campoApi?: (campo: string) => string }} [opcoes]
 *   rotulos: para o resumo de erros; campoApi: converte o nome de um campo nos "detalhes" da
 *   API (ex.: "redes.facebook") no nome do campo do formulário (ex.: "facebook").
 */
export function useFormulario(
  valoresIniciais,
  regras,
  { rotulos = {}, campoApi = (campo) => campo } = {},
) {
  const valores = reactive({ ...valoresIniciais });
  const erros = reactive({});
  const tocados = reactive({});
  const aEnviar = ref(false);
  /** Erro geral (não associado a um campo), já em linguagem simples. */
  const erroGeral = ref('');
  /** Mostrar o resumo de erros (só depois de uma submissão falhada). */
  const mostrarResumo = ref(false);
  const resumo = ref(null);

  function validarCampo(campo) {
    const regra = regras[campo];
    erros[campo] = regra ? regra(valores[campo], valores) : '';
    return !erros[campo];
  }

  /** Para @blur nos campos. */
  function aoSair(campo) {
    tocados[campo] = true;
    validarCampo(campo);
  }

  const listaErros = computed(() =>
    Object.entries(erros)
      .filter(([, mensagem]) => mensagem)
      .map(([campo, mensagem]) => ({ campo, rotulo: rotulos[campo] ?? campo, mensagem })),
  );

  async function focarResumo() {
    mostrarResumo.value = true;
    await nextTick();
    resumo.value?.focar?.();
  }

  /** Aplica os erros de uma resposta da API (400 com detalhes por campo). */
  function aplicarErroApi(erro) {
    const detalhes = (erro?.detalhes ?? [])
      .map((d) => ({ ...d, campo: d.campo ? campoApi(d.campo) : d.campo }))
      .filter((d) => d.campo && d.campo in valores);
    if (erro?.codigo === 'VALIDACAO' && detalhes.length) {
      for (const { campo, mensagem } of detalhes) erros[campo] = mensagem;
      focarResumo();
    } else {
      erroGeral.value = mensagemErro(erro);
    }
  }

  /**
   * Valida tudo e, se estiver válido, chama `acao`. Erros da API são tratados aqui.
   * @param {() => Promise<void>} acao
   * @param {{ aoErro?: (erro) => boolean }} [opcoes] aoErro devolve true se tratou o erro
   */
  async function submeter(acao, { aoErro } = {}) {
    erroGeral.value = '';
    const validos = Object.keys(regras).map(validarCampo).every(Boolean);
    if (!validos) {
      await focarResumo();
      return;
    }
    mostrarResumo.value = false;
    aEnviar.value = true;
    try {
      await acao();
    } catch (erro) {
      if (!aoErro?.(erro)) aplicarErroApi(erro);
    } finally {
      aEnviar.value = false;
    }
  }

  return {
    valores,
    erros,
    tocados,
    aEnviar,
    erroGeral,
    mostrarResumo,
    resumo,
    listaErros,
    aoSair,
    validarCampo,
    submeter,
    aplicarErroApi,
  };
}
