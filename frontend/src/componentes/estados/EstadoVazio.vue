<script setup>
// Estado vazio (DESIGN.md 8.1 e 8.3): ícone de traço dourado, título, frase e uma ação.
import { Inbox } from 'lucide-vue-next';

defineProps({
  titulo: { type: String, required: true },
  texto: { type: String, default: '' },
  icone: { type: [Object, Function], default: () => Inbox },
});
</script>

<template>
  <div class="vazio">
    <component
      :is="icone"
      class="vazio__icone"
      :size="48"
      :stroke-width="1.25"
      aria-hidden="true"
    />
    <h3 class="vazio__titulo">{{ titulo }}</h3>
    <p v-if="texto" class="vazio__texto">{{ texto }}</p>
    <div v-if="$slots.acao" class="vazio__acao">
      <slot name="acao" />
    </div>
  </div>
</template>

<style scoped>
.vazio {
  display: grid;
  justify-items: center;
  gap: var(--esp-3);
  padding: var(--esp-8) var(--esp-4);
  text-align: center;
}

.vazio__icone {
  color: var(--ouro-600);
}

.vazio__texto {
  max-width: 36ch;
  color: var(--tinta-700);
}

.vazio__acao {
  margin-top: var(--esp-2);
}
</style>
