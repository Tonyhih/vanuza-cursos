<script setup>
// Ícones das redes sociais configuradas. Redes sem link não aparecem.
import { computed } from 'vue';
import IconeRede from '../marca/IconeRede.vue';
import { REDES } from '../marca/redes.js';
import { ORDEM_REDES } from './ligacoes.js';

const props = defineProps({
  redes: { type: Object, required: true },
  claro: { type: Boolean, default: false },
});

const configuradas = computed(() =>
  ORDEM_REDES.filter((rede) => props.redes[rede]).map((rede) => ({
    rede,
    url: props.redes[rede],
    nome: REDES[rede].nome,
  })),
);
</script>

<template>
  <ul v-if="configuradas.length" class="redes" :class="{ 'redes--claro': claro }">
    <li v-for="item in configuradas" :key="item.rede">
      <a
        :href="item.url"
        target="_blank"
        rel="noopener noreferrer"
        :aria-label="`${item.nome} da Vanuza Cursos (abre noutra janela)`"
      >
        <IconeRede :rede="item.rede" :tamanho="22" />
      </a>
    </li>
  </ul>
</template>

<style scoped>
.redes {
  display: flex;
  gap: var(--esp-2);
  padding: 0;
  margin: 0;
  list-style: none;
}

.redes a {
  display: grid;
  place-items: center;
  width: var(--alvo-minimo);
  height: var(--alvo-minimo);
  border-radius: 50%;
  color: var(--tinta-900);
  transition: color var(--duracao-rapida) var(--curva-saida);
}

.redes--claro a {
  color: var(--ouro-300);
}

.redes--claro a:focus-visible {
  outline-color: var(--ouro-300);
}

@media (hover: hover) {
  .redes a:hover {
    color: var(--ouro-700);
  }

  .redes--claro a:hover {
    color: var(--creme-50);
  }
}
</style>
