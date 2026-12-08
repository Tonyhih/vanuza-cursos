<script setup>
// Copia um texto (ex.: a referência do pedido) e confirma em texto e para leitores de ecrã.
import { ref } from 'vue';
import { Check, Copy } from 'lucide-vue-next';

const props = defineProps({
  texto: { type: String, required: true },
  /** O que se copia, para leitores de ecrã (ex.: "a referência"). */
  descricao: { type: String, default: '' },
});

const copiado = ref(false);
let temporizador = null;

async function copiar() {
  try {
    await navigator.clipboard.writeText(props.texto);
    copiado.value = true;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => (copiado.value = false), 2500);
  } catch {
    copiado.value = false;
  }
}
</script>

<template>
  <button type="button" class="copiar" @click="copiar">
    <component :is="copiado ? Check : Copy" :size="18" aria-hidden="true" />
    {{ copiado ? 'Copiado' : 'Copiar' }}
    <span v-if="descricao && !copiado" class="so-leitor-ecra">{{ descricao }}</span>
  </button>
  <span class="so-leitor-ecra" role="status">{{ copiado ? 'Copiado.' : '' }}</span>
</template>

<style scoped>
.copiar {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-2);
  min-height: var(--alvo-minimo);
  padding: 0 var(--esp-4);
  border: 1px solid var(--ouro-700);
  border-radius: var(--raio-pilula);
  background: var(--branco);
  color: var(--ouro-900);
  font: inherit;
  font-size: var(--tamanho-pequeno);
  font-weight: 600;
  cursor: pointer;
}

.copiar:hover {
  background: var(--creme-50);
}
</style>
