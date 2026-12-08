<script setup>
// Admin › Workshops (DESIGN 12.11 e 6.8): lista do mais recente para o mais antigo, filtro por
// estado, ocupação das vagas; no telemóvel cada linha vira cartão.
import { computed, onMounted, ref, watch } from 'vue';
import { CalendarDays, Plus } from 'lucide-vue-next';
import Botao from '../../componentes/base/Botao.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import Etiqueta from '../../componentes/base/Etiqueta.vue';
import Separadores from '../../componentes/base/Separadores.vue';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
import { listarWorkshopsAdmin } from '../../api/admin.js';
import { formatarData } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';

const FILTROS = [
  { chave: 'todos', texto: 'Todos' },
  { chave: 'publicado', texto: 'Publicados' },
  { chave: 'rascunho', texto: 'Rascunhos' },
  { chave: 'encerrado', texto: 'Encerrados' },
  { chave: 'cancelado', texto: 'Cancelados' },
];

const filtro = ref('todos');
const workshops = ref([]);
const carga = ref('a-carregar');
const erroCarga = ref('');

async function carregar() {
  carga.value = 'a-carregar';
  try {
    workshops.value = await listarWorkshopsAdmin(
      filtro.value === 'todos' ? {} : { estado: filtro.value },
    );
    carga.value = 'pronto';
  } catch (erro) {
    erroCarga.value = mensagemErro(erro);
    carga.value = 'erro';
  }
}

onMounted(carregar);
watch(filtro, carregar);

const ocupacao = (workshop) => ({
  ocupadas: workshop.sessoes.reduce((soma, sessao) => soma + sessao.vagasOcupadas, 0),
  vagas: workshop.sessoes.reduce((soma, sessao) => soma + sessao.vagas, 0),
});

const textoVazio = computed(() =>
  filtro.value === 'todos'
    ? 'Crie o primeiro workshop: o dia, o local, os temas e as sessões com preço e vagas.'
    : 'Nenhum workshop com este estado.',
);
</script>

<template>
  <div class="workshops-admin">
    <div class="workshops-admin__topo">
      <CabecalhoPagina titulo="Workshops" />
      <Botao :para="{ name: 'admin-workshop-novo' }">
        <template #icone><Plus :size="18" aria-hidden="true" /></template>
        Novo workshop
      </Botao>
    </div>

    <Separadores
      v-model="filtro"
      :separadores="FILTROS"
      rotulo="Filtrar por estado"
      painel="painel-lista"
    />

    <div
      id="painel-lista"
      role="tabpanel"
      :aria-labelledby="`separador-${filtro}`"
      class="workshops-admin__painel"
    >
      <div v-if="carga === 'a-carregar'" aria-busy="true" class="workshops-admin__esqueleto">
        <Esqueleto v-for="n in 3" :key="n" forma="bloco" altura="72px" />
      </div>

      <AvisoEmLinha
        v-else-if="carga === 'erro'"
        tipo="erro"
        titulo="Não foi possível carregar os workshops"
      >
        <p>{{ erroCarga }}</p>
        <Botao variante="secundario" class="workshops-admin__tentar" @click="carregar">
          Tentar de novo
        </Botao>
      </AvisoEmLinha>

      <EstadoVazio
        v-else-if="!workshops.length"
        :icone="CalendarDays"
        :nivel="2"
        :titulo="filtro === 'todos' ? 'Ainda não há workshops' : 'Sem workshops aqui'"
        :texto="textoVazio"
      >
        <Botao v-if="filtro === 'todos'" :para="{ name: 'admin-workshop-novo' }">
          Criar workshop
        </Botao>
      </EstadoVazio>

      <table v-else class="tabela">
        <caption class="so-leitor-ecra">
          Workshops, do mais recente para o mais antigo
        </caption>
        <thead>
          <tr>
            <th scope="col">Workshop</th>
            <th scope="col">Data</th>
            <th scope="col">Estado</th>
            <th scope="col">Sessões</th>
            <th scope="col">Confirmados</th>
            <th scope="col"><span class="so-leitor-ecra">Ações</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="workshop in workshops" :key="workshop.id">
            <th scope="row" class="tabela__workshop">
              <RouterLink :to="{ name: 'admin-workshop', params: { id: workshop.id } }">
                {{ workshop.titulo }}
              </RouterLink>
              <span class="tabela__local texto-terciario">
                {{ [workshop.local.nome, workshop.local.cidade].join(', ') }}
              </span>
            </th>
            <td data-rotulo="Data">{{ formatarData(workshop.data) }}</td>
            <td data-rotulo="Estado"><Etiqueta :estado="workshop.estado" /></td>
            <td data-rotulo="Sessões">{{ workshop.sessoes.length }}</td>
            <td data-rotulo="Confirmados">
              {{ ocupacao(workshop).ocupadas }}
              <span class="texto-terciario">de {{ ocupacao(workshop).vagas }} vagas</span>
            </td>
            <td class="tabela__acoes">
              <Botao
                variante="secundario"
                :para="{ name: 'admin-workshop', params: { id: workshop.id } }"
              >
                Abrir<span class="so-leitor-ecra">{{ ` ${workshop.titulo}` }}</span>
              </Botao>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style src="./tabela.css"></style>

<style scoped>
.workshops-admin {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
  max-width: 1080px;
}

.workshops-admin__topo {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--esp-4);
  padding-bottom: var(--esp-2);
}

.workshops-admin__painel {
  padding-top: var(--esp-4);
}

.workshops-admin__esqueleto {
  display: grid;
  gap: var(--esp-3);
}

.workshops-admin__tentar {
  margin-top: var(--esp-2);
}

.tabela__workshop a {
  font-weight: 600;
}

.tabela__local {
  display: block;
  margin-top: var(--esp-1);
  font-size: var(--tamanho-pequeno);
  font-weight: 400;
}
</style>
