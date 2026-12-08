<script setup>
// Faixa discreta no topo para os avisos da aplicação instalável (DESIGN 6.7; PRD RF-59, RF-60).
import { X } from 'lucide-vue-next';

defineProps({
  rotuloFechar: { type: String, required: true },
});
const emit = defineEmits(['fechar']);
</script>

<template>
  <div class="faixa-pwa" role="status">
    <span class="faixa-pwa__icone" aria-hidden="true"><slot name="icone" /></span>
    <div class="faixa-pwa__texto"><slot /></div>
    <div class="faixa-pwa__acoes">
      <slot name="acoes" />
      <button
        type="button"
        class="faixa-pwa__fechar"
        :aria-label="rotuloFechar"
        @click="emit('fechar')"
      >
        <X :size="20" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.faixa-pwa {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--esp-2) var(--esp-3);
  padding: var(--esp-2) var(--margem-lateral);
  background: var(--creme-100);
  border-bottom: var(--filete-ouro);
  font-size: var(--tamanho-pequeno);
  color: var(--tinta-900);
}

.faixa-pwa__icone {
  display: inline-flex;
  color: var(--ouro-700);
}

.faixa-pwa__texto {
  flex: 1 1 16rem;
  min-width: 0;
}

.faixa-pwa__texto :deep(p) {
  margin: 0;
}

.faixa-pwa__acoes {
  display: flex;
  align-items: center;
  gap: var(--esp-2);
  margin-inline-start: auto;
}

.faixa-pwa__acoes :deep(.botao) {
  min-height: 40px;
  padding: var(--esp-2) var(--esp-4);
}

.faixa-pwa__fechar {
  display: inline-grid;
  place-items: center;
  width: var(--alvo-minimo);
  height: var(--alvo-minimo);
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--tinta-700);
  cursor: pointer;
}

.faixa-pwa__fechar:hover {
  background: var(--creme-200);
}
</style>
