<script setup>
// "Os nossos cursos" (DESIGN.md 12.1, ponto 3): até 3 cartões (destaques primeiro) e o catálogo.
import { ArrowRight } from 'lucide-vue-next';
import ListaCursos from '../../../componentes/cursos/ListaCursos.vue';
import { useCatalogo } from '../../../stores/catalogo.js';

const catalogo = useCatalogo();
</script>

<template>
  <section id="cursos" class="secao" aria-labelledby="titulo-cursos">
    <div class="contentor">
      <h2 id="titulo-cursos">Os nossos cursos</h2>
      <hr class="filete-titulo" />
      <ListaCursos class="cursos__lista" :limite="3" :nivel="3" />
      <p v-if="catalogo.cursos.length" class="cursos__todos">
        <RouterLink :to="{ name: 'cursos' }">
          Ver todos os cursos
          <ArrowRight :size="16" aria-hidden="true" />
        </RouterLink>
      </p>
    </div>
  </section>
</template>

<style scoped>
.cursos__lista {
  margin-top: var(--esp-8);
}

.cursos__todos {
  margin: var(--esp-8) 0 0;
  text-align: center;
}

.cursos__todos a {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-2);
  min-height: var(--alvo-minimo);
  font-weight: 600;
}
</style>
