<script setup>
// Página provisória do setup (F1). A landing page completa chega em F3 (T3.5).
</script>

<template>
  <section class="inicio contentor secao">
    <p class="texto-etiqueta inicio__sobretitulo">Cursos online e workshops</p>
    <h1 class="texto-display">Vanuza Cursos</h1>
    <hr class="filete-titulo" />
    <p class="texto-corpo-lg texto-secundario largura-leitura inicio__texto">
      A plataforma está em construção. Em breve poderá conhecer os nossos cursos e inscrever-se nos
      próximos workshops.
    </p>
  </section>
</template>

<style scoped>
.inicio {
  min-height: 70vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.inicio__sobretitulo {
  color: var(--ouro-700);
  margin-bottom: var(--esp-3);
}

.inicio__texto {
  margin-top: var(--esp-6);
}
</style>
