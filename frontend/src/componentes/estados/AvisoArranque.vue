<script setup>
// Aviso de arranque a frio da API (DESIGN.md 8.2). Aparece só depois de 3 s sem resposta.
import { useArranqueFrio } from '../../composables/useArranqueFrio.js';
import Botao from '../base/Botao.vue';

const { estado, verificar } = useArranqueFrio();
</script>

<template>
  <div
    v-if="estado === 'a-acordar' || estado === 'indisponivel'"
    class="arranque"
    role="status"
    aria-live="polite"
  >
    <template v-if="estado === 'a-acordar'">
      <span class="arranque__monograma" aria-hidden="true">VC</span>
      <p>
        <strong>A preparar a plataforma…</strong><br />
        Isto pode demorar até um minuto na primeira visita.
      </p>
    </template>
    <template v-else>
      <p><strong>Não foi possível ligar ao servidor.</strong></p>
      <Botao variante="secundario" @click="verificar">Tentar de novo</Botao>
    </template>
  </div>
</template>

<style scoped>
.arranque {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--esp-4);
  padding: var(--esp-4) var(--esp-6);
  border: var(--filete);
  border-radius: var(--raio-l);
  background: var(--branco);
  box-shadow: var(--sombra-1);
  color: var(--tinta-700);
  font-size: var(--tamanho-pequeno);
  text-align: center;
}

.arranque strong {
  color: var(--tinta-900);
}

.arranque__monograma {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--ouro-500);
  border-radius: 50%;
  color: var(--ouro-700);
  font-family: var(--fonte-titulos);
  font-weight: 700;
  animation: pulsar 2s ease-in-out infinite;
}

@keyframes pulsar {
  50% {
    opacity: 0.45;
  }
}
</style>
