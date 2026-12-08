<script setup>
// Catálogo (DESIGN.md 12.2): título, frase curta e grelha. Sem filtros no MVP.
import ListaCursos from '../../componentes/cursos/ListaCursos.vue';
</script>

<template>
  <section class="secao">
    <div class="contentor">
      <h1>Cursos</h1>
      <hr class="filete-titulo" />
      <p class="texto-corpo-lg texto-secundario catalogo__frase">
        Aprenda ao seu ritmo, com aulas em vídeo que pode ver quando quiser. Veja o programa de cada
        curso antes de se inscrever.
      </p>
      <ListaCursos :nivel="2" />
    </div>
  </section>
</template>

<style scoped>
.catalogo__frase {
  max-width: var(--largura-leitura);
  margin: var(--esp-4) 0 var(--esp-8);
}
</style>
