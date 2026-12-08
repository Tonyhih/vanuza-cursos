import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { obterCatalogo } from '../api/publico.js';
import { useConfiguracoes } from './configuracoes.js';

/** Última versão recebida, para a landing não esperar pela API (ARCHITECTURE 4.4). */
export const CHAVE_CATALOGO = 'vanuza-cursos.catalogo';

/** Gerado na build por scripts/gerar-paginas-partilha.js; localmente não existe e é ignorado. */
const URL_ESTATICO = `${import.meta.env.BASE_URL}catalogo.json`;

function lerGuardado() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CHAVE_CATALOGO) ?? 'null');
    return Array.isArray(guardado?.cursos) ? guardado : null;
  } catch {
    return null;
  }
}

/** catalogo.json da build, se existir e for válido; nunca falha. */
async function lerEstatico() {
  try {
    const resposta = await fetch(URL_ESTATICO, { headers: { Accept: 'application/json' } });
    if (!resposta.ok) return null;
    const dados = await resposta.json();
    return Array.isArray(dados?.cursos) ? dados : null;
  } catch {
    return null;
  }
}

/**
 * Catálogo público com *stale-while-revalidate*: mostra logo a última versão conhecida
 * (localStorage, ou o catalogo.json da build) e substitui-a pela resposta da API.
 */
export const useCatalogo = defineStore('catalogo', () => {
  const guardado = lerGuardado();
  const cursos = ref(guardado?.cursos ?? []);
  const workshops = ref(guardado?.workshops ?? []);
  const geradoEm = ref(guardado?.geradoEm ?? null);
  /** Há dados para mostrar (mesmo que antigos)? */
  const temDados = ref(Boolean(guardado));
  /** A última tentativa de atualizar falhou. */
  const erro = ref(null);
  const aCarregar = ref(false);
  let pedidoEmCurso = null;

  const destaques = computed(() => cursos.value.slice(0, 3));

  function aplicar(dados, { guardar = true } = {}) {
    cursos.value = dados.cursos ?? [];
    workshops.value = dados.workshops ?? [];
    geradoEm.value = dados.geradoEm ?? null;
    temDados.value = true;
    if (dados.configuracoes) useConfiguracoes().aplicar(dados.configuracoes);
    if (guardar) {
      localStorage.setItem(
        CHAVE_CATALOGO,
        JSON.stringify({
          cursos: cursos.value,
          workshops: workshops.value,
          geradoEm: geradoEm.value,
        }),
      );
    }
  }

  /** Atualiza a partir da API (um pedido de cada vez). */
  function carregar() {
    pedidoEmCurso ??= (async () => {
      aCarregar.value = true;
      erro.value = null;
      if (!temDados.value) {
        const estatico = await lerEstatico();
        if (estatico) aplicar(estatico, { guardar: false });
      }
      try {
        aplicar(await obterCatalogo());
      } catch (falha) {
        erro.value = falha;
      } finally {
        aCarregar.value = false;
        pedidoEmCurso = null;
      }
    })();
    return pedidoEmCurso;
  }

  /** Curso do catálogo pelo slug (para mostrar o cartão enquanto o detalhe chega). */
  const porSlug = (slug) => cursos.value.find((curso) => curso.slug === slug) ?? null;

  return { cursos, workshops, geradoEm, temDados, erro, aCarregar, destaques, carregar, porSlug };
});
