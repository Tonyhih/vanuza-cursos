<script setup>
// Esqueleto de carregamento (DESIGN.md 6.7 e 8.1): tem o formato do conteúdo final.
defineProps({
  forma: {
    type: String,
    default: 'texto',
    validator: (valor) => ['texto', 'bloco', 'cartao'].includes(valor),
  },
  linhas: { type: Number, default: 3 },
  altura: { type: String, default: '160px' },
});
</script>

<template>
  <div class="esqueleto" aria-hidden="true">
    <template v-if="forma === 'cartao'">
      <div class="esqueleto__bloco esqueleto__capa" />
      <div class="esqueleto__corpo">
        <div class="esqueleto__linha esqueleto__linha--titulo" />
        <div v-for="n in linhas" :key="n" class="esqueleto__linha" />
      </div>
    </template>
    <div v-else-if="forma === 'bloco'" class="esqueleto__bloco" :style="{ height: altura }" />
    <template v-else>
      <div v-for="n in linhas" :key="n" class="esqueleto__linha" />
    </template>
  </div>
</template>

<style scoped>
.esqueleto {
  display: grid;
  gap: var(--esp-3);
}

.esqueleto__bloco,
.esqueleto__linha {
  background: linear-gradient(
    90deg,
    var(--creme-100) 25%,
    var(--creme-50) 50%,
    var(--creme-100) 75%
  );
  background-size: 200% 100%;
  border-radius: var(--raio-s);
  animation: brilho 1.6s ease-in-out infinite;
}

.esqueleto__capa {
  aspect-ratio: 16 / 9;
  border-radius: var(--raio-l) var(--raio-l) 0 0;
}

.esqueleto__corpo {
  display: grid;
  gap: var(--esp-3);
  padding: var(--esp-4);
}

.esqueleto__linha {
  height: 0.9rem;
}

.esqueleto__linha:last-child:not(:first-child) {
  width: 60%;
}

.esqueleto__linha--titulo {
  height: 1.25rem;
  width: 75%;
}

@keyframes brilho {
  from {
    background-position: 100% 0;
  }

  to {
    background-position: -100% 0;
  }
}
</style>
