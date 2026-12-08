<script setup>
// "Próximo workshop" (DESIGN.md 12.1, ponto 2). Os dados reais chegam em F9 (T9.5).
import Esqueleto from '../../../componentes/base/Esqueleto.vue';
</script>

<template>
  <section id="workshops" class="workshop" aria-labelledby="titulo-workshop">
    <div class="contentor">
      <h2 id="titulo-workshop">Próximo workshop</h2>
      <hr class="filete-titulo" />
      <div class="workshop__conteudo" aria-busy="true">
        <Esqueleto forma="bloco" altura="220px" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.workshop {
  padding-block: var(--esp-8) var(--espaco-secao);
  margin-top: -1px;
  background: var(--creme-100);
}

.workshop__conteudo {
  margin-top: var(--esp-8);
}
</style>
