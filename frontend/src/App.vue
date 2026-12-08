<script setup>
// Estrutura geral: faixa offline, "Saltar para o conteúdo", avisos da PWA (nova versão e
// convite para instalar), layout da rota (meta.layout) e toasts.
import { computed, defineAsyncComponent } from 'vue';
import { useRoute } from 'vue-router';
import AvisoNovaVersao from './componentes/estados/AvisoNovaVersao.vue';
import ConviteInstalar from './componentes/estados/ConviteInstalar.vue';
import FaixaOffline from './componentes/estados/FaixaOffline.vue';
import Toasts from './componentes/base/Toasts.vue';
import LayoutPublico from './layouts/LayoutPublico.vue';

// Os layouts que o visitante não vê carregam-se só quando são precisos.
const LayoutFocado = defineAsyncComponent(() => import('./layouts/LayoutFocado.vue'));
const LayoutConta = defineAsyncComponent(() => import('./layouts/LayoutConta.vue'));
const LayoutAdmin = defineAsyncComponent(() => import('./layouts/LayoutAdmin.vue'));
const LayoutLeitor = defineAsyncComponent(() => import('./layouts/LayoutLeitor.vue'));

const LAYOUTS = {
  publico: LayoutPublico,
  focado: LayoutFocado,
  conta: LayoutConta,
  admin: LayoutAdmin,
  leitor: LayoutLeitor,
};

const route = useRoute();
const layout = computed(() => LAYOUTS[route.meta.layout] ?? LayoutPublico);
// O convite não aparece na administração nem durante uma aula.
const convidarInstalar = computed(() => !['admin', 'leitor'].includes(route.meta.layout));
</script>

<template>
  <FaixaOffline />
  <a class="saltar-conteudo" href="#conteudo">Saltar para o conteúdo</a>
  <AvisoNovaVersao />
  <ConviteInstalar v-if="convidarInstalar" />
  <component :is="layout">
    <RouterView />
  </component>
  <Toasts />
</template>

<style>
/* Reserva o ecrã para a página: as páginas carregam-se de forma diferida e o rodapé
   não deve saltar quando chegam (CLS). */
.conteudo-principal {
  min-height: 100vh;
  min-height: 100dvh;
}

.conteudo-principal:focus {
  outline: none;
}
</style>
