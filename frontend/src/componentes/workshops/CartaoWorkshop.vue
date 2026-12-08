<script setup>
// Cartão de workshop (DESIGN.md 6.3): imagem 3:2 com o crachá de data, título, local e "desde
// 15.000 Kz". Esgotado: etiqueta e imagem dessaturada. Todo o cartão é clicável (uma só ligação).
import { computed, ref } from 'vue';
import { CalendarDays, MapPin } from 'lucide-vue-next';
import Cartao from '../base/Cartao.vue';
import Etiqueta from '../base/Etiqueta.vue';
import CrachaData from '../marca/CrachaData.vue';
import { formatarKz } from '../../utilitarios/formatar.js';

const props = defineProps({
  /** WorkshopCartao (API.md 5). */
  workshop: { type: Object, required: true },
  /** Nível do título: 3 debaixo de um h2, 2 debaixo do h1. */
  nivel: { type: Number, default: 3, validator: (valor) => [2, 3].includes(valor) },
});

const imagemFalhou = ref(false);
const local = computed(() =>
  [props.workshop.local?.nome, props.workshop.local?.cidade].filter(Boolean).join(', '),
);
const etiqueta = computed(() => {
  if (props.workshop.estado === 'cancelado') return 'cancelado';
  if (props.workshop.estado === 'encerrado') return 'encerrado';
  return props.workshop.esgotado ? 'esgotado' : null;
});
</script>

<template>
  <Cartao
    como="article"
    interativo
    class="cartao-workshop"
    :class="{ 'cartao-workshop--apagado': etiqueta }"
  >
    <div class="cartao-workshop__imagem">
      <img
        v-if="workshop.imagemUrl && !imagemFalhou"
        :src="workshop.imagemUrl"
        alt=""
        width="480"
        height="320"
        loading="lazy"
        decoding="async"
        @error="imagemFalhou = true"
      />
      <CalendarDays v-else :size="48" :stroke-width="1.25" aria-hidden="true" />
      <CrachaData :data="workshop.data" class="cartao-workshop__data" />
    </div>
    <div class="cartao-workshop__corpo">
      <div class="cartao-workshop__topo">
        <p class="texto-etiqueta cartao-workshop__tipo">Workshop presencial</p>
        <Etiqueta v-if="etiqueta" :estado="etiqueta" />
      </div>
      <component :is="`h${nivel}`" class="texto-h3 cartao-workshop__titulo">
        <RouterLink
          :to="{ name: 'workshop', params: { slug: workshop.slug } }"
          class="cartao-workshop__ligacao"
        >
          {{ workshop.titulo }}
        </RouterLink>
      </component>
      <p class="texto-secundario cartao-workshop__resumo">{{ workshop.resumo }}</p>
      <p v-if="local" class="cartao-workshop__local texto-pequeno">
        <MapPin :size="16" aria-hidden="true" />
        {{ local }}
      </p>
      <p v-if="Number.isInteger(workshop.precoMinimoKz)" class="cartao-workshop__preco">
        <span class="texto-pequeno texto-secundario">desde </span>
        <span class="texto-preco">{{ formatarKz(workshop.precoMinimoKz) }}</span>
      </p>
    </div>
  </Cartao>
</template>

<style scoped>
.cartao-workshop {
  height: 100%;
}

.cartao-workshop__imagem {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 3 / 2;
  background: var(--creme-100);
  color: var(--ouro-600);
}

.cartao-workshop__imagem img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cartao-workshop--apagado .cartao-workshop__imagem img {
  filter: grayscale(1);
  opacity: 0.8;
}

.cartao-workshop__data {
  position: absolute;
  top: var(--esp-4);
  left: var(--esp-4);
  box-shadow: var(--sombra-1);
}

.cartao-workshop__corpo {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--esp-2);
  padding: var(--esp-6);
}

.cartao-workshop__topo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--esp-2);
}

.cartao-workshop__tipo {
  margin: 0;
  color: var(--ouro-700);
}

.cartao-workshop__titulo,
.cartao-workshop__resumo,
.cartao-workshop__local {
  margin: 0;
}

.cartao-workshop__ligacao {
  color: var(--tinta-900);
  text-decoration: none;
}

.cartao-workshop__ligacao::after {
  content: '';
  position: absolute;
  inset: 0;
}

.cartao-workshop__ligacao:focus-visible {
  outline: none;
}

.cartao-workshop:has(.cartao-workshop__ligacao:focus-visible) {
  outline: 3px solid var(--ouro-600);
  outline-offset: 3px;
}

.cartao-workshop__resumo {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.cartao-workshop__local {
  display: flex;
  align-items: center;
  gap: var(--esp-1);
  color: var(--tinta-700);
}

.cartao-workshop__local svg {
  flex: none;
  color: var(--ouro-700);
}

.cartao-workshop__preco {
  margin: auto 0 0;
  padding-top: var(--esp-2);
}
</style>
