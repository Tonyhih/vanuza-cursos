<script setup>
// Separadores (DESIGN.md 6.8): sublinhado ouro-700 de 2 px no ativo. Padrão ARIA "tabs":
// setas mudam de separador; o painel correspondente usa id `painel-<chave>`, ou, num filtro
// sobre uma só lista, o id dado em `painel`.
import { nextTick, ref } from 'vue';

const ativo = defineModel({ type: String, required: true });

defineProps({
  /** [{ chave, texto, contador? }]; contador > 0 mostra um ponto de erro com o número. */
  separadores: { type: Array, required: true },
  rotulo: { type: String, required: true },
  /** Id do painel único que todos os separadores controlam (filtros de uma lista). */
  painel: { type: String, default: null },
});

const botoes = ref([]);

async function mover(indice, separadores) {
  const novo = (indice + separadores.length) % separadores.length;
  ativo.value = separadores[novo].chave;
  await nextTick();
  botoes.value[novo]?.focus();
}
</script>

<template>
  <div class="separadores" role="tablist" :aria-label="rotulo">
    <button
      v-for="(separador, indice) in separadores"
      :id="`separador-${separador.chave}`"
      :key="separador.chave"
      ref="botoes"
      type="button"
      role="tab"
      class="separadores__botao"
      :class="{ 'separadores__botao--ativo': ativo === separador.chave }"
      :aria-selected="ativo === separador.chave ? 'true' : 'false'"
      :aria-controls="painel ?? `painel-${separador.chave}`"
      :tabindex="ativo === separador.chave ? 0 : -1"
      @click="ativo = separador.chave"
      @keydown.right.prevent="mover(indice + 1, separadores)"
      @keydown.left.prevent="mover(indice - 1, separadores)"
      @keydown.home.prevent="mover(0, separadores)"
      @keydown.end.prevent="mover(separadores.length - 1, separadores)"
    >
      {{ separador.texto }}
      <span v-if="separador.contador" class="separadores__contador">
        {{ separador.contador }}
        <span class="so-leitor-ecra">{{ separador.contador === 1 ? 'erro' : 'erros' }}</span>
      </span>
    </button>
  </div>
</template>

<style scoped>
.separadores {
  display: flex;
  gap: var(--esp-2);
  overflow-x: auto;
  border-bottom: var(--filete);
}

.separadores__botao {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-2);
  min-height: var(--alvo-minimo);
  padding: var(--esp-2) var(--esp-4);
  border: 0;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  background: transparent;
  color: var(--tinta-700);
  font: inherit;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
}

.separadores__botao:hover {
  color: var(--tinta-900);
}

.separadores__botao--ativo {
  border-bottom-color: var(--ouro-700);
  color: var(--ouro-700);
  font-weight: 600;
}

.separadores__contador {
  display: inline-grid;
  place-items: center;
  min-width: 20px;
  height: 20px;
  padding-inline: 6px;
  border-radius: var(--raio-pilula);
  background: var(--erro);
  color: var(--branco);
  font-size: var(--tamanho-etiqueta);
  font-weight: 600;
}
</style>
