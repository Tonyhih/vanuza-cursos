<script setup>
// Logótipo de texto (DESIGN.md 5.3), até haver o SVG final da marca (DS3).
defineProps({
  claro: { type: Boolean, default: false },
});
</script>

<template>
  <span class="logotipo" :class="{ 'logotipo--claro': claro }">
    <span class="logotipo__nome">Vanuza</span><span class="so-leitor-ecra">&nbsp;</span>
    <span class="logotipo__cursos">Cursos</span>
  </span>
</template>

<style scoped>
.logotipo {
  display: inline-flex;
  flex-direction: column;
  line-height: 1;
  color: var(--tinta-900);
}

.logotipo--claro {
  color: var(--creme-50);
}

.logotipo__nome {
  font-family: var(--fonte-titulos);
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.logotipo__cursos {
  margin-top: 2px;
  font-size: 0.625rem;
  font-weight: 500;
  letter-spacing: 0.42em;
  text-transform: uppercase;
  color: var(--ouro-700);
}

.logotipo--claro .logotipo__cursos {
  color: var(--ouro-300);
}
</style>
