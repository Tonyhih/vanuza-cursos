<script setup>
// Layout público: cabeçalho, conteúdo, rodapé e botão flutuante de WhatsApp.
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import CabecalhoPublico from '../componentes/layout/CabecalhoPublico.vue';
import Rodape from '../componentes/layout/Rodape.vue';
import BotaoWhatsappFlutuante from '../componentes/layout/BotaoWhatsappFlutuante.vue';

const route = useRoute();
const mostrarWhatsapp = computed(() => !route.meta.semWhatsapp);
</script>

<template>
  <CabecalhoPublico />
  <main id="conteudo" class="conteudo-principal" tabindex="-1">
    <slot />
  </main>
  <Rodape />
  <BotaoWhatsappFlutuante v-if="mostrarWhatsapp" />
</template>
