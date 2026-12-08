<script setup>
// Cartão do DESIGN.md 6.3: fundo branco, raio grande, sombra suave. Nunca dentro de outro cartão.
defineProps({
  como: { type: String, default: 'article' },
  interativo: { type: Boolean, default: false },
});
</script>

<template>
  <component :is="como" class="cartao" :class="{ 'cartao--interativo': interativo }">
    <slot />
  </component>
</template>

<style scoped>
.cartao {
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--branco);
  border: var(--filete);
  border-radius: var(--raio-l);
  box-shadow: var(--sombra-1);
  overflow: hidden;
}

@media (hover: hover) {
  .cartao--interativo {
    transition:
      transform var(--duracao-rapida) var(--curva-saida),
      box-shadow var(--duracao-rapida) var(--curva-saida);
  }

  .cartao--interativo:hover {
    transform: translateY(-1px);
    box-shadow: var(--sombra-2);
  }
}
</style>
