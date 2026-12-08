<script setup>
// Título das páginas da área do aluno e da administração: h1 + filete dourado.
defineProps({
  titulo: { type: String, required: true },
  subtitulo: { type: String, default: '' },
});
</script>

<template>
  <header class="cabecalho-pagina">
    <h1 class="cabecalho-pagina__titulo">{{ titulo }}</h1>
    <p v-if="subtitulo" class="texto-secundario">{{ subtitulo }}</p>
    <hr class="filete-titulo" />
  </header>
</template>

<style scoped>
.cabecalho-pagina {
  display: grid;
  gap: var(--esp-2);
  padding-block: var(--esp-8) var(--esp-6);
}

.cabecalho-pagina__titulo {
  font-size: 2rem;
}

@media (min-width: 900px) {
  .cabecalho-pagina__titulo {
    font-size: 2.5rem;
  }
}
</style>
