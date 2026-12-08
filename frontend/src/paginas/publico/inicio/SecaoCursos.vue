<script setup>
// "Os nossos cursos" (DESIGN.md 12.1, ponto 3). Os cartões reais chegam em F6 (T6.3).
import { onMounted } from 'vue';
import Esqueleto from '../../../componentes/base/Esqueleto.vue';
import AvisoArranque from '../../../componentes/estados/AvisoArranque.vue';
import { useArranqueFrio } from '../../../composables/useArranqueFrio.js';

const { verificar } = useArranqueFrio();
onMounted(verificar);
</script>

<template>
  <section id="cursos" class="secao" aria-labelledby="titulo-cursos">
    <div class="contentor">
      <h2 id="titulo-cursos">Os nossos cursos</h2>
      <hr class="filete-titulo" />
      <AvisoArranque class="cursos__aviso" />
      <ul class="cursos__grelha" aria-busy="true">
        <li v-for="n in 3" :key="n">
          <Esqueleto forma="cartao" :linhas="2" />
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.cursos__aviso {
  margin-top: var(--esp-6);
}

.cursos__grelha {
  display: grid;
  gap: var(--esp-6);
  margin-top: var(--esp-8);
  padding: 0;
  list-style: none;
}

@media (min-width: 600px) {
  .cursos__grelha {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 900px) {
  .cursos__grelha {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>
