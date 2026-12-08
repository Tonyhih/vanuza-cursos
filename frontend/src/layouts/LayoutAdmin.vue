<script setup>
// Administração (DESIGN.md 7.3): barra lateral de 240 px no desktop; gaveta no telemóvel.
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { ExternalLink, LogOut, Menu, X } from 'lucide-vue-next';
import Logotipo from '../componentes/marca/Logotipo.vue';
import IconeNavegacao from '../componentes/layout/IconeNavegacao.vue';
import { LIGACOES_ADMIN } from '../componentes/layout/ligacoes.js';
import { useSair } from '../composables/useSair.js';

const route = useRoute();
const sair = useSair();
const gavetaAberta = ref(false);

watch(
  () => route.fullPath,
  () => (gavetaAberta.value = false),
);
</script>

<template>
  <div class="admin">
    <header class="admin__topo-movel">
      <button
        type="button"
        class="admin__botao-menu"
        aria-controls="admin-lateral"
        :aria-expanded="gavetaAberta ? 'true' : 'false'"
        @click="gavetaAberta = true"
      >
        <Menu :size="22" aria-hidden="true" />
        Menu
      </button>
      <span class="admin__titulo-movel">{{ route.meta.titulo }}</span>
    </header>

    <div v-if="gavetaAberta" class="admin__veu" aria-hidden="true" @click="gavetaAberta = false" />

    <aside
      id="admin-lateral"
      class="admin__lateral"
      :class="{ 'admin__lateral--aberta': gavetaAberta }"
      aria-label="Administração"
      @keydown.esc="gavetaAberta = false"
    >
      <div class="admin__lateral-topo">
        <Logotipo />
        <button
          v-if="gavetaAberta"
          type="button"
          class="admin__botao-menu"
          aria-label="Fechar menu"
          @click="gavetaAberta = false"
        >
          <X :size="22" aria-hidden="true" />
        </button>
      </div>
      <nav class="admin__nav">
        <RouterLink
          v-for="ligacao in LIGACOES_ADMIN"
          :key="ligacao.icone"
          :to="ligacao.para"
          class="admin__ligacao"
          :active-class="ligacao.exato ? '' : 'admin__ligacao--ativa'"
          exact-active-class="admin__ligacao--ativa"
        >
          <IconeNavegacao :nome="ligacao.icone" :tamanho="20" />
          {{ ligacao.texto }}
        </RouterLink>
      </nav>
      <div class="admin__fundo">
        <RouterLink :to="{ name: 'inicio' }" class="admin__ligacao">
          <ExternalLink :size="20" :stroke-width="1.5" aria-hidden="true" />
          Ver site
        </RouterLink>
        <button type="button" class="admin__ligacao admin__sair" @click="sair">
          <LogOut :size="20" :stroke-width="1.5" aria-hidden="true" />
          Sair
        </button>
      </div>
    </aside>

    <main id="conteudo" class="admin__conteudo" tabindex="-1">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.admin {
  min-height: 100vh;
}

.admin__topo-movel {
  position: sticky;
  top: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: var(--esp-3);
  min-height: 56px;
  padding-inline: var(--esp-2);
  background: var(--creme-50);
  border-bottom: var(--filete);
}

.admin__titulo-movel {
  font-weight: 600;
}

.admin__botao-menu {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-2);
  min-height: var(--alvo-minimo);
  min-width: var(--alvo-minimo);
  padding-inline: var(--esp-2);
  border: 0;
  border-radius: var(--raio-s);
  background: transparent;
  font-weight: 500;
  cursor: pointer;
}

.admin__veu {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgb(31 26 20 / 40%);
}

.admin__lateral {
  position: fixed;
  inset: 0 auto 0 0;
  z-index: 70;
  display: none;
  grid-template-rows: auto 1fr auto;
  width: 240px;
  padding: var(--esp-4);
  background: var(--creme-100);
  border-right: var(--filete);
}

.admin__lateral--aberta {
  display: grid;
}

.admin__lateral-topo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 48px;
  margin-bottom: var(--esp-6);
}

.admin__nav,
.admin__fundo {
  display: grid;
  align-content: start;
  gap: var(--esp-1);
}

.admin__ligacao {
  display: flex;
  align-items: center;
  gap: var(--esp-3);
  min-height: var(--alvo-minimo);
  padding-inline: var(--esp-3);
  border: 0;
  border-radius: var(--raio-s);
  background: transparent;
  color: var(--tinta-700);
  font: inherit;
  font-weight: 500;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}

.admin__ligacao--ativa {
  background: var(--branco);
  color: var(--ouro-700);
}

.admin__conteudo {
  padding: var(--esp-6) var(--esp-4) var(--esp-12);
}

.admin__conteudo:focus {
  outline: none;
}

@media (min-width: 900px) {
  .admin__topo-movel {
    display: none;
  }

  .admin__lateral {
    display: grid;
  }

  .admin__veu {
    display: none;
  }

  .admin__conteudo {
    margin-left: 240px;
    padding: var(--esp-8) var(--esp-12) var(--esp-16);
  }
}

/* Impressão (ex.: lista de inscritos): só o conteúdo, sem navegação. */
@media print {
  .admin__topo-movel,
  .admin__veu,
  .admin__lateral {
    display: none !important;
  }

  .admin__conteudo {
    margin-left: 0;
    padding: 0;
  }
}
</style>
