<script setup>
// Estado vazio (DESIGN.md 8.1): ícone de traço dourado (48 px), título em h3, uma frase, uma ação.
defineProps({
  icone: { type: [Object, Function], required: true },
  titulo: { type: String, required: true },
  texto: { type: String, default: '' },
  /** Nível do título: h3 por defeito; h2 quando vem logo a seguir ao h1 da página. */
  nivel: { type: Number, default: 3, validator: (valor) => [1, 2, 3].includes(valor) },
});
</script>

<template>
  <div class="estado-vazio">
    <component
      :is="icone"
      class="estado-vazio__icone"
      :size="48"
      :stroke-width="1.25"
      aria-hidden="true"
    />
    <component :is="`h${nivel}`" class="estado-vazio__titulo">{{ titulo }}</component>
    <p v-if="texto" class="texto-secundario">{{ texto }}</p>
    <div v-if="$slots.default" class="estado-vazio__acao"><slot /></div>
  </div>
</template>

<style scoped>
.estado-vazio {
  display: grid;
  justify-items: center;
  gap: var(--esp-3);
  padding: var(--esp-12) var(--esp-4);
  text-align: center;
}

.estado-vazio__icone {
  color: var(--ouro-700);
}

.estado-vazio__titulo {
  font-size: 1.5rem;
}

.estado-vazio__acao {
  margin-top: var(--esp-2);
}
</style>
