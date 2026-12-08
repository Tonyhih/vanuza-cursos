<script setup>
// Um toast: desaparece em 4 s, com pausa enquanto tem foco ou o rato por cima.
import { onBeforeUnmount, onMounted } from 'vue';
import { X } from 'lucide-vue-next';
import { DURACAO_TOAST_MS } from '../../stores/notificacoes.js';

const props = defineProps({
  mensagem: { type: String, required: true },
});

const emit = defineEmits(['fechar']);

let temporizador = null;
let restante = DURACAO_TOAST_MS;
let inicio = 0;

function iniciar() {
  inicio = Date.now();
  temporizador = setTimeout(() => emit('fechar'), restante);
}

function pausar() {
  clearTimeout(temporizador);
  restante -= Date.now() - inicio;
}

onMounted(iniciar);
onBeforeUnmount(() => clearTimeout(temporizador));
</script>

<template>
  <div
    class="toast"
    @mouseenter="pausar"
    @mouseleave="iniciar"
    @focusin="pausar"
    @focusout="iniciar"
  >
    <span>{{ props.mensagem }}</span>
    <button type="button" class="toast__fechar" aria-label="Fechar aviso" @click="emit('fechar')">
      <X :size="18" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.toast {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--esp-3);
  padding: var(--esp-3) var(--esp-3) var(--esp-3) var(--esp-4);
  border-radius: var(--raio-m);
  background: var(--tinta-900);
  color: var(--creme-50);
  box-shadow: var(--sombra-2);
  font-size: var(--tamanho-pequeno);
}

.toast__fechar {
  display: grid;
  place-items: center;
  min-width: var(--alvo-minimo);
  min-height: var(--alvo-minimo);
  border: 0;
  background: transparent;
  color: var(--ouro-300);
  cursor: pointer;
}

.toast__fechar:focus-visible {
  outline-color: var(--ouro-300);
}
</style>
