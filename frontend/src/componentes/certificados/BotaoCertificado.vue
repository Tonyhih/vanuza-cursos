<script setup>
// "Descarregar certificado (PDF)": pede o PDF com o token da sessão e guarda-o como ficheiro
// (API.md 6: o PDF não é um link público).
import { ref } from 'vue';
import { Download } from 'lucide-vue-next';
import Botao from '../base/Botao.vue';
import { obterPdfCertificado } from '../../api/certificados.js';
import { useNotificacoes } from '../../stores/notificacoes.js';
import { guardarFicheiro, nomePdf } from '../../utilitarios/certificados.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';

const props = defineProps({
  codigo: { type: String, required: true },
  slug: { type: String, default: '' },
  variante: { type: String, default: 'principal' },
  larguraTotal: { type: Boolean, default: false },
  /** Texto extra só para leitores de ecrã (ex.: o título do curso). */
  contexto: { type: String, default: '' },
});

const notificacoes = useNotificacoes();
const aCarregar = ref(false);

async function descarregar() {
  if (aCarregar.value) return;
  aCarregar.value = true;
  try {
    guardarFicheiro(await obterPdfCertificado(props.codigo), nomePdf(props.slug, props.codigo));
  } catch (falha) {
    notificacoes.mostrar(mensagemErro(falha));
  } finally {
    aCarregar.value = false;
  }
}
</script>

<template>
  <Botao
    :variante="variante"
    :largura-total="larguraTotal"
    :a-carregar="aCarregar"
    texto-a-carregar="A preparar o PDF…"
    @click="descarregar"
  >
    <template #icone><Download :size="18" aria-hidden="true" /></template>
    Descarregar certificado<span class="so-leitor-ecra">{{
      contexto ? ` de ${contexto}` : ''
    }}</span>
    (PDF)
  </Botao>
</template>
