<script setup>
// 404 (DESIGN.md 12.10): mensagem clara e caminhos para continuar. A curva da marca fica no rodapé.
import Botao from '../../componentes/base/Botao.vue';
</script>

<template>
  <section class="nao-encontrada">
    <div class="contentor secao nao-encontrada__conteudo">
      <p class="texto-etiqueta nao-encontrada__codigo">Erro 404</p>
      <h1>Esta página não existe.</h1>
      <p class="texto-secundario">
        Pode ter sido movida, ou o endereço tem um erro. Verifique o endereço ou siga um destes
        caminhos.
      </p>
      <div class="nao-encontrada__acoes">
        <Botao :para="{ name: 'inicio' }">Ir para o início</Botao>
        <Botao variante="secundario" :para="{ name: 'inicio', hash: '#cursos' }">
          Ver cursos
        </Botao>
      </div>
    </div>
  </section>
</template>

<style scoped>
.nao-encontrada__conteudo {
  display: grid;
  justify-items: center;
  gap: var(--esp-4);
  text-align: center;
}

.nao-encontrada__codigo {
  color: var(--ouro-700);
}

.nao-encontrada__acoes {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--esp-3);
  margin-top: var(--esp-4);
}
</style>
