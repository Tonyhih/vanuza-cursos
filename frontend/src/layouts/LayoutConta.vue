<script setup>
// Área do aluno (DESIGN.md 7.2): cabeçalho com os destinos no desktop; barra inferior no telemóvel.
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { LogOut } from 'lucide-vue-next';
import Logotipo from '../componentes/marca/Logotipo.vue';
import IconeNavegacao from '../componentes/layout/IconeNavegacao.vue';
import { LIGACOES_CONTA } from '../componentes/layout/ligacoes.js';
import { useSessao } from '../stores/sessao.js';
import { useSair } from '../composables/useSair.js';

const route = useRoute();
const sessao = useSessao();
const sair = useSair();
const mostrarNavInferior = computed(() => !route.meta.semNavAluno);
</script>

<template>
  <header class="conta-topo">
    <div class="contentor conta-topo__barra">
      <RouterLink :to="{ name: 'inicio' }" class="conta-topo__logo">
        <Logotipo />
      </RouterLink>
      <nav class="conta-topo__nav" aria-label="A minha conta">
        <RouterLink
          v-for="ligacao in LIGACOES_CONTA"
          :key="ligacao.icone"
          :to="ligacao.para"
          class="conta-topo__ligacao"
        >
          {{ ligacao.texto }}
        </RouterLink>
      </nav>
      <div class="conta-topo__conta">
        <span class="conta-topo__nome">{{ sessao.primeiroNome }}</span>
        <button type="button" class="conta-topo__sair" @click="sair">
          <LogOut :size="18" aria-hidden="true" />
          Sair
        </button>
      </div>
    </div>
  </header>

  <main
    id="conteudo"
    class="conta-conteudo"
    :class="{ 'conta-conteudo--com-nav': mostrarNavInferior }"
    tabindex="-1"
  >
    <slot />
  </main>

  <nav v-if="mostrarNavInferior" class="nav-inferior" aria-label="A minha conta">
    <RouterLink
      v-for="ligacao in LIGACOES_CONTA"
      :key="ligacao.icone"
      :to="ligacao.para"
      class="nav-inferior__ligacao"
    >
      <IconeNavegacao :nome="ligacao.icone" />
      <span>{{ ligacao.textoCurto }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.conta-topo {
  position: sticky;
  top: 0;
  z-index: 50;
  background: var(--creme-50);
  border-bottom: var(--filete);
}

.conta-topo__barra {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--esp-4);
  min-height: 64px;
}

.conta-topo__logo {
  text-decoration: none;
}

.conta-topo__nav {
  display: none;
  gap: var(--esp-6);
}

.conta-topo__ligacao {
  padding-block: var(--esp-2);
  color: var(--tinta-900);
  font-weight: 500;
  text-decoration: none;
  border-bottom: 2px solid transparent;
}

.conta-topo__ligacao.router-link-active {
  border-bottom-color: var(--ouro-700);
  color: var(--ouro-700);
}

.conta-topo__conta {
  display: flex;
  align-items: center;
  gap: var(--esp-3);
}

.conta-topo__nome {
  display: none;
  font-weight: 500;
}

.conta-topo__sair {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-2);
  min-height: var(--alvo-minimo);
  padding-inline: var(--esp-3);
  border: 0;
  border-radius: var(--raio-s);
  background: transparent;
  color: var(--tinta-700);
  font-weight: 500;
  cursor: pointer;
}

.conta-conteudo {
  min-height: 70vh;
  padding-bottom: var(--esp-12);
}

.conta-conteudo:focus {
  outline: none;
}

/* Espaço para a barra inferior fixa no telemóvel */
.conta-conteudo--com-nav {
  padding-bottom: calc(64px + env(safe-area-inset-bottom) + var(--esp-8));
}

.nav-inferior {
  position: fixed;
  inset: auto 0 0;
  z-index: 40;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  min-height: calc(64px + env(safe-area-inset-bottom));
  padding-bottom: env(safe-area-inset-bottom);
  background: var(--branco);
  border-top: var(--filete);
}

.nav-inferior__ligacao {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 2px;
  color: var(--tinta-500);
  font-size: 0.75rem;
  font-weight: 500;
  text-decoration: none;
}

.nav-inferior__ligacao.router-link-active {
  color: var(--ouro-700);
}

@media (min-width: 900px) {
  .conta-topo__nav,
  .conta-topo__nome {
    display: flex;
  }

  .nav-inferior {
    display: none;
  }

  .conta-conteudo--com-nav {
    padding-bottom: var(--esp-12);
  }
}
</style>
