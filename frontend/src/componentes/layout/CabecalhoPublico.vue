<script setup>
// Cabeçalho público (DESIGN.md 7.1): fixo, ganha sombra ao fazer scroll; menu em ecrã inteiro no telemóvel.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { Menu, X } from 'lucide-vue-next';
import Logotipo from '../marca/Logotipo.vue';
import ListaRedes from './ListaRedes.vue';
import { LIGACOES_PUBLICAS } from './ligacoes.js';
import { useConfiguracoes } from '../../stores/configuracoes.js';
import { useSessao } from '../../stores/sessao.js';
import { areaInicial } from '../../router/guardas.js';
import Botao from '../base/Botao.vue';

const configuracoes = useConfiguracoes();
const route = useRoute();
const sessao = useSessao();

// "Entrar" ou "A minha área" (DESIGN.md 7.1).
const acaoConta = computed(() =>
  sessao.autenticado
    ? { texto: 'A minha área', para: areaInicial(sessao) }
    : { texto: 'Entrar', para: { name: 'entrar' } },
);

const menuAberto = ref(false);
const comSombra = ref(false);
const botaoMenu = ref(null);
const primeiraLigacao = ref(null);

async function abrirMenu() {
  menuAberto.value = true;
  document.body.style.overflow = 'hidden';
  await nextTick();
  primeiraLigacao.value?.[0]?.$el?.focus();
}

function fecharMenu({ devolverFoco = true } = {}) {
  if (!menuAberto.value) return;
  menuAberto.value = false;
  document.body.style.overflow = '';
  if (devolverFoco) botaoMenu.value?.focus();
}

function aoTeclar(evento) {
  if (evento.key === 'Escape') fecharMenu();
}

function aoFazerScroll() {
  comSombra.value = window.scrollY > 4;
}

watch(
  () => route.fullPath,
  () => fecharMenu({ devolverFoco: false }),
);

onMounted(() => window.addEventListener('scroll', aoFazerScroll, { passive: true }));
onBeforeUnmount(() => {
  window.removeEventListener('scroll', aoFazerScroll);
  document.body.style.overflow = '';
});
</script>

<template>
  <header class="cabecalho" :class="{ 'cabecalho--sombra': comSombra }">
    <div class="contentor cabecalho__barra">
      <RouterLink :to="{ name: 'inicio' }" class="cabecalho__logo">
        <Logotipo />
      </RouterLink>

      <nav class="cabecalho__nav" aria-label="Principal">
        <RouterLink
          v-for="ligacao in LIGACOES_PUBLICAS"
          :key="ligacao.texto"
          :to="ligacao.para"
          class="cabecalho__ligacao"
        >
          {{ ligacao.texto }}
        </RouterLink>
        <Botao variante="secundario" :para="acaoConta.para" class="cabecalho__conta">
          {{ acaoConta.texto }}
        </Botao>
      </nav>

      <button
        ref="botaoMenu"
        type="button"
        class="cabecalho__menu"
        aria-controls="menu-movel"
        :aria-expanded="menuAberto ? 'true' : 'false'"
        @click="abrirMenu"
      >
        <Menu :size="22" aria-hidden="true" />
        Menu
      </button>
    </div>

    <div
      v-if="menuAberto"
      id="menu-movel"
      class="menu-movel"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      @keydown="aoTeclar"
    >
      <div class="contentor menu-movel__topo">
        <Logotipo />
        <button type="button" class="cabecalho__menu" @click="fecharMenu()">
          <X :size="22" aria-hidden="true" />
          Fechar
        </button>
      </div>
      <nav class="contentor menu-movel__nav" aria-label="Principal">
        <RouterLink
          v-for="ligacao in LIGACOES_PUBLICAS"
          :key="ligacao.texto"
          ref="primeiraLigacao"
          :to="ligacao.para"
          class="menu-movel__ligacao"
          @click="fecharMenu({ devolverFoco: false })"
        >
          {{ ligacao.texto }}
        </RouterLink>
      </nav>
      <div class="contentor menu-movel__conta">
        <Botao :para="acaoConta.para" largura-total @click="fecharMenu({ devolverFoco: false })">
          {{ acaoConta.texto }}
        </Botao>
      </div>
      <div class="contentor menu-movel__redes">
        <ListaRedes :redes="configuracoes.redes" />
      </div>
    </div>
  </header>
</template>

<style scoped>
.cabecalho {
  position: sticky;
  top: 0;
  z-index: 50;
  background: var(--creme-50);
  transition: box-shadow var(--duracao-media) var(--curva-saida);
}

.cabecalho--sombra {
  box-shadow: var(--sombra-1);
}

.cabecalho__barra {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--esp-4);
  min-height: 64px;
}

.cabecalho__logo {
  text-decoration: none;
}

.cabecalho__nav {
  display: none;
  gap: var(--esp-6);
}

.cabecalho__ligacao {
  padding-block: var(--esp-2);
  color: var(--tinta-900);
  font-weight: 500;
  text-decoration: none;
  border-bottom: 2px solid transparent;
}

@media (hover: hover) {
  .cabecalho__ligacao:hover {
    color: var(--ouro-700);
  }
}

.cabecalho__menu {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-2);
  min-height: var(--alvo-minimo);
  padding-inline: var(--esp-3);
  border: 0;
  border-radius: var(--raio-s);
  background: transparent;
  font-weight: 500;
  cursor: pointer;
}

@media (min-width: 900px) {
  .cabecalho__nav {
    display: flex;
    align-items: center;
  }

  .cabecalho__menu {
    display: none;
  }
}

.menu-movel {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: grid;
  grid-template-rows: auto 1fr auto auto;
  background: var(--creme-50);
  padding-bottom: env(safe-area-inset-bottom);
  overflow-y: auto;
  animation: aparecer var(--duracao-media) var(--curva-saida);
}

.menu-movel__topo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 64px;
}

.menu-movel__nav {
  display: grid;
  align-content: start;
  gap: var(--esp-2);
  padding-top: var(--esp-8);
}

.menu-movel__ligacao {
  padding-block: var(--esp-2);
  color: var(--tinta-900);
  font-family: var(--fonte-titulos);
  font-size: 1.75rem;
  font-weight: 700;
  text-decoration: none;
}

.menu-movel__conta {
  padding-block: var(--esp-6);
}

.menu-movel__redes {
  padding-block: var(--esp-6);
  border-top: var(--filete);
}

@keyframes aparecer {
  from {
    opacity: 0;
  }
}
</style>
