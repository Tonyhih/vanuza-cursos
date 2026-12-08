<script setup>
// Erro de carregamento (DESIGN.md 8.1): diz o que aconteceu, o que fazer e permite tentar de novo.
import { CircleAlert } from 'lucide-vue-next';
import Botao from '../base/Botao.vue';

defineProps({
  titulo: { type: String, default: 'Não foi possível carregar' },
  mensagem: { type: String, default: 'Verifique a sua ligação e tente de novo.' },
  idPedido: { type: String, default: '' },
  podeTentar: { type: Boolean, default: true },
});

const emit = defineEmits(['tentar']);
</script>

<template>
  <div class="erro" role="alert">
    <CircleAlert class="erro__icone" :size="48" :stroke-width="1.25" aria-hidden="true" />
    <h3>{{ titulo }}</h3>
    <p class="erro__mensagem">{{ mensagem }}</p>
    <Botao v-if="podeTentar" variante="secundario" @click="emit('tentar')">Tentar de novo</Botao>
    <p v-if="idPedido" class="erro__detalhe">Detalhe técnico: {{ idPedido }}</p>
  </div>
</template>

<style scoped>
.erro {
  display: grid;
  justify-items: center;
  gap: var(--esp-3);
  padding: var(--esp-8) var(--esp-4);
  text-align: center;
}

.erro__icone {
  color: var(--erro);
}

.erro__mensagem {
  max-width: 40ch;
  color: var(--tinta-700);
}

.erro__detalhe {
  font-size: var(--tamanho-etiqueta);
  color: var(--tinta-500);
}
</style>
