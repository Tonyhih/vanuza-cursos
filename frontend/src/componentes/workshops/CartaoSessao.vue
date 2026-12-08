<script setup>
// Sessão de workshop (DESIGN.md 6.3), como os blocos "CRIANÇAS" / "ADULTOS" do cartaz: crachá de
// público, faixa etária, horário, preço e vagas. Com "selecionavel", é uma opção rádio grande
// (DESIGN.md 6.2) para a inscrição.
import { computed } from 'vue';
import { Banknote, Clock, Hourglass, Users } from 'lucide-vue-next';
import Etiqueta from '../base/Etiqueta.vue';
import CrachaPublico from '../marca/CrachaPublico.vue';
import { formatarIntervaloHoras, formatarKz } from '../../utilitarios/formatar.js';
import { estadoVagas, faixaEtaria, sessaoInfantil } from '../../utilitarios/workshops.js';

const props = defineProps({
  /** Sessão do WorkshopDetalhe (API.md 5). */
  sessao: { type: Object, required: true },
  selecionavel: { type: Boolean, default: false },
  /** Nome do grupo de rádios (só com "selecionavel"). */
  nome: { type: String, default: 'sessao' },
  selecionada: { type: Boolean, default: false },
});
const emit = defineEmits(['selecionar']);

const faixa = computed(() => faixaEtaria(props.sessao));
const vagas = computed(() => estadoVagas(props.sessao));
const indisponivel = computed(
  () => vagas.value.estado === 'esgotada' || vagas.value.estado === 'fechada',
);
</script>

<template>
  <component
    :is="selecionavel ? 'label' : 'div'"
    class="sessao"
    :class="{
      'sessao--selecionavel': selecionavel,
      'sessao--selecionada': selecionada,
      'sessao--indisponivel': indisponivel,
    }"
  >
    <input
      v-if="selecionavel"
      class="sessao__radio"
      type="radio"
      :name="nome"
      :value="sessao.id"
      :checked="selecionada"
      :disabled="indisponivel"
      @change="emit('selecionar', sessao)"
    />
    <span class="sessao__topo">
      <CrachaPublico :publico="sessao.publico" :infantil="sessaoInfantil(sessao)" />
      <Etiqueta v-if="vagas.estado === 'esgotada'" estado="esgotado" texto="Esgotada" />
      <Etiqueta v-else-if="vagas.estado === 'ultimas'" estado="ultimas-vagas" />
    </span>
    <span class="sessao__factos">
      <span v-if="faixa" class="sessao__facto">
        <Users :size="18" aria-hidden="true" />
        {{ faixa }}
      </span>
      <span class="sessao__facto">
        <Clock :size="18" aria-hidden="true" />
        {{ formatarIntervaloHoras(sessao.inicio, sessao.fim) }}
      </span>
      <span class="sessao__facto sessao__preco">
        <Banknote :size="18" aria-hidden="true" />
        {{ formatarKz(sessao.precoKz) }}
      </span>
      <span
        v-if="vagas.estado !== 'esgotada'"
        class="sessao__facto sessao__vagas"
        :class="`sessao__vagas--${vagas.estado}`"
      >
        <Hourglass :size="18" aria-hidden="true" />
        {{ vagas.texto }}
      </span>
    </span>
  </component>
</template>

<style scoped>
.sessao {
  position: relative;
  display: grid;
  gap: var(--esp-4);
  padding: var(--esp-6);
  border: var(--filete);
  border-radius: var(--raio-l);
  background: var(--branco);
}

.sessao__topo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--esp-2);
}

.sessao__factos {
  display: grid;
  gap: var(--esp-2);
}

.sessao__facto {
  display: flex;
  align-items: center;
  gap: var(--esp-2);
  color: var(--tinta-700);
}

.sessao__facto svg {
  flex: none;
  color: var(--ouro-700);
}

.sessao__preco {
  color: var(--tinta-900);
  font-weight: 700;
}

.sessao__vagas--ultimas {
  color: var(--aviso);
  font-weight: 600;
}

.sessao__vagas--ultimas svg {
  color: var(--aviso);
}

.sessao--indisponivel {
  background: var(--creme-50);
}

.sessao--indisponivel .sessao__factos {
  opacity: 0.75;
}

/* Opção rádio grande: todo o cartão escolhe a sessão. */
.sessao--selecionavel {
  padding-left: calc(var(--esp-6) + 28px);
  cursor: pointer;
}

.sessao--selecionavel.sessao--indisponivel {
  cursor: not-allowed;
}

.sessao__radio {
  position: absolute;
  top: calc(var(--esp-6) + 8px);
  left: var(--esp-4);
  width: 20px;
  height: 20px;
  margin: 0;
  accent-color: var(--ouro-700);
}

.sessao--selecionada {
  border-color: var(--ouro-600);
  box-shadow: 0 0 0 1px var(--ouro-600);
}

.sessao--selecionavel:has(.sessao__radio:focus-visible) {
  outline: 3px solid var(--ouro-600);
  outline-offset: 2px;
}
</style>
