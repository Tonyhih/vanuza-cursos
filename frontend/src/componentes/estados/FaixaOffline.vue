<script setup>
// Faixa "sem ligação" no topo (DESIGN.md 6.7).
import { WifiOff } from 'lucide-vue-next';
import { useLigacao } from '../../composables/useLigacao.js';

const { online } = useLigacao();
</script>

<template>
  <div v-if="!online" class="offline" role="status">
    <WifiOff :size="18" aria-hidden="true" />
    Está sem ligação à internet.
  </div>
</template>

<style scoped>
.offline {
  position: sticky;
  top: 0;
  z-index: 70;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--esp-2);
  padding: var(--esp-2) var(--esp-4);
  background: var(--tinta-900);
  color: var(--creme-50);
  font-size: var(--tamanho-pequeno);
}
</style>
