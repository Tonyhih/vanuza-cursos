<script setup>
// Acordeão (DESIGN.md 6.8) com <details>/<summary> nativos: acessível sem JavaScript extra.
import { ChevronDown } from 'lucide-vue-next';

defineProps({
  titulo: { type: String, required: true },
  aberto: { type: Boolean, default: false },
});
</script>

<template>
  <details class="acordeao" :open="aberto">
    <summary class="acordeao__cabecalho">
      <span>{{ titulo }}</span>
      <ChevronDown class="acordeao__seta" :size="20" aria-hidden="true" />
    </summary>
    <div class="acordeao__conteudo">
      <slot />
    </div>
  </details>
</template>

<style scoped>
.acordeao {
  border-bottom: var(--filete);
}

.acordeao__cabecalho {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--esp-4);
  min-height: var(--alvo-minimo);
  padding-block: var(--esp-4);
  font-weight: 600;
  list-style: none;
  cursor: pointer;
}

.acordeao__cabecalho::-webkit-details-marker {
  display: none;
}

.acordeao__seta {
  flex-shrink: 0;
  color: var(--ouro-700);
  transition: transform var(--duracao-media) var(--curva-saida);
}

.acordeao[open] .acordeao__seta {
  transform: rotate(180deg);
}

.acordeao__conteudo {
  padding-bottom: var(--esp-4);
  color: var(--tinta-700);
}
</style>
