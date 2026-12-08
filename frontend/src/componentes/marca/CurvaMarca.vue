<script setup>
// Curva da marca (DESIGN.md 4.4). Só na base do hero, no topo do rodapé e no cabeçalho do workshop.
// "cor" é o fundo da secção seguinte (ou anterior, se "invertida"), para a curva fazer a transição.
defineProps({
  cor: { type: String, default: 'var(--creme-100)' },
  invertida: { type: Boolean, default: false },
});
</script>

<template>
  <svg
    class="curva"
    :class="{ 'curva--invertida': invertida }"
    viewBox="0 0 1440 96"
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M0 96V62C320 8 760 -6 1440 48V96Z" :fill="cor" />
    <path d="M0 62C320 8 760 -6 1440 48" fill="none" class="curva__filete" />
  </svg>
</template>

<style scoped>
.curva {
  display: block;
  width: 100%;
  height: 32px;
}

.curva--invertida {
  transform: scale(-1, -1);
}

.curva__filete {
  stroke: var(--ouro-500);
  stroke-width: 2;
  vector-effect: non-scaling-stroke;
}

@media (min-width: 900px) {
  .curva {
    height: 72px;
  }
}
</style>
