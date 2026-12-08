<script setup>
// Rodapé (DESIGN.md 12.1, ponto 8): café escuro com a curva dourada no topo.
import { computed } from 'vue';
import CurvaMarca from '../marca/CurvaMarca.vue';
import Logotipo from '../marca/Logotipo.vue';
import ListaRedes from './ListaRedes.vue';
import { useConfiguracoes } from '../../stores/configuracoes.js';
import { formatarTelefone, linkWhatsapp } from '../../utilitarios/whatsapp.js';

const configuracoes = useConfiguracoes();
const ano = new Date().getFullYear();

const telefones = computed(() => configuracoes.contactos.telefones ?? []);
const ligacaoWhatsapp = computed(() =>
  configuracoes.whatsapp ? linkWhatsapp(configuracoes.whatsapp) : null,
);
</script>

<template>
  <footer id="contactos" class="rodape">
    <CurvaMarca cor="var(--cafe-900)" />
    <div class="rodape__corpo">
      <div class="contentor rodape__grelha">
        <div class="rodape__marca">
          <Logotipo claro />
          <p class="rodape__frase">Etiqueta, elegância e confiança para todas as ocasiões.</p>
          <ListaRedes :redes="configuracoes.redes" claro />
        </div>

        <div>
          <h2 class="rodape__titulo">Contactos</h2>
          <ul class="rodape__lista">
            <li v-for="telefone in telefones" :key="telefone">
              <a :href="`tel:${telefone}`">{{ formatarTelefone(telefone) }}</a>
            </li>
            <li v-if="ligacaoWhatsapp">
              <a :href="ligacaoWhatsapp" target="_blank" rel="noopener noreferrer">
                WhatsApp <span class="so-leitor-ecra">(abre noutra janela)</span>
              </a>
            </li>
            <li v-if="configuracoes.contactos.email">
              <a :href="`mailto:${configuracoes.contactos.email}`">
                {{ configuracoes.contactos.email }}
              </a>
            </li>
          </ul>
        </div>

        <nav aria-label="Rodapé">
          <h2 class="rodape__titulo">Informação</h2>
          <ul class="rodape__lista">
            <li><RouterLink :to="{ name: 'inicio', hash: '#cursos' }">Cursos</RouterLink></li>
            <li><RouterLink :to="{ name: 'inicio', hash: '#workshops' }">Workshops</RouterLink></li>
            <li><RouterLink :to="{ name: 'privacidade' }">Política de privacidade</RouterLink></li>
            <li><RouterLink :to="{ name: 'termos' }">Termos de utilização</RouterLink></li>
          </ul>
        </nav>
      </div>
      <p class="contentor rodape__direitos">© {{ ano }} Vanuza Cursos</p>
    </div>
  </footer>
</template>

<style scoped>
.rodape {
  margin-top: var(--espaco-secao);
  color: var(--creme-50);
}

.rodape__corpo {
  margin-top: -1px;
  padding-block: var(--esp-8) calc(var(--esp-8) + env(safe-area-inset-bottom));
  background: var(--cafe-900);
}

.rodape__grelha {
  display: grid;
  gap: var(--esp-8);
}

@media (min-width: 900px) {
  .rodape__grelha {
    grid-template-columns: 2fr 1fr 1fr;
  }
}

.rodape__marca {
  display: grid;
  justify-items: start;
  gap: var(--esp-4);
}

.rodape__frase {
  max-width: 32ch;
  color: var(--creme-200);
}

.rodape__titulo {
  margin-bottom: var(--esp-3);
  font-family: var(--fonte-texto);
  font-size: var(--tamanho-etiqueta);
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--ouro-300);
}

.rodape__lista {
  display: grid;
  gap: var(--esp-1);
  padding: 0;
  list-style: none;
}

.rodape__lista a {
  display: inline-block;
  padding-block: var(--esp-2);
  color: var(--creme-50);
  text-decoration: none;
}

.rodape__lista a:focus-visible {
  outline-color: var(--ouro-300);
}

@media (hover: hover) {
  .rodape__lista a:hover {
    color: var(--ouro-300);
    text-decoration: underline;
  }
}

.rodape__direitos {
  margin-top: var(--esp-8);
  padding-top: var(--esp-4);
  border-top: 1px solid rgb(226 194 126 / 25%);
  color: var(--creme-200);
  font-size: var(--tamanho-pequeno);
}
</style>
