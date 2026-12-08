<script setup>
// Contentor de toasts: em baixo no telemóvel, em cima à direita no desktop (DESIGN.md 6.7).
import { useNotificacoes } from '../../stores/notificacoes.js';
import ToastItem from './ToastItem.vue';

const notificacoes = useNotificacoes();
</script>

<template>
  <div class="toasts" role="status" aria-live="polite">
    <TransitionGroup name="toast">
      <ToastItem
        v-for="toast in notificacoes.toasts"
        :key="toast.id"
        :mensagem="toast.mensagem"
        @fechar="notificacoes.fechar(toast.id)"
      />
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toasts {
  position: fixed;
  z-index: 60;
  inset: auto var(--esp-4) calc(var(--esp-4) + env(safe-area-inset-bottom)) var(--esp-4);
  display: grid;
  gap: var(--esp-2);
  pointer-events: none;
}

.toasts > * {
  pointer-events: auto;
}

@media (min-width: 900px) {
  .toasts {
    inset: calc(64px + var(--esp-4)) var(--esp-6) auto auto;
    width: 360px;
  }
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity var(--duracao-lenta) var(--curva-saida),
    transform var(--duracao-lenta) var(--curva-saida);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
