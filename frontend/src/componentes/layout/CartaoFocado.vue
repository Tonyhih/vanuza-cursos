<script setup>
// Cartão central das páginas de entrada e recuperação (DESIGN.md 12.7): máx. 440 px.
defineProps({
  titulo: { type: String, required: true },
  subtitulo: { type: String, default: '' },
});
</script>

<template>
  <section class="cartao-focado" aria-labelledby="titulo-pagina">
    <h1 id="titulo-pagina" class="cartao-focado__titulo">{{ titulo }}</h1>
    <p v-if="subtitulo" class="texto-secundario">{{ subtitulo }}</p>
    <hr class="filete-titulo" />
    <slot />
  </section>
</template>

<style scoped>
.cartao-focado {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
  width: 100%;
  max-width: 440px;
  padding: var(--esp-6);
  background: var(--branco);
  border: var(--filete);
  border-radius: var(--raio-m);
  box-shadow: var(--sombra-1);
}

.cartao-focado__titulo {
  font-size: 2rem;
}

@media (min-width: 600px) {
  .cartao-focado {
    padding: var(--esp-8);
  }
}
</style>
