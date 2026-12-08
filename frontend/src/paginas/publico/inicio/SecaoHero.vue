<script setup>
// Hero da landing page (DESIGN.md 12.1, ponto 1).
import Botao from '../../../componentes/base/Botao.vue';
import CurvaMarca from '../../../componentes/marca/CurvaMarca.vue';
import RetratoProvisorio from '../../../componentes/marca/RetratoProvisorio.vue';
import { useConfiguracoes } from '../../../stores/configuracoes.js';

const configuracoes = useConfiguracoes();
</script>

<template>
  <section class="hero" aria-labelledby="titulo-hero">
    <div class="contentor hero__grelha">
      <div class="hero__texto">
        <p class="texto-etiqueta hero__sobretitulo">Cursos online e workshops</p>
        <h1 id="titulo-hero" class="texto-display">A arte de se apresentar</h1>
        <p class="texto-corpo-lg texto-secundario hero__frase">
          Etiqueta social, etiqueta à mesa e boas maneiras: aulas em vídeo para ver ao seu ritmo e
          workshops presenciais para praticar.
        </p>
        <div class="hero__acoes">
          <Botao :para="{ name: 'inicio', hash: '#cursos' }">Ver cursos</Botao>
          <Botao variante="secundario" :para="{ name: 'inicio', hash: '#workshops' }">
            Próximo workshop
          </Botao>
        </div>
      </div>
      <RetratoProvisorio
        class="hero__retrato"
        :src="configuracoes.sobre.fotoUrl"
        alt="Retrato da formadora da Vanuza Cursos"
      />
    </div>
    <CurvaMarca class="hero__curva" cor="var(--creme-100)" />
  </section>
</template>

<style scoped>
.hero {
  padding-top: var(--esp-8);
}

.hero__grelha {
  display: grid;
  gap: var(--esp-8);
}

.hero__texto {
  display: grid;
  gap: var(--esp-4);
  align-content: center;
}

.hero__sobretitulo {
  color: var(--ouro-700);
}

.hero__frase {
  max-width: 34rem;
}

.hero__acoes {
  display: grid;
  gap: var(--esp-3);
  margin-top: var(--esp-4);
}

.hero__retrato {
  order: -1;
  max-height: 300px;
}

.hero__curva {
  margin-top: var(--esp-8);
}

@media (min-width: 600px) {
  .hero__grelha {
    grid-template-columns: 1fr 1fr;
    align-items: center;
  }

  .hero__retrato {
    order: 0;
    max-height: none;
  }

  .hero__acoes {
    display: flex;
    flex-wrap: wrap;
  }
}

@media (min-width: 900px) {
  .hero {
    padding-top: var(--esp-12);
  }

  .hero__grelha {
    grid-template-columns: 5fr 7fr;
    gap: var(--esp-12);
  }

  .hero__retrato {
    justify-self: end;
    width: min(100%, 460px);
  }
}
</style>
