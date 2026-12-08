<script setup>
// Retrato da formadora (DESIGN.md 5.2, proporção 4:5). Sem fotografia (DS6), mostra o monograma
// numa moldura dourada, para a página nunca ter uma imagem quebrada.
defineProps({
  src: { type: String, default: '' },
  alt: { type: String, default: '' },
});
</script>

<template>
  <figure class="retrato">
    <img v-if="src" :src="src" :alt="alt" class="retrato__imagem" loading="lazy" />
    <div v-else class="retrato__provisorio" aria-hidden="true">
      <span class="retrato__monograma">VC</span>
    </div>
  </figure>
</template>

<style scoped>
.retrato {
  position: relative;
  aspect-ratio: 4 / 5;
  border-radius: var(--raio-l);
  overflow: hidden;
  background: var(--creme-100);
}

.retrato__imagem {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.retrato__provisorio {
  position: absolute;
  inset: var(--esp-4);
  display: grid;
  place-items: center;
  border: var(--filete-ouro);
  border-radius: var(--raio-m);
}

.retrato__monograma {
  font-family: var(--fonte-titulos);
  font-size: clamp(4rem, 14vw, 8rem);
  font-weight: 600;
  line-height: 1;
  color: var(--ouro-600);
  letter-spacing: -0.04em;
}
</style>
