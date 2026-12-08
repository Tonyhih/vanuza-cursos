<script setup>
// Perguntas frequentes (DESIGN.md 12.1, ponto 6). Respostas segundo as decisões do PRD.
import Acordeao from '../../../componentes/base/Acordeao.vue';

const PERGUNTAS = [
  {
    pergunta: 'Como pago um curso ou workshop?',
    resposta:
      'Depois de fazer o pedido na plataforma, toque em "Combinar pagamento no WhatsApp". A conversa abre com a referência do pedido e combinamos aí a forma de pagamento. Quando o pagamento é confirmado, o acesso fica disponível na sua conta.',
  },
  {
    pergunta: 'Durante quanto tempo tenho acesso a um curso?',
    resposta:
      'O acesso não tem prazo: pode rever as aulas sempre que quiser, enquanto a plataforma existir.',
  },
  {
    pergunta: 'Recebo um certificado?',
    resposta:
      'Sim. Ao concluir todas as aulas de um curso online, pode descarregar o certificado em PDF, com um código que qualquer pessoa pode verificar.',
  },
  {
    pergunta: 'Posso inscrever os meus filhos nos workshops?',
    resposta:
      'Sim, nas sessões para crianças. A inscrição é feita por um adulto responsável, na sua conta, indicando o nome e a idade de cada participante.',
  },
];
</script>

<template>
  <section class="secao" aria-labelledby="titulo-perguntas">
    <div class="contentor largura-leitura perguntas">
      <h2 id="titulo-perguntas">Perguntas frequentes</h2>
      <hr class="filete-titulo" />
      <div class="perguntas__lista">
        <Acordeao v-for="item in PERGUNTAS" :key="item.pergunta" :titulo="item.pergunta">
          <p>{{ item.resposta }}</p>
        </Acordeao>
      </div>
    </div>
  </section>
</template>

<style scoped>
.perguntas {
  margin-inline: auto;
}

.perguntas__lista {
  margin-top: var(--esp-6);
  border-top: var(--filete);
}
</style>
