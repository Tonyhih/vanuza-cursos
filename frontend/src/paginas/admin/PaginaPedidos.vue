<script setup>
// Admin › Pedidos (DESIGN.md 12.11): separadores por estado, pesquisa pela referência em destaque
// (vem do WhatsApp), confirmar (forma de pagamento e nota), rejeitar (motivo) e cancelar.
// Um 409 ESTADO_INVALIDO quer dizer "já foi tratado" (noutra janela): atualiza a lista.
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Receipt, Search, X } from 'lucide-vue-next';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import Botao from '../../componentes/base/Botao.vue';
import Campo from '../../componentes/base/Campo.vue';
import Dialogo from '../../componentes/base/Dialogo.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import Etiqueta from '../../componentes/base/Etiqueta.vue';
import Separadores from '../../componentes/base/Separadores.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
import {
  cancelarPedidoAdmin,
  confirmarPedidoAdmin,
  listarPedidosAdmin,
  rejeitarPedidoAdmin,
} from '../../api/admin.js';
import { useNotificacoes } from '../../stores/notificacoes.js';
import { formatarData, formatarHora, formatarKz } from '../../utilitarios/formatar.js';
import { formatarTelefone } from '../../utilitarios/whatsapp.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';

const FILTROS = [
  { chave: 'pendente', texto: 'Pendentes' },
  { chave: 'confirmado', texto: 'Confirmados' },
  { chave: 'rejeitado', texto: 'Rejeitados' },
  { chave: 'cancelado', texto: 'Cancelados' },
  { chave: 'todos', texto: 'Todos' },
];
const FORMAS = [
  { valor: 'transferencia', texto: 'Transferência bancária' },
  { valor: 'multicaixa_express', texto: 'Multicaixa Express' },
  { valor: 'numerario', texto: 'Numerário' },
  { valor: 'outro', texto: 'Outra' },
];
const TEXTO_FORMA = Object.fromEntries(FORMAS.map((forma) => [forma.valor, forma.texto]));

const route = useRoute();
const router = useRouter();
const notificacoes = useNotificacoes();

const filtro = ref(
  FILTROS.some((f) => f.chave === route.query.estado) ? route.query.estado : 'pendente',
);
const pesquisa = ref(String(route.query.q ?? ''));
const pesquisaAtiva = ref(pesquisa.value);
const pagina = ref(1);

const pedidos = ref([]);
const paginacao = ref(null);
const carga = ref('a-carregar');
const erroCarga = ref('');

/** Ação em curso: { tipo: 'confirmar' | 'rejeitar' | 'cancelar', pedido }. */
const acao = ref(null);
const formaPagamento = ref('transferencia');
const notaInterna = ref('');
const motivo = ref('');
const erroAcao = ref('');
const aEnviar = ref(false);

const comPesquisa = computed(() => Boolean(pesquisaAtiva.value.trim()));
// Nos pendentes o estado é sempre o mesmo: a coluna dá lugar aos botões.
const mostrarEstado = computed(() => comPesquisa.value || filtro.value !== 'pendente');
const textoVazio = computed(() => {
  if (comPesquisa.value) return 'Confirme a referência (ex.: CUR-7K3M9P) ou procure pelo nome.';
  if (filtro.value === 'pendente')
    return 'Os novos pedidos aparecem aqui, os mais antigos primeiro.';
  return 'Ainda não há pedidos neste estado.';
});

async function carregar() {
  carga.value = 'a-carregar';
  try {
    const resposta = await listarPedidosAdmin({
      // Uma pesquisa procura em todos os estados: a referência vem do WhatsApp.
      estado: comPesquisa.value || filtro.value === 'todos' ? undefined : filtro.value,
      q: pesquisaAtiva.value,
      pagina: pagina.value,
    });
    pedidos.value = resposta.dados;
    paginacao.value = resposta.paginacao;
    carga.value = 'pronto';
  } catch (falha) {
    erroCarga.value = mensagemErro(falha);
    carga.value = 'erro';
  }
}

function sincronizarEndereco() {
  const query = {};
  if (filtro.value !== 'pendente') query.estado = filtro.value;
  if (pesquisaAtiva.value) query.q = pesquisaAtiva.value;
  router.replace({ query });
}

function pesquisar() {
  pesquisaAtiva.value = pesquisa.value.trim();
  pagina.value = 1;
  sincronizarEndereco();
  carregar();
}

