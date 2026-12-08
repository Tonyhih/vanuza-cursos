<script setup>
// "Nova versão disponível — atualizar" (PRD RF-60).
import { RefreshCw } from 'lucide-vue-next';
import Botao from '../base/Botao.vue';
import FaixaPwa from './FaixaPwa.vue';
import { adiarAtualizacao, atualizar, novaVersao } from '../../pwa/atualizacao.js';
</script>

<template>
  <FaixaPwa v-if="novaVersao" rotulo-fechar="Atualizar mais tarde" @fechar="adiarAtualizacao">
    <template #icone><RefreshCw :size="20" /></template>
    <p><strong>Nova versão disponível.</strong> Atualize para ver as últimas novidades.</p>
    <template #acoes>
      <Botao variante="secundario" @click="atualizar">Atualizar</Botao>
    </template>
  </FaixaPwa>
</template>
