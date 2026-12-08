<script setup>
// Crachá de público das sessões de workshop (DESIGN.md 6.4), como "CRIANÇAS" / "ADULTOS".
import { computed } from 'vue';
import { Baby, Users } from 'lucide-vue-next';

const props = defineProps({
  publico: { type: String, required: true },
  infantil: { type: Boolean, default: false },
});

const icone = computed(() => (props.infantil ? Baby : Users));
</script>

<template>
  <span class="cracha-publico">
    <component :is="icone" :size="20" aria-hidden="true" />
    {{ publico }}
  </span>
</template>

<style scoped>
.cracha-publico {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-2);
  padding: var(--esp-2) var(--esp-4);
  border-radius: var(--raio-m);
  background: var(--ouro-700);
  color: var(--branco);
  font-size: var(--tamanho-etiqueta);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
</style>
