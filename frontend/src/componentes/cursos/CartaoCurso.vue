<script setup>
// Cartão de curso (DESIGN.md 6.3): capa 16:9, título, 2 linhas de resumo, aulas e duração, preço.
// Todo o cartão é clicável através da ligação do título (uma só ligação para leitores de ecrã).
import { computed, ref } from 'vue';
import { BookOpen, CirclePlay, Clock } from 'lucide-vue-next';
import Cartao from '../base/Cartao.vue';
import { formatarDuracao, formatarKz } from '../../utilitarios/formatar.js';
import { capaCurso } from '../../utilitarios/youtube.js';

const props = defineProps({
  /** CursoCartao (API.md 5). */
  curso: { type: Object, required: true },
  /** Nível do título: 3 debaixo de um h2 (landing), 2 debaixo do h1 (catálogo). */
  nivel: { type: Number, default: 3, validator: (valor) => [2, 3].includes(valor) },
});

const capa = computed(() => capaCurso(props.curso));
const capaFalhou = ref(false);
const aulas = computed(() =>
  props.curso.totalAulas === 1 ? '1 aula' : `${props.curso.totalAulas} aulas`,
);
</script>

<template>
  <Cartao como="article" interativo class="cartao-curso">
    <div class="cartao-curso__capa">
      <img
        v-if="capa && !capaFalhou"
        :src="capa"
        alt=""
        width="480"
        height="270"
        loading="lazy"
        decoding="async"
        @error="capaFalhou = true"
      />
      <BookOpen v-else :size="48" :stroke-width="1.25" aria-hidden="true" />
    </div>
    <div class="cartao-curso__corpo">
      <p class="texto-etiqueta cartao-curso__tipo">Curso online</p>
      <component :is="`h${nivel}`" class="texto-h3 cartao-curso__titulo">
        <RouterLink
          :to="{ name: 'curso', params: { slug: curso.slug } }"
          class="cartao-curso__ligacao"
        >
          {{ curso.titulo }}
        </RouterLink>
      </component>
      <p class="texto-secundario cartao-curso__resumo">{{ curso.resumo }}</p>
      <ul class="cartao-curso__factos texto-pequeno">
        <li>
          <CirclePlay :size="16" aria-hidden="true" />
          {{ aulas }}
        </li>
        <li v-if="curso.duracaoTotalMin">
          <Clock :size="16" aria-hidden="true" />
          {{ formatarDuracao(curso.duracaoTotalMin) }}
        </li>
      </ul>
      <p class="texto-preco cartao-curso__preco">{{ formatarKz(curso.precoKz) }}</p>
    </div>
  </Cartao>
</template>

<style scoped>
.cartao-curso {
  height: 100%;
}

.cartao-curso__capa {
  display: grid;
  place-items: center;
  aspect-ratio: 16 / 9;
  background: var(--creme-100);
  color: var(--ouro-600);
}

.cartao-curso__capa img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cartao-curso__corpo {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--esp-2);
  padding: var(--esp-6);
}

.cartao-curso__tipo {
  color: var(--ouro-700);
}

.cartao-curso__titulo {
  margin: 0;
}

.cartao-curso__ligacao {
  color: var(--tinta-900);
  text-decoration: none;
}

/* A ligação cobre todo o cartão. */
.cartao-curso__ligacao::after {
  content: '';
  position: absolute;
  inset: 0;
}

.cartao-curso__ligacao:focus-visible {
  outline: none;
}

.cartao-curso:has(.cartao-curso__ligacao:focus-visible) {
  outline: 3px solid var(--ouro-600);
  outline-offset: 3px;
}

.cartao-curso__resumo {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.cartao-curso__factos {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-4);
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--tinta-700);
}

.cartao-curso__factos li {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
}

.cartao-curso__preco {
  margin: auto 0 0;
  padding-top: var(--esp-2);
}
</style>
