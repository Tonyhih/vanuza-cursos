<script setup>
// "Como funciona" (DESIGN.md 12.1, ponto 4): três passos ligados por um filete dourado.
const PASSOS = [
  {
    titulo: 'Escolha',
    texto: 'Veja o programa de cada curso ou as sessões do próximo workshop e faça o seu pedido.',
  },
  {
    titulo: 'Combine o pagamento no WhatsApp',
    texto:
      'Um botão abre a conversa com a referência do pedido. A forma de pagamento combina-se aí.',
  },
  {
    titulo: 'Assista quando quiser',
    texto:
      'Confirmado o pagamento, o curso fica disponível na sua conta, no telemóvel ou no computador.',
  },
];
</script>

<template>
  <section class="secao como" aria-labelledby="titulo-como">
    <div class="contentor">
      <h2 id="titulo-como">Como funciona</h2>
      <hr class="filete-titulo" />
      <ol class="como__passos">
        <li v-for="(passo, indice) in PASSOS" :key="passo.titulo" class="como__passo">
          <span class="como__numero" aria-hidden="true">{{ indice + 1 }}</span>
          <h3>{{ passo.titulo }}</h3>
          <p class="texto-secundario">{{ passo.texto }}</p>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.como__passos {
  display: grid;
  gap: var(--esp-8);
  margin-top: var(--esp-8);
  padding: 0;
  list-style: none;
}

.como__passo {
  position: relative;
  display: grid;
  gap: var(--esp-2);
  padding-left: var(--esp-16);
}

/* Filete vertical entre passos no telemóvel */
.como__passo:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 3.5rem;
  bottom: calc(-1 * var(--esp-6));
  left: 1.25rem;
  border-left: var(--filete-ouro);
}

.como__numero {
  position: absolute;
  top: -0.25rem;
  left: 0;
  font-family: var(--fonte-titulos);
  font-size: 3rem;
  font-weight: 700;
  line-height: 1;
  color: var(--ouro-600);
}

@media (min-width: 900px) {
  .como__passos {
    grid-template-columns: repeat(3, 1fr);
    gap: var(--esp-12);
  }

  .como__passo {
    padding-left: 0;
    padding-top: var(--esp-16);
  }

  /* Filete horizontal entre passos no desktop */
  .como__passo:not(:last-child)::after {
    top: 1.5rem;
    bottom: auto;
    left: 3.5rem;
    right: calc(-1 * var(--esp-8));
    border-left: 0;
    border-top: var(--filete-ouro);
  }
}
</style>
