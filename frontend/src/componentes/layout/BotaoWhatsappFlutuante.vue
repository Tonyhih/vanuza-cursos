<script setup>
// Botão flutuante de WhatsApp (DESIGN.md 6.8). Escondido em rotas com meta.semWhatsapp.
import { computed } from 'vue';
import IconeRede from '../marca/IconeRede.vue';
import { useConfiguracoes } from '../../stores/configuracoes.js';
import { linkWhatsapp } from '../../utilitarios/whatsapp.js';

const configuracoes = useConfiguracoes();
const ligacao = computed(() =>
  configuracoes.whatsapp ? linkWhatsapp(configuracoes.whatsapp) : null,
);
</script>

<template>
  <a
    v-if="ligacao"
    :href="ligacao"
    class="whatsapp-flutuante"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Falar connosco no WhatsApp (abre noutra janela)"
  >
    <IconeRede rede="whatsapp" :tamanho="28" />
  </a>
</template>

<style scoped>
.whatsapp-flutuante {
  position: fixed;
  right: var(--esp-4);
  bottom: calc(var(--esp-4) + env(safe-area-inset-bottom));
  z-index: 40;
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--whatsapp);
  color: var(--branco);
  box-shadow: var(--sombra-2);
  transition: transform var(--duracao-rapida) var(--curva-saida);
}

@media (hover: hover) {
  .whatsapp-flutuante:hover {
    transform: translateY(-1px);
  }
}
</style>
