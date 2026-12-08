<script setup>
// Programa do curso (DESIGN.md 12.3): acordeão por módulo; as aulas gratuitas têm a etiqueta
// "Amostra grátis" e um botão para as ver.
import { CirclePlay, Lock } from 'lucide-vue-next';
import Acordeao from '../base/Acordeao.vue';
import Etiqueta from '../base/Etiqueta.vue';
import { formatarDuracao } from '../../utilitarios/formatar.js';

defineProps({
  /** Módulos do CursoDetalhe: só as aulas gratuitas trazem idVideo. */
  modulos: { type: Array, required: true },
  /** Aula que está no leitor (para a assinalar). */
  aulaAtual: { type: String, default: null },
});
const emit = defineEmits(['ver']);

const minutos = (modulo) => modulo.aulas.reduce((soma, aula) => soma + aula.duracaoMin, 0);
const contagem = (n) => (n === 1 ? '1 aula' : `${n} aulas`);
</script>

<template>
  <div class="programa">
    <Acordeao
      v-for="(modulo, m) in modulos"
      :key="modulo.id"
      :titulo="`${m + 1}. ${modulo.titulo}`"
      :aberto="m === 0"
    >
      <p class="texto-pequeno texto-terciario programa__resumo">
        {{ contagem(modulo.aulas.length) }} · {{ formatarDuracao(minutos(modulo)) }}
      </p>
      <ol class="programa__aulas">
        <li v-for="aula in modulo.aulas" :key="aula.id" class="programa__aula">
          <CirclePlay
            v-if="aula.idVideo"
            class="programa__icone programa__icone--livre"
            :size="18"
            aria-hidden="true"
          />
          <Lock v-else class="programa__icone" :size="16" aria-hidden="true" />
          <span class="programa__titulo">
            {{ aula.titulo }}
            <span v-if="!aula.idVideo" class="so-leitor-ecra">(para inscritos)</span>
          </span>
          <Etiqueta v-if="aula.idVideo" estado="amostra" />
          <button
            v-if="aula.idVideo"
            type="button"
            class="programa__ver"
            :aria-current="aulaAtual === aula.id ? 'true' : undefined"
            @click="emit('ver', aula)"
          >
            {{ aulaAtual === aula.id ? 'A ver' : 'Ver' }}
            <span class="so-leitor-ecra">a aula "{{ aula.titulo }}"</span>
          </button>
          <span class="texto-pequeno texto-terciario programa__duracao">
            {{ formatarDuracao(aula.duracaoMin) }}
          </span>
        </li>
      </ol>
    </Acordeao>
  </div>
</template>

<style scoped>
.programa {
  border-top: var(--filete);
}

.programa__resumo {
  margin: 0 0 var(--esp-2);
}

.programa__aulas {
  margin: 0;
  padding: 0;
  list-style: none;
}

.programa__aula {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--esp-2) var(--esp-3);
  min-height: var(--alvo-minimo);
  padding: var(--esp-2) 0;
}

.programa__aula + .programa__aula {
  border-top: 1px dashed var(--creme-200);
}

.programa__icone {
  flex: none;
  color: var(--tinta-400);
}

.programa__icone--livre {
  color: var(--ouro-700);
}

.programa__titulo {
  flex: 1 1 12rem;
  min-width: 0;
}

.programa__ver {
  min-height: 36px;
  padding: 0 var(--esp-4);
  border: 1px solid var(--ouro-700);
  border-radius: var(--raio-pilula);
  background: transparent;
  color: var(--ouro-900);
  font: inherit;
  font-size: var(--tamanho-pequeno);
  font-weight: 600;
  cursor: pointer;
}

.programa__ver[aria-current='true'] {
  background: var(--ouro-700);
  color: var(--branco);
}

.programa__duracao {
  margin-left: auto;
  white-space: nowrap;
}
</style>