function limparPesquisa() {
  pesquisa.value = '';
  pesquisar();
}

watch(filtro, () => {
  pagina.value = 1;
  pesquisa.value = '';
  pesquisaAtiva.value = '';
  sincronizarEndereco();
  carregar();
});

function mudarPagina(nova) {
  pagina.value = nova;
  carregar();
}

function abrir(tipo, pedido) {
  acao.value = { tipo, pedido };
  formaPagamento.value = 'transferencia';
  notaInterna.value = pedido.notaInterna ?? '';
  motivo.value = '';
  erroAcao.value = '';
}

const tituloDialogo = computed(() => {
  if (!acao.value) return '';
  const { tipo, pedido } = acao.value;
  const verbo = { confirmar: 'Confirmar', rejeitar: 'Rejeitar', cancelar: 'Cancelar' }[tipo];
  return `${verbo} o pedido ${pedido.referencia}?`;
});

async function executar() {
  const { tipo, pedido } = acao.value;
  if (tipo === 'rejeitar' && motivo.value.trim().length < 3) {
    erroAcao.value = 'Escreva o motivo (pelo menos 3 caracteres). O aluno vai vê-lo.';
    return;
  }
  aEnviar.value = true;
  erroAcao.value = '';
  try {
    if (tipo === 'confirmar') {
      await confirmarPedidoAdmin(pedido.referencia, {
        formaPagamento: formaPagamento.value,
        notaInterna: notaInterna.value,
      });
      notificacoes.mostrar(`Pedido ${pedido.referencia} confirmado. O aluno já tem acesso.`);
    } else if (tipo === 'rejeitar') {
      await rejeitarPedidoAdmin(pedido.referencia, motivo.value);
      notificacoes.mostrar(`Pedido ${pedido.referencia} rejeitado.`);
    } else {
      await cancelarPedidoAdmin(pedido.referencia, motivo.value);
      notificacoes.mostrar(`Pedido ${pedido.referencia} cancelado.`);
    }
    acao.value = null;
    await carregar();
  } catch (falha) {
    if (falha?.codigo === 'ESTADO_INVALIDO') {
      acao.value = null;
      notificacoes.mostrar(`${falha.message} A lista foi atualizada.`);
      await carregar();
    } else {
      erroAcao.value = mensagemErro(falha);
    }
  } finally {
    aEnviar.value = false;
  }
}

onMounted(carregar);
</script>

