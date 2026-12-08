<script setup>
// Os meus pedidos (DESIGN 12.8). A lista chega na F6.
import { Receipt } from 'lucide-vue-next';
import Botao from '../../componentes/base/Botao.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
</script>

<template>
  <div class="contentor">
    <CabecalhoPagina titulo="Pedidos" />
    <EstadoVazio
      :nivel="2"
      :icone="Receipt"
      titulo="Ainda não fez pedidos"
      texto="Quando pedir um curso, acompanha aqui o estado do pagamento."
    >
      <Botao :para="{ name: 'inicio', hash: '#cursos' }">Ver cursos</Botao>
    </EstadoVazio>
  </div>
</template>
