<script setup>
// "Sobre a formadora" (DESIGN.md 12.1, ponto 5). Texto e fotografia vêm das configurações.
import RetratoProvisorio from '../../../componentes/marca/RetratoProvisorio.vue';
import { useConfiguracoes } from '../../../stores/configuracoes.js';

const configuracoes = useConfiguracoes();
</script>

<template>
  <section id="sobre" class="secao sobre" aria-labelledby="titulo-sobre">
    <div class="contentor sobre__grelha">
      <RetratoProvisorio
        class="sobre__retrato"
        :src="configuracoes.sobre.fotoUrl"
        alt="Fotografia da formadora"
      />
      <div class="sobre__texto">
        <h2 id="titulo-sobre">{{ configuracoes.sobre.titulo || 'Sobre a formadora' }}</h2>
        <hr class="filete-titulo" />
        <p class="texto-corpo-lg texto-secundario largura-leitura">
          {{
            configuracoes.sobre.texto ||
            'Cursos de etiqueta, protocolo e boas maneiras, online e em workshops presenciais, com proximidade e elegância.'
          }}
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.sobre {
  background: var(--creme-100);
}

.sobre__grelha {
  display: grid;
  gap: var(--esp-8);
  align-items: center;
}

.sobre__retrato {
  max-width: 360px;
}

.sobre__texto {
  display: grid;
  gap: var(--esp-4);
}

.sobre__texto p {
  white-space: pre-line;
}

@media (min-width: 900px) {
  .sobre__grelha {
    grid-template-columns: 5fr 7fr;
    gap: var(--esp-16);
  }
}
</style>
