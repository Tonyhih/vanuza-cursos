<script setup>
// Inscritos de um workshop (DESIGN 12.11): filtro por sessão e por estado; lista imprimível
// (sem navegação nem botões, com cabeçalho do workshop e coluna de presença para assinalar).
import { computed, onMounted, ref, watch } from 'vue';
import { Printer, Users } from 'lucide-vue-next';
import Botao from '../../../componentes/base/Botao.vue';
import Esqueleto from '../../../componentes/base/Esqueleto.vue';
import Etiqueta from '../../../componentes/base/Etiqueta.vue';
import AvisoEmLinha from '../../../componentes/base/AvisoEmLinha.vue';
import EstadoVazio from '../../../componentes/estados/EstadoVazio.vue';
import { listarInscritos } from '../../../api/admin.js';
import { formatarData, formatarHora, formatarTelefone } from '../../../utilitarios/formatar.js';
import { mensagemErro } from '../../../utilitarios/mensagensErro.js';

const props = defineProps({
  /** WorkshopAdmin tal como está gravado (as sessões novas ainda não têm inscritos). */
  workshop: { type: Object, required: true },
});

const ESTADOS = [
  { valor: '', texto: 'Pendentes e confirmados' },
  { valor: 'confirmado', texto: 'Só confirmados' },
  { valor: 'pendente', texto: 'Só pendentes' },
  { valor: 'cancelado', texto: 'Cancelados' },
];

const sessaoId = ref('');
const estado = ref('');
const inscritos = ref([]);
const carga = ref('a-carregar');
const erroCarga = ref('');

const sessoes = computed(() =>
  [...props.workshop.sessoes].sort((a, b) => String(a.inicio).localeCompare(String(b.inicio))),
);
const rotuloSessao = (sessao) => `${sessao.publico} · ${formatarHora(sessao.inicio)}`;
const sessaoEscolhida = computed(() => sessoes.value.find((s) => s.id === sessaoId.value));
const textoEstado = computed(() => ESTADOS.find((e) => e.valor === estado.value).texto);
const local = computed(() =>
  [props.workshop.local.nome, props.workshop.local.endereco, props.workshop.local.cidade]
    .filter(Boolean)
    .join(', '),
);

async function carregar() {
  carga.value = 'a-carregar';
  try {
    inscritos.value = await listarInscritos(props.workshop.id, {
      sessaoId: sessaoId.value || undefined,
      estado: estado.value || undefined,
    });
    carga.value = 'pronto';
  } catch (erro) {
    erroCarga.value = mensagemErro(erro);
    carga.value = 'erro';
  }
}

onMounted(carregar);
watch([sessaoId, estado], carregar);
watch(
  () => props.workshop.id,
  () => {
    sessaoId.value = '';
    carregar();
  },
);

const imprimir = () => window.print();
</script>