<template>
  <div class="pedidos">
    <CabecalhoPagina titulo="Pedidos" />

    <form class="pedidos__pesquisa" role="search" @submit.prevent="pesquisar">
      <Campo
        v-model="pesquisa"
        nome="pesquisa"
        rotulo="Procurar pedido"
        ajuda="A referência que o aluno enviou no WhatsApp (ex.: CUR-7K3M9P), ou o nome, e-mail ou telefone."
        autocomplete="off"
        :maxlength="80"
      />
      <div class="pedidos__botoes-pesquisa">
        <Botao tipo="submit">
          <template #icone><Search :size="18" aria-hidden="true" /></template>
          Procurar
        </Botao>
        <Botao v-if="pesquisaAtiva" variante="terciario" @click="limparPesquisa">
          <template #icone><X :size="18" aria-hidden="true" /></template>
          Limpar
        </Botao>
      </div>
    </form>

    <p v-if="comPesquisa" class="texto-secundario pedidos__resultado" role="status">
      Resultados para "{{ pesquisaAtiva }}", em todos os estados.
    </p>
    <Separadores
      v-else
      v-model="filtro"
      :separadores="FILTROS"
      rotulo="Filtrar por estado"
      painel="painel-lista"
    />

    <div
      id="painel-lista"
      :role="comPesquisa ? undefined : 'tabpanel'"
      :aria-labelledby="comPesquisa ? undefined : `separador-${filtro}`"
      class="pedidos__painel"
    >
      <div v-if="carga === 'a-carregar'" aria-busy="true" class="pedidos__esqueleto">
        <Esqueleto v-for="n in 3" :key="n" forma="bloco" altura="72px" />
      </div>

      <AvisoEmLinha
        v-else-if="carga === 'erro'"
        tipo="erro"
        titulo="Não foi possível carregar os pedidos"
      >
        <p>{{ erroCarga }}</p>
        <Botao variante="secundario" class="pedidos__tentar" @click="carregar"
          >Tentar de novo</Botao
        >
      </AvisoEmLinha>

      <EstadoVazio
        v-else-if="!pedidos.length"
        :icone="Receipt"
        :nivel="2"
        :titulo="
          comPesquisa
            ? 'Nenhum pedido encontrado'
            : filtro === 'pendente'
              ? 'Está tudo em dia'
              : 'Sem pedidos aqui'
        "
        :texto="textoVazio"
      />

      <template v-else>
        <table class="tabela">
          <caption class="so-leitor-ecra">
            Pedidos
          </caption>
          <thead>
            <tr>
              <th scope="col">Referência</th>
              <th scope="col">Aluno</th>
              <th scope="col">Pedido</th>
              <th v-if="mostrarEstado" scope="col">Estado</th>
              <th scope="col"><span class="so-leitor-ecra">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="pedido in pedidos" :key="pedido.referencia">
              <th scope="row" class="tabela__referencia">
                <span class="tabela__empilhado">
                  <span class="tabela__codigo">{{ pedido.referencia }}</span>
                  <span class="texto-terciario texto-pequeno">
                    {{ formatarData(pedido.criadoEm) }}, {{ formatarHora(pedido.criadoEm) }}
                  </span>
                </span>
              </th>
              <td data-rotulo="Aluno">
                <span class="tabela__empilhado">
                  {{ pedido.aluno?.nome ?? '—' }}
                  <span
                    v-if="pedido.aluno?.telefone"
                    class="texto-terciario texto-pequeno tabela__telefone"
                  >
                    {{ formatarTelefone(pedido.aluno.telefone) }}
                  </span>
                </span>
              </td>
              <td data-rotulo="Pedido">
                <span class="tabela__empilhado">
                  {{ pedido.descricaoItem }}
                  <strong class="tabela__valor">{{ formatarKz(pedido.valorKz) }}</strong>
                </span>
              </td>
              <td v-if="mostrarEstado" data-rotulo="Estado">
                <span class="tabela__empilhado">
                  <Etiqueta :estado="pedido.estado" />
                  <span v-if="pedido.formaPagamento" class="texto-terciario texto-pequeno">
                    {{ TEXTO_FORMA[pedido.formaPagamento] }}
                  </span>
                  <span v-if="pedido.motivo" class="texto-terciario texto-pequeno">
                    {{ pedido.motivo }}
                  </span>
                  <span v-if="pedido.notaInterna" class="tabela__nota texto-pequeno">
                    Nota: {{ pedido.notaInterna }}
                  </span>
                </span>
              </td>
              <td class="tabela__acoes">
                <span v-if="pedido.estado === 'pendente'" class="tabela__botoes">
                  <Botao @click="abrir('confirmar', pedido)">
                    Confirmar<span class="so-leitor-ecra">{{ ` ${pedido.referencia}` }}</span>
                  </Botao>
                  <Botao variante="secundario" @click="abrir('rejeitar', pedido)">
                    Rejeitar<span class="so-leitor-ecra">{{ ` ${pedido.referencia}` }}</span>
                  </Botao>
                  <Botao variante="terciario" @click="abrir('cancelar', pedido)">
                    Cancelar<span class="so-leitor-ecra">{{ ` ${pedido.referencia}` }}</span>
                  </Botao>
                </span>
              </td>
            </tr>
          </tbody>
        </table>

        <nav
          v-if="paginacao && paginacao.totalPaginas > 1"
          class="pedidos__paginas"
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

    <Dialogo
      :aberto="Boolean(acao)"
      :titulo="tituloDialogo"
      :texto-confirmar="
        acao?.tipo === 'confirmar'
          ? 'Confirmar pagamento'
          : acao?.tipo === 'rejeitar'
            ? 'Rejeitar'
            : 'Cancelar pedido'
      "
      :texto-cancelar="acao?.tipo === 'cancelar' ? 'Manter' : 'Voltar'"
      :perigo="acao?.tipo !== 'confirmar'"
      :a-carregar="aEnviar"
      @update:aberto="(aberto) => !aberto && (acao = null)"
      @confirmar="executar"
    >
      <template v-if="acao">
        <p class="dialogo-pedido__resumo">
          <strong>{{ acao.pedido.descricaoItem }}</strong> · {{ formatarKz(acao.pedido.valorKz) }}
          <br />
          {{ acao.pedido.aluno?.nome }}
        </p>

        <template v-if="acao.tipo === 'confirmar'">
          <fieldset class="dialogo-pedido__formas">
            <legend>Forma de pagamento</legend>
            <label v-for="forma in FORMAS" :key="forma.valor" class="dialogo-pedido__forma">
              <input
                v-model="formaPagamento"
                type="radio"
                name="formaPagamento"
                :value="forma.valor"
              />
              {{ forma.texto }}
            </label>
          </fieldset>
          <Campo
            v-model="notaInterna"
            nome="notaInterna"
            rotulo="Nota interna"
            ajuda="Só a administração a vê (ex.: comprovativo recebido no WhatsApp)."
            opcional
            multilinha
            :linhas="2"
            :maxlength="500"
          />
          <p class="texto-pequeno texto-secundario">
            O aluno passa a ter acesso ao curso e recebe um e-mail.
          </p>
        </template>

        <Campo
          v-else
          v-model="motivo"
          nome="motivo"
          :rotulo="acao.tipo === 'rejeitar' ? 'Motivo' : 'Motivo do cancelamento'"
          :ajuda="
            acao.tipo === 'rejeitar'
              ? 'O aluno vê este texto nos seus pedidos.'
              : 'O aluno vê este texto, se o escrever.'
          "
          :opcional="acao.tipo === 'cancelar'"
          multilinha
          :linhas="2"
          :maxlength="300"
        />

        <p v-if="erroAcao" class="dialogo-pedido__erro" role="alert">{{ erroAcao }}</p>
      </template>
    </Dialogo>
  </div>
