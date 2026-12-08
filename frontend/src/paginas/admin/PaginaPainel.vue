<script setup>
// Painel da administração (DESIGN 12.11). Os indicadores chegam com os pedidos (F6) e os workshops (F10).
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
import { useSessao } from '../../stores/sessao.js';

const sessao = useSessao();
</script>

<template>
  <div class="painel">
    <CabecalhoPagina titulo="Painel" :subtitulo="`Olá, ${sessao.primeiroNome}.`" />
    <AvisoEmLinha tipo="info" titulo="Em construção">
      Os indicadores (pedidos pendentes, alunos, inscrições e receita do mês) aparecem aqui quando
      os pedidos e os workshops estiverem prontos.
    </AvisoEmLinha>
  </div>
</template>

<style scoped>
.painel {
  max-width: 960px;
}
</style>
