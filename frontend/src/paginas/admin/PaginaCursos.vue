<script setup>
// Admin › Cursos (DESIGN 12.11 e 6.8): lista por ordem do catálogo, filtro por estado; no
// telemóvel cada linha vira cartão.
import { computed, onMounted, ref, watch } from 'vue';
import { BookOpen, Plus } from 'lucide-vue-next';
import Botao from '../../componentes/base/Botao.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import Etiqueta from '../../componentes/base/Etiqueta.vue';
import Separadores from '../../componentes/base/Separadores.vue';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
import { listarCursos } from '../../api/admin.js';
import { formatarDuracao, formatarKz } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';

const FILTROS = [
  { chave: 'todos', texto: 'Todos' },
  { chave: 'publicado', texto: 'Publicados' },
  { chave: 'rascunho', texto: 'Rascunhos' },
  { chave: 'arquivado', texto: 'Arquivados' },
];

const filtro = ref('todos');
const cursos = ref([]);
const carga = ref('a-carregar');
const erroCarga = ref('');

async function carregar() {
  carga.value = 'a-carregar';
  try {
    cursos.value = await listarCursos(filtro.value === 'todos' ? {} : { estado: filtro.value });
    carga.value = 'pronto';
  } catch (erro) {
    erroCarga.value = mensagemErro(erro);
    carga.value = 'erro';
  }
}

onMounted(carregar);
watch(filtro, carregar);

const textoVazio = computed(() =>
  filtro.value === 'todos'
    ? 'Crie o primeiro curso: os dados, os módulos e as aulas com os vídeos do YouTube.'
    : 'Nenhum curso com este estado.',
);
</script>

<template>
  <div class="cursos">
    <div class="cursos__topo">
      <CabecalhoPagina titulo="Cursos" />
      <Botao :para="{ name: 'admin-curso-novo' }">
        <template #icone><Plus :size="18" aria-hidden="true" /></template>
        Novo curso
      </Botao>
    </div>

    <Separadores v-model="filtro" :separadores="FILTROS" rotulo="Filtrar por estado" />

    <div
      id="painel-lista"
      role="tabpanel"
      :aria-labelledby="`separador-${filtro}`"
      class="cursos__painel"
    >
      <div v-if="carga === 'a-carregar'" aria-busy="true" class="cursos__esqueleto">
        <Esqueleto v-for="n in 3" :key="n" forma="bloco" altura="72px" />
      </div>

      <AvisoEmLinha
        v-else-if="carga === 'erro'"
        tipo="erro"
        titulo="Não foi possível carregar os cursos"
      >
        <p>{{ erroCarga }}</p>
        <Botao variante="secundario" class="cursos__tentar" @click="carregar">Tentar de novo</Botao>
      </AvisoEmLinha>

      <EstadoVazio
        v-else-if="!cursos.length"
        :icone="BookOpen"
        :nivel="2"
        :titulo="filtro === 'todos' ? 'Ainda não há cursos' : 'Sem cursos aqui'"
        :texto="textoVazio"
      >
        <Botao v-if="filtro === 'todos'" :para="{ name: 'admin-curso-novo' }">Criar curso</Botao>
      </EstadoVazio>

      <table v-else class="tabela">
        <caption class="so-leitor-ecra">
          Cursos, por ordem no catálogo
        </caption>
        <thead>
          <tr>
            <th scope="col">Curso</th>
            <th scope="col">Estado</th>
            <th scope="col">Preço</th>
            <th scope="col">Aulas</th>
            <th scope="col">Alunos</th>
            <th scope="col"><span class="so-leitor-ecra">Ações</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="curso in cursos" :key="curso.id">
            <th scope="row" class="tabela__curso">
              <RouterLink :to="{ name: 'admin-curso', params: { id: curso.id } }">
                {{ curso.titulo }}
              </RouterLink>
              <span class="tabela__slug texto-terciario">/cursos/{{ curso.slug }}</span>
              <span v-if="curso.destaque" class="tabela__destaque">Em destaque</span>
            </th>
            <td data-rotulo="Estado"><Etiqueta :estado="curso.estado" /></td>
            <td data-rotulo="Preço">{{ formatarKz(curso.precoKz) }}</td>
            <td data-rotulo="Aulas">
              {{ curso.totalAulas }}
              <span class="texto-terciario">· {{ formatarDuracao(curso.duracaoTotalMin) }}</span>
            </td>
            <td data-rotulo="Alunos">{{ curso.inscricoesAtivas }}</td>
            <td class="tabela__acoes">
              <Botao
                variante="secundario"
                :para="{ name: 'admin-curso', params: { id: curso.id } }"
              >
                Editar<span class="so-leitor-ecra"> {{ curso.titulo }}</span>
              </Botao>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.cursos {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
  max-width: 1080px;
}

.cursos__topo {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--esp-4);
  padding-bottom: var(--esp-2);
}

.cursos__painel {
  padding-top: var(--esp-4);
}

.cursos__esqueleto {
  display: grid;
  gap: var(--esp-3);
}

.cursos__tentar {
  margin-top: var(--esp-2);
}

/* Tabela (DESIGN 6.8): cabeçalho creme-100, linhas de 56 px, filete creme-200. */
.tabela {
  width: 100%;
  border-collapse: collapse;
}

.tabela thead {
  display: none;
}

.tabela tr {
  display: grid;
  gap: var(--esp-2);
  padding: var(--esp-4);
  margin-bottom: var(--esp-3);
  background: var(--branco);
  border: var(--filete);
  border-radius: var(--raio-m);
}

.tabela th,
.tabela td {
  text-align: left;
  font-weight: 400;
}

.tabela td[data-rotulo] {
  display: flex;
  gap: var(--esp-2);
  align-items: center;
}

.tabela td[data-rotulo]::before {
  content: attr(data-rotulo) ':';
  min-width: 64px;
  color: var(--tinta-500);
  font-size: var(--tamanho-pequeno);
}

.tabela__curso {
  display: grid;
  gap: var(--esp-1);
}

.tabela__curso a {
  font-weight: 600;
}

.tabela__slug {
  font-size: var(--tamanho-pequeno);
  overflow-wrap: anywhere;
}

.tabela__destaque {
  font-size: var(--tamanho-etiqueta);
  font-weight: 600;
  color: var(--ouro-700);
}

.tabela__acoes {
  margin-top: var(--esp-2);
}

@media (min-width: 900px) {
  .tabela thead {
    display: table-header-group;
  }

  .tabela thead th {
    padding: var(--esp-3) var(--esp-4);
    background: var(--creme-100);
    font-size: var(--tamanho-pequeno);
    font-weight: 600;
  }

  .tabela tr {
    display: table-row;
    padding: 0;
    margin: 0;
    border: 0;
    border-radius: 0;
  }

  .tabela tbody tr {
    border-bottom: var(--filete);
  }

  .tabela th,
  .tabela td {
    height: 56px;
    padding: var(--esp-3) var(--esp-4);
    vertical-align: middle;
  }

  .tabela td[data-rotulo] {
    display: table-cell;
  }

  .tabela td[data-rotulo]::before {
    content: none;
  }

  .tabela__acoes {
    margin: 0;
    text-align: right;
  }
}
</style>
