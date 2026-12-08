<script setup>
// Chamada final (DESIGN.md 12.1, ponto 7).
import { computed } from 'vue';
import Botao from '../../../componentes/base/Botao.vue';
import IconeRede from '../../../componentes/marca/IconeRede.vue';
import { useConfiguracoes } from '../../../stores/configuracoes.js';
import { linkWhatsapp } from '../../../utilitarios/whatsapp.js';

const configuracoes = useConfiguracoes();
const ligacaoWhatsapp = computed(() =>
  configuracoes.whatsapp
    ? linkWhatsapp(configuracoes.whatsapp, 'Olá! Gostava de saber mais sobre os cursos.')
    : null,
);
</script>

<template>
  <section class="chamada" aria-labelledby="titulo-chamada">
    <div class="contentor chamada__conteudo">
      <h2 id="titulo-chamada" class="chamada__titulo">Pronta ou pronto para começar?</h2>
      <p class="texto-secundario">Escolha um curso ou fale connosco para saber mais.</p>
      <div class="chamada__acoes">
        <Botao :para="{ name: 'inicio', hash: '#cursos' }">Ver cursos</Botao>
        <Botao v-if="ligacaoWhatsapp" variante="whatsapp" :href="ligacaoWhatsapp" nova-janela>
          <template #icone><IconeRede rede="whatsapp" /></template>
          Falar no WhatsApp
        </Botao>
      </div>
    </div>
  </section>
</template>

<style scoped>
.chamada {
  padding-block: var(--esp-12);
  background: var(--creme-100);
}

.chamada__conteudo {
  display: grid;
  justify-items: center;
  gap: var(--esp-3);
  text-align: center;
}

.chamada__acoes {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--esp-3);
  margin-top: var(--esp-4);
}
</style>
