<script setup>
// Caixa de seleção (DESIGN.md 6.2): alvo de toque de 44 px, erro associado ao campo.
import { computed } from 'vue';
import { CircleAlert } from 'lucide-vue-next';

const marcada = defineModel({ type: Boolean, default: false });

const props = defineProps({
  nome: { type: String, required: true },
  erro: { type: String, default: '' },
});

defineEmits(['change']);

const id = computed(() => `campo-${props.nome}`);
</script>

<template>
  <div class="caixa" :class="{ 'caixa--erro': erro }">
    <div class="caixa__linha">
      <input
        :id="id"
        v-model="marcada"
        type="checkbox"
        class="caixa__entrada"
        :name="nome"
        :aria-invalid="erro ? 'true' : undefined"
        :aria-describedby="erro ? `${id}-erro` : undefined"
        @change="$emit('change')"
      />
      <label :for="id" class="caixa__rotulo"><slot /></label>
    </div>
    <p v-if="erro" :id="`${id}-erro`" class="caixa__erro">
      <CircleAlert :size="16" aria-hidden="true" />
      <span>{{ erro }}</span>
    </p>
  </div>
</template>

<style scoped>
.caixa {
  display: grid;
  gap: var(--esp-1);
}

.caixa__linha {
  display: flex;
  align-items: flex-start;
  gap: var(--esp-3);
}

.caixa__entrada {
  flex: none;
  width: 22px;
  height: 22px;
  margin-top: 2px;
  accent-color: var(--ouro-700);
}

.caixa__rotulo {
  font-size: var(--tamanho-pequeno);
  line-height: 1.5;
}

.caixa__erro {
  display: flex;
  align-items: center;
  gap: var(--esp-1);
  font-size: var(--tamanho-pequeno);
  color: var(--erro);
}
</style>
