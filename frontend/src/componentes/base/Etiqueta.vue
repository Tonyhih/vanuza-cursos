<script>
// Fora do <script setup>: o validador de defineProps é içado para o módulo.
import {
  Archive,
  Ban,
  CircleCheck,
  CircleX,
  Clock,
  FileText,
  Hourglass,
  Minus,
  Sparkles,
} from 'lucide-vue-next';

const ESTADOS = {
  pendente: { texto: 'Pendente', tom: 'aviso', icone: Clock },
  confirmado: { texto: 'Confirmado', tom: 'sucesso', icone: CircleCheck },
  concluido: { texto: 'Concluído', tom: 'sucesso', icone: CircleCheck },
  rejeitado: { texto: 'Rejeitado', tom: 'erro', icone: CircleX },
  cancelado: { texto: 'Cancelado', tom: 'apagado', icone: Minus },
  esgotado: { texto: 'Esgotado', tom: 'neutro', icone: Ban },
  'ultimas-vagas': { texto: 'Últimas vagas', tom: 'bordo', icone: Hourglass },
  amostra: { texto: 'Amostra grátis', tom: 'ouro', icone: Sparkles },
  rascunho: { texto: 'Rascunho', tom: 'apagado', icone: FileText },
  publicado: { texto: 'Publicado', tom: 'sucesso', icone: CircleCheck },
  arquivado: { texto: 'Arquivado', tom: 'apagado', icone: Archive },
  encerrado: { texto: 'Encerrado', tom: 'neutro', icone: Minus },
};
</script>

<script setup>
// Etiqueta de estado do DESIGN.md 6.4: cor + ícone + texto (a cor nunca é o único sinal).
import { computed } from 'vue';

const props = defineProps({
  estado: {
    type: String,
    required: true,
    validator: (valor) => Object.hasOwn(ESTADOS, valor),
  },
  texto: { type: String, default: '' },
});

const definicao = computed(() => ESTADOS[props.estado]);
</script>

<template>
  <span class="etiqueta" :class="`etiqueta--${definicao.tom}`">
    <component :is="definicao.icone" :size="14" aria-hidden="true" />
    {{ texto || definicao.texto }}
  </span>
</template>

<style scoped>
.etiqueta {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
  padding: var(--esp-1) var(--esp-3);
  border-radius: var(--raio-pilula);
  font-size: var(--tamanho-pequeno);
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
}

/* Numa célula estreita o ícone não encolhe até desaparecer. */
.etiqueta svg {
  flex-shrink: 0;
}

.etiqueta--aviso {
  background: var(--aviso-fundo);
  color: var(--aviso);
}

.etiqueta--sucesso {
  background: var(--sucesso-fundo);
  color: var(--sucesso);
}

.etiqueta--erro {
  background: var(--erro-fundo);
  color: var(--erro);
}

.etiqueta--apagado {
  background: var(--creme-100);
  color: var(--tinta-500);
}

.etiqueta--neutro {
  background: var(--creme-100);
  color: var(--tinta-700);
}

.etiqueta--bordo {
  background: var(--creme-100);
  color: var(--bordo-700);
}

.etiqueta--ouro {
  background: var(--creme-100);
  color: var(--ouro-700);
}
</style>
