<script setup>
// Os meus cursos (DESIGN 12.8). A lista de cursos chega na F7; por agora, o estado vazio.
import { BookOpen } from 'lucide-vue-next';
import Botao from '../../componentes/base/Botao.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
import { useSessao } from '../../stores/sessao.js';

const sessao = useSessao();
</script>

<template>
  <div class="contentor">
    <CabecalhoPagina
      :titulo="sessao.primeiroNome ? `Olá, ${sessao.primeiroNome}` : 'Os meus cursos'"
      subtitulo="Os seus cursos aparecem aqui depois de o pagamento ser confirmado."
    />
    <h2 class="so-leitor-ecra">Os meus cursos</h2>
    <EstadoVazio
      :icone="BookOpen"
      titulo="Ainda não tem cursos"
      texto="Escolha um curso e combine o pagamento connosco pelo WhatsApp."
    >
      <Botao :para="{ name: 'inicio', hash: '#cursos' }">Ver cursos</Botao>
    </EstadoVazio>
  </div>
</template>
