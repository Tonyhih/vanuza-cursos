<script setup>
// As minhas inscrições em workshops (DESIGN 12.8). A lista chega na F10.
import { CalendarDays } from 'lucide-vue-next';
import Botao from '../../componentes/base/Botao.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
</script>

<template>
  <div class="contentor">
    <CabecalhoPagina titulo="Workshops" />
    <EstadoVazio
      :nivel="2"
      :icone="CalendarDays"
      titulo="Ainda não se inscreveu num workshop"
      texto="Os workshops presenciais têm lugares limitados."
    >
      <Botao :para="{ name: 'inicio', hash: '#workshops' }">Ver workshops</Botao>
    </EstadoVazio>
  </div>
</template>
