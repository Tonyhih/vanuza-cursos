<script setup>
// Admin › Alunos (T8.6): pesquisa por nome, e-mail ou telefone; tabela no desktop, cartões no
// telemóvel (tabela.css). Cada linha abre a ficha do aluno.
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Search, UsersRound, X } from 'lucide-vue-next';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import Botao from '../../componentes/base/Botao.vue';
import Campo from '../../componentes/base/Campo.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import Etiqueta from '../../componentes/base/Etiqueta.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
import { listarAlunos } from '../../api/admin.js';
import { formatarData } from '../../utilitarios/formatar.js';
import { formatarTelefone } from '../../utilitarios/whatsapp.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';

const route = useRoute();
const router = useRouter();

const pesquisa = ref(String(route.query.q ?? ''));
const pesquisaAtiva = ref(pesquisa.value);
const pagina = ref(1);
const alunos = ref([]);
const paginacao = ref(null);
const carga = ref('a-carregar');
const erroCarga = ref('');

const comPesquisa = computed(() => Boolean(pesquisaAtiva.value));

async function carregar() {
  carga.value = 'a-carregar';
  try {
    const resposta = await listarAlunos({ q: pesquisaAtiva.value, pagina: pagina.value });
    alunos.value = resposta.dados;
    paginacao.value = resposta.paginacao;
    carga.value = 'pronto';
  } catch (falha) {
    erroCarga.value = mensagemErro(falha);
    carga.value = 'erro';
  }
}

function pesquisar() {
  pesquisaAtiva.value = pesquisa.value.trim();
  pagina.value = 1;
  router.replace({ query: pesquisaAtiva.value ? { q: pesquisaAtiva.value } : {} });
  carregar();
}

function limparPesquisa() {
  pesquisa.value = '';
  pesquisar();
}

function mudarPagina(nova) {
  pagina.value = nova;
  carregar();
}

const cursosTexto = (n) => (n === 1 ? '1 curso' : `${n} cursos`);

onMounted(carregar);
</script>

<template>
  <div class="alunos">
    <CabecalhoPagina titulo="Alunos" />

    <form class="alunos__pesquisa" role="search" @submit.prevent="pesquisar">
      <Campo
        v-model="pesquisa"
        nome="pesquisa"
        rotulo="Procurar aluno"
        ajuda="Nome, e-mail ou telefone."
        autocomplete="off"
        :maxlength="80"
      />
      <div class="alunos__botoes">
        <Botao tipo="submit">
          <template #icone><Search :size="18" aria-hidden="true" /></template>
          Procurar
        </Botao>
        <Botao v-if="comPesquisa" variante="terciario" @click="limparPesquisa">
          <template #icone><X :size="18" aria-hidden="true" /></template>
          Limpar
        </Botao>
      </div>
    </form>

    <p v-if="comPesquisa" class="texto-secundario alunos__resultado" role="status">
      Resultados para "{{ pesquisaAtiva }}".
    </p>

    <div v-if="carga === 'a-carregar'" aria-busy="true" class="alunos__esqueleto">
      <Esqueleto v-for="n in 3" :key="n" forma="bloco" altura="64px" />
    </div>

    <AvisoEmLinha
      v-else-if="carga === 'erro'"
      tipo="erro"
      titulo="Não foi possível carregar os alunos"
    >
      <p>{{ erroCarga }}</p>
      <Botao variante="secundario" class="alunos__tentar" @click="carregar">Tentar de novo</Botao>
    </AvisoEmLinha>

    <EstadoVazio
      v-else-if="!alunos.length"
      :icone="UsersRound"
      :nivel="2"
      :titulo="comPesquisa ? 'Nenhum aluno encontrado' : 'Ainda não há alunos'"
      :texto="
        comPesquisa
          ? 'Confirme o nome, o e-mail ou o telefone.'
          : 'As pessoas aparecem aqui quando criam conta no site.'
      "
    />

    <template v-else>
      <table class="tabela">
        <caption class="so-leitor-ecra">
          Alunos
        </caption>
        <thead>
          <tr>
            <th scope="col">Nome</th>
            <th scope="col">Contactos</th>
            <th scope="col">Cursos</th>
            <th scope="col">Conta criada</th>
            <th scope="col">Estado</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="aluno in alunos" :key="aluno.id">
            <th scope="row">
              <RouterLink
                :to="{ name: 'admin-aluno', params: { id: aluno.id } }"
                class="tabela__nome"
              >
                {{ aluno.nome }}
              </RouterLink>
            </th>
            <td data-rotulo="Contactos">
              <span class="tabela__empilhado">
                <span class="tabela__quebra">{{ aluno.email }}</span>
                <span class="texto-terciario texto-pequeno tabela__telefone">
                  {{ formatarTelefone(aluno.telefone) }}
                </span>
              </span>
            </td>
            <td data-rotulo="Cursos">{{ cursosTexto(aluno.cursosAtivos) }}</td>
            <td data-rotulo="Conta criada">{{ formatarData(aluno.criadoEm) }}</td>
            <td data-rotulo="Estado">
              <Etiqueta v-if="aluno.ativo" estado="confirmado" texto="Ativa" />
              <Etiqueta v-else estado="cancelado" texto="Desativada" />
            </td>
          </tr>
        </tbody>
      </table>

      <nav
        v-if="paginacao && paginacao.totalPaginas > 1"
        class="alunos__paginas"
        aria-label="Páginas"
      >
        <Botao variante="secundario" :desativado="pagina <= 1" @click="mudarPagina(pagina - 1)">
          Anterior
        </Botao>
        <span class="texto-pequeno">Página {{ pagina }} de {{ paginacao.totalPaginas }}</span>
        <Botao
          variante="secundario"
          :desativado="pagina >= paginacao.totalPaginas"
          @click="mudarPagina(pagina + 1)"
        >
          Seguinte
        </Botao>
      </nav>
    </template>
  </div>
</template>

<style src="./tabela.css"></style>

<style scoped>
.alunos {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
  max-width: 1180px;
}

.alunos__pesquisa {
  display: grid;
  gap: var(--esp-3);
  padding: var(--esp-6);
  border: var(--filete);
  border-radius: var(--raio-l);
  background: var(--branco);
}

.alunos__botoes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-3);
}

@media (min-width: 900px) {
  .alunos__pesquisa {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
  }
}

.alunos__resultado {
  margin: 0;
}

.alunos__esqueleto {
  display: grid;
  gap: var(--esp-3);
}

.alunos__tentar {
  margin-top: var(--esp-2);
}

.tabela__nome {
  color: var(--tinta-900);
  font-weight: 600;
}

.tabela__empilhado {
  display: inline-grid;
  gap: 2px;
  min-width: 0;
}

.tabela__quebra {
  overflow-wrap: anywhere;
}

.tabela__telefone {
  white-space: nowrap;
}

.alunos__paginas {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--esp-4);
  margin-top: var(--esp-6);
}
</style>
