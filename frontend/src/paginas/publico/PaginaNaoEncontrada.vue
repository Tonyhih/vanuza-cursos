<template>
  <section class="nao-encontrada contentor secao">
    <h1>Esta página não existe.</h1>
    <p class="texto-secundario">Verifique o endereço ou volte à página inicial.</p>
    <RouterLink :to="{ name: 'inicio' }">Ir para o início</RouterLink>
  </section>
</template>

<style scoped>
.nao-encontrada {
  display: grid;
  gap: var(--esp-4);
}
</style>
