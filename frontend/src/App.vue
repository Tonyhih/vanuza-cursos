<script setup>
// Estrutura geral: faixa offline, "Saltar para o conteúdo", layout público, toasts.
// Os layouts do aluno e da administração chegam em F4 (meta.layout).
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import FaixaOffline from './componentes/estados/FaixaOffline.vue';
import CabecalhoPublico from './componentes/layout/CabecalhoPublico.vue';
import Rodape from './componentes/layout/Rodape.vue';
import BotaoWhatsappFlutuante from './componentes/layout/BotaoWhatsappFlutuante.vue';
import Toasts from './componentes/base/Toasts.vue';

const route = useRoute();
const mostrarWhatsapp = computed(() => !route.meta.semWhatsapp);
</script>

<template>
  <FaixaOffline />
  <a class="saltar-conteudo" href="#conteudo">Saltar para o conteúdo</a>
  <CabecalhoPublico />
  <main id="conteudo" tabindex="-1">
    <RouterView />
  </main>
  <Rodape />
  <BotaoWhatsappFlutuante v-if="mostrarWhatsapp" />
  <Toasts />
</template>

<style>
/* Reserva o ecrã para a página: as páginas carregam-se de forma diferida e o rodapé
   não deve saltar quando chegam (CLS). */
#conteudo {
  min-height: 100vh;
  min-height: 100dvh;
}

#conteudo:focus {
  outline: none;
}
</style>
