<script setup>
// Diálogo de confirmação (DESIGN.md 6.7) com <dialog> nativo:
// o browser prende o foco, fecha com Esc e devolve o foco ao elemento de origem.
import { onMounted, ref, useId, watch } from 'vue';
import Botao from './Botao.vue';

const aberto = defineModel('aberto', { type: Boolean, default: false });

const props = defineProps({
  titulo: { type: String, required: true },
  textoConfirmar: { type: String, required: true },
  textoCancelar: { type: String, default: 'Cancelar' },
  perigo: { type: Boolean, default: false },
  aCarregar: { type: Boolean, default: false },
});

const emit = defineEmits(['confirmar', 'cancelar']);

const dialogo = ref(null);
const idTitulo = useId();

function sincronizar(abrir) {
  const elemento = dialogo.value;
  if (!elemento) return;
  if (abrir && !elemento.open) elemento.showModal();
  if (!abrir && elemento.open) elemento.close();
}

watch(aberto, sincronizar);
onMounted(() => sincronizar(aberto.value));

function cancelar() {
  if (props.aCarregar) return;
  aberto.value = false;
  emit('cancelar');
}

function aoFecharNativo() {
  // Fecho pelo Esc: mantém o modelo em sintonia.
  if (aberto.value) cancelar();
}
</script>

<template>
  <dialog
    ref="dialogo"
    class="dialogo"
    :aria-labelledby="idTitulo"
    @cancel.prevent="cancelar"
    @close="aoFecharNativo"
  >
    <h2 :id="idTitulo" class="dialogo__titulo">{{ titulo }}</h2>
    <div class="dialogo__corpo">
      <slot />
    </div>
    <div class="dialogo__acoes">
      <Botao variante="secundario" :desativado="aCarregar" @click="cancelar">
        {{ textoCancelar }}
      </Botao>
      <Botao
        :variante="perigo ? 'perigo-preenchido' : 'principal'"
        :a-carregar="aCarregar"
        @click="emit('confirmar')"
      >
        {{ textoConfirmar }}
      </Botao>
    </div>
  </dialog>
</template>

<style scoped>
.dialogo {
  width: min(100% - 2 * var(--esp-4), 480px);
  padding: var(--esp-6);
  border: 0;
  border-radius: var(--raio-l);
  background: var(--branco);
  color: var(--tinta-900);
  box-shadow: var(--sombra-2);
}

.dialogo::backdrop {
  background: rgb(31 26 20 / 45%);
}

.dialogo[open] {
  animation: entrar var(--duracao-lenta) var(--curva-saida);
}

.dialogo__titulo {
  font-family: var(--fonte-texto);
  font-size: var(--tamanho-h3);
  font-weight: 600;
  letter-spacing: 0;
  text-transform: none;
}

.dialogo__corpo {
  margin-block: var(--esp-4) var(--esp-6);
  color: var(--tinta-700);
}

.dialogo__acoes {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--esp-3);
}

/* Telemóvel: painel inferior a toda a largura (DESIGN 11) */
@media (max-width: 599px) {
  .dialogo {
    width: 100%;
    max-width: none;
    margin: auto 0 0;
    border-radius: var(--raio-l) var(--raio-l) 0 0;
    padding-bottom: calc(var(--esp-6) + env(safe-area-inset-bottom));
  }

  .dialogo__acoes {
    flex-direction: column-reverse;
  }

  .dialogo__acoes > * {
    width: 100%;
  }
}

@keyframes entrar {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}
</style>
