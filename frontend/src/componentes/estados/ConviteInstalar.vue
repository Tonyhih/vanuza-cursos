<script setup>
// Convite para instalar a aplicação, a partir da 2.ª visita (PRD RF-59).
import { Share, Smartphone } from 'lucide-vue-next';
import Botao from '../base/Botao.vue';
import FaixaPwa from './FaixaPwa.vue';
import { useInstalacao } from '../../pwa/instalacao.js';

const { mostrar, modo, instalar, dispensar } = useInstalacao();
</script>

<template>
  <FaixaPwa v-if="mostrar" rotulo-fechar="Dispensar o convite para instalar" @fechar="dispensar">
    <template #icone><Smartphone :size="20" /></template>
    <p v-if="modo === 'botao'">
      <strong>Instale a Vanuza Cursos</strong> no ecrã inicial para abrir mais depressa.
    </p>
    <p v-else>
      <strong>Instale a Vanuza Cursos:</strong> toque em Partilhar
      <Share :size="16" class="convite__partilhar" aria-hidden="true" />
      e depois em "Adicionar ao ecrã principal".
    </p>
    <template v-if="modo === 'botao'" #acoes>
      <Botao variante="secundario" @click="instalar">Instalar</Botao>
    </template>
  </FaixaPwa>
</template>

<style scoped>
.convite__partilhar {
  display: inline-block;
  vertical-align: -3px;
  color: var(--ouro-700);
}
</style>
