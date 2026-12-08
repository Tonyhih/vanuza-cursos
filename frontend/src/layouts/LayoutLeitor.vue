<script setup>
// Leitor de aula (DESIGN.md 12.9): sem cabeçalho do site, sem barra inferior e sem botão de
// WhatsApp. A página desenha o seu próprio topo (voltar, curso e progresso).
</script>

<template>
  <main id="conteudo" class="leitor-conteudo" tabindex="-1">
    <slot />
  </main>
</template>

<style scoped>
.leitor-conteudo {
  min-height: 100vh;
  min-height: 100dvh;
}

.leitor-conteudo:focus {
  outline: none;
}
</style>
