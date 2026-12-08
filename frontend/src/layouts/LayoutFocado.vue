<script setup>
// Entrar, criar conta e recuperação (DESIGN.md 12.7): logótipo e um cartão central, sem distrações.
import Logotipo from '../componentes/marca/Logotipo.vue';
</script>

<template>
  <header class="focado__topo contentor">
    <RouterLink :to="{ name: 'inicio' }" class="focado__logo">
      <Logotipo />
    </RouterLink>
  </header>
  <main id="conteudo" class="focado__conteudo" tabindex="-1">
    <slot />
  </main>
  <footer class="focado__rodape contentor">
    <RouterLink :to="{ name: 'privacidade' }">Privacidade</RouterLink>
    <RouterLink :to="{ name: 'termos' }">Termos</RouterLink>
  </footer>
</template>

<style scoped>
.focado__topo {
  display: flex;
  justify-content: center;
  padding-block: var(--esp-6);
}

.focado__logo {
  text-decoration: none;
}

.focado__conteudo {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  align-content: start;
  min-height: 70vh;
  padding: var(--esp-4) var(--esp-4) var(--esp-12);
}

.focado__conteudo:focus {
  outline: none;
}

.focado__rodape {
  display: flex;
  justify-content: center;
  gap: var(--esp-6);
  padding-block: var(--esp-6);
  font-size: var(--tamanho-pequeno);
}

.focado__rodape a {
  color: var(--tinta-500);
}
</style>