</template>

<style src="./tabela.css"></style>

<style scoped>
.pedidos {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
  max-width: 1180px;
}

.pedidos__pesquisa {
  display: grid;
  gap: var(--esp-3);
  padding: var(--esp-6);
  border: var(--filete);
  border-radius: var(--raio-l);
  background: var(--branco);
}

.pedidos__botoes-pesquisa {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-3);
}

@media (min-width: 900px) {
  .pedidos__pesquisa {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
  }
}

.pedidos__resultado {
  margin: 0;
}

.pedidos__painel {
  padding-top: var(--esp-4);
}

.pedidos__esqueleto {
  display: grid;
  gap: var(--esp-3);
}

.pedidos__tentar {
  margin-top: var(--esp-2);
}

.tabela__codigo {
  font-weight: 700;
  letter-spacing: 0.04em;
}

.tabela__referencia .texto-terciario {
  font-weight: 400;
}

.tabela__empilhado {
  display: inline-grid;
  gap: 2px;
}

.tabela__codigo,
.tabela__valor,
.tabela__telefone {
  white-space: nowrap;
}

.tabela__valor {
  font-weight: 600;
}

.tabela__nota {
  color: var(--ouro-900);
}

.tabela__botoes {
  display: inline-flex;
  flex-wrap: wrap;
  gap: var(--esp-2);
  justify-content: flex-end;
}

/* Na tabela os botões empilham-se, com a mesma largura: "Confirmar" fica sempre por cima. */
@media (min-width: 900px) {
  .tabela__botoes {
    display: inline-grid;
    min-width: 128px;
  }
}

.pedidos__paginas {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--esp-4);
  margin-top: var(--esp-6);
}

.dialogo-pedido__resumo {
  margin: 0 0 var(--esp-4);
}

.dialogo-pedido__formas {
  display: grid;
  gap: var(--esp-2);
  margin: 0 0 var(--esp-4);
  padding: 0;
  border: 0;
}

.dialogo-pedido__formas legend {
  margin-bottom: var(--esp-2);
  font-weight: 600;
  font-size: var(--tamanho-pequeno);
}

.dialogo-pedido__forma {
  display: flex;
  align-items: center;
  gap: var(--esp-3);
  min-height: var(--alvo-minimo);
  padding: 0 var(--esp-3);
  border: var(--filete);
  border-radius: var(--raio-m);
  cursor: pointer;
}

.dialogo-pedido__forma:has(input:checked) {
  border-color: var(--ouro-700);
  background: var(--creme-50);
}

.dialogo-pedido__forma input {
  width: 18px;
  height: 18px;
  accent-color: var(--ouro-700);
}

.dialogo-pedido__erro {
  margin: var(--esp-3) 0 0;
  color: var(--erro);
}
</style>
