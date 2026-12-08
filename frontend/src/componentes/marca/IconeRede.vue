<script setup>
// Logótipo de rede social em SVG local (DESIGN.md 5.1). Monocromático: usa a cor do texto.
import { computed } from 'vue';
import { REDES } from './redes.js';

const props = defineProps({
  rede: {
    type: String,
    required: true,
    validator: (valor) => Object.hasOwn(REDES, valor),
  },
  tamanho: { type: Number, default: 20 },
});

const definicao = computed(() => REDES[props.rede]);
</script>

<template>
  <svg
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path :d="definicao.caminho" />
  </svg>
</template>