<template>
  <section class="inscritos" aria-labelledby="inscritos-titulo">
    <!-- Só no papel: de que lista se trata. -->
    <header class="inscritos__impressao">
      <p class="inscritos__marca">Vanuza Cursos · Lista de inscritos</p>
      <h2 class="inscritos__workshop">{{ workshop.titulo }}</h2>
      <p>{{ formatarData(workshop.data, 'longa') }} · {{ local }}</p>
      <p>
        {{ sessaoEscolhida ? rotuloSessao(sessaoEscolhida) : 'Todas as sessões' }} ·
        {{ textoEstado }}
      </p>
    </header>

    <div class="inscritos__barra nao-imprimir">
      <h2 id="inscritos-titulo" class="inscritos__titulo">Inscritos</h2>
      <div class="inscritos__filtros">
        <div class="inscritos__filtro">
          <label for="inscritos-sessao" class="inscritos__rotulo">Sessão</label>
          <select id="inscritos-sessao" v-model="sessaoId" class="inscritos__select">
            <option value="">Todas as sessões</option>
            <option v-for="sessao in sessoes" :key="sessao.id" :value="sessao.id">
              {{ rotuloSessao(sessao) }}
            </option>
          </select>
        </div>
        <div class="inscritos__filtro">
          <label for="inscritos-estado" class="inscritos__rotulo">Estado</label>
          <select id="inscritos-estado" v-model="estado" class="inscritos__select">
            <option v-for="opcao in ESTADOS" :key="opcao.valor" :value="opcao.valor">
              {{ opcao.texto }}
            </option>
          </select>
        </div>
        <Botao
          variante="secundario"
          :desativado="carga !== 'pronto' || !inscritos.length"
          @click="imprimir"
        >
          <template #icone><Printer :size="18" aria-hidden="true" /></template>
          Imprimir lista
        </Botao>
      </div>
    </div>

    <div v-if="carga === 'a-carregar'" aria-busy="true" class="inscritos__esqueleto">
      <Esqueleto v-for="n in 3" :key="n" forma="bloco" altura="56px" />
    </div>

    <AvisoEmLinha
      v-else-if="carga === 'erro'"
      tipo="erro"
      titulo="Não foi possível carregar os inscritos"
    >
      <p>{{ erroCarga }}</p>
      <Botao variante="secundario" class="inscritos__tentar" @click="carregar">
        Tentar de novo
      </Botao>
    </AvisoEmLinha>

    <EstadoVazio
      v-else-if="!inscritos.length"
      :icone="Users"
      :nivel="3"
      titulo="Sem inscritos"
      :texto="
        estado || sessaoId
          ? 'Ninguém com este filtro.'
          : 'Quando alguém se inscrever, aparece aqui com o contacto do responsável.'
      "
    />

    <template v-else>
      <p class="inscritos__total texto-pequeno" role="status">
        {{ inscritos.length === 1 ? '1 inscrito' : `${inscritos.length} inscritos` }}
      </p>
      <table class="tabela inscritos__tabela">
        <caption class="so-leitor-ecra">
          Inscritos, por sessão e por nome
        </caption>
        <thead>
          <tr>
            <th scope="col" class="inscritos__num">N.º</th>
            <th scope="col">Participante</th>
            <th scope="col">Sessão</th>
            <th scope="col">Responsável</th>
            <th scope="col">Estado</th>
            <th scope="col">Referência</th>
            <th scope="col" class="inscritos__presenca">Presença</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(inscrito, i) in inscritos" :key="inscrito.referencia">
            <td class="inscritos__num" data-rotulo="N.º">{{ i + 1 }}</td>
            <th scope="row" class="inscritos__participante">
              {{ inscrito.participante.nome ?? '—' }}
              <span v-if="Number.isInteger(inscrito.participante.idade)" class="texto-terciario">{{
                `${inscrito.participante.idade} anos`
              }}</span>
            </th>
            <td data-rotulo="Sessão">
              {{ inscrito.sessao ? rotuloSessao(inscrito.sessao) : '—' }}
            </td>
            <td data-rotulo="Responsável">
              <div v-if="inscrito.responsavel" class="inscritos__responsavel">
                <span>{{ inscrito.responsavel.nome }}</span>
                <span v-if="inscrito.responsavel.telefone">
                  {{ formatarTelefone(inscrito.responsavel.telefone) }}
                </span>
                <span class="texto-terciario">{{ inscrito.responsavel.email }}</span>
              </div>
              <template v-else>—</template>
            </td>
            <td data-rotulo="Estado"><Etiqueta :estado="inscrito.estado" /></td>
            <td data-rotulo="Referência">
              <RouterLink
                class="nao-imprimir"
                :to="{ name: 'admin-pedidos', query: { estado: 'todos', q: inscrito.referencia } }"
              >
                {{ inscrito.referencia }}
              </RouterLink>
              <span class="inscritos__so-papel">{{ inscrito.referencia }}</span>
            </td>
            <td class="inscritos__presenca" aria-hidden="true">
              <span class="inscritos__caixa" />
            </td>
          </tr>
        </tbody>
      </table>
    </template>
  </section>
</template>

<style src="../tabela.css"></style>

<style scoped>
.inscritos {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
}

.inscritos__impressao,
.inscritos__presenca,
.inscritos__so-papel {
  display: none;
}

.inscritos__barra {
  display: grid;
  gap: var(--esp-4);
}

.inscritos__titulo {
  font-size: var(--tamanho-h2);
}

.inscritos__filtros {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--esp-3);
}

.inscritos__filtro {
  display: grid;
  gap: var(--esp-1);
  flex: 1 1 200px;
}

.inscritos__rotulo {
  font-size: var(--tamanho-pequeno);
  font-weight: 500;
}

.inscritos__select {
  min-height: var(--altura-controlo);
  padding: 0 var(--esp-3);
  border: 1px solid var(--tinta-500);
  border-radius: var(--raio-m);
  background: var(--branco);
  color: var(--tinta-900);
  font: inherit;
  font-size: 1rem;
}

.inscritos__select:focus-visible {
  outline: 2px solid var(--ouro-700);
  outline-offset: 2px;
}

.inscritos__esqueleto {
  display: grid;
  gap: var(--esp-2);
}

.inscritos__tentar {
  margin-top: var(--esp-2);
}

.inscritos__total {
  margin: 0;
  color: var(--tinta-700);
}

.inscritos__num {
  color: var(--tinta-500);
}

.inscritos__participante {
  font-weight: 600 !important;
}

.inscritos__participante span {
  display: block;
  margin-top: var(--esp-1);
  font-size: var(--tamanho-pequeno);
  font-weight: 400;
}

.inscritos__responsavel {
  display: grid;
  min-width: 0;
  overflow-wrap: anywhere;
}

@media print {
  .inscritos__impressao {
    display: block;
    margin-bottom: 12pt;
  }

  .inscritos__impressao p {
    margin: 2pt 0;
  }

  .inscritos__marca {
    font-size: 9pt;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .inscritos__workshop {
    margin: 4pt 0;
    font-size: 16pt;
  }

  .inscritos__presenca,
  .inscritos__so-papel {
    display: table-cell;
  }

  .inscritos__so-papel {
    display: inline;
  }

  .inscritos__caixa {
    display: inline-block;
    width: 14pt;
    height: 14pt;
    border: 1px solid #000;
  }

  .inscritos__tabela {
    font-size: 10pt;
  }

  .inscritos__tabela th,
  .inscritos__tabela td {
    height: auto;
    padding: 4pt 6pt;
    border-bottom: 1px solid #999;
  }

  .inscritos__tabela tr {
    break-inside: avoid;
  }
}
</style>
