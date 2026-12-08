<script setup>
// As minhas inscrições em workshops (DESIGN 12.8): data, sessão, participante, local e estado.
// Pendentes: combinar o pagamento no WhatsApp; o lugar só fica garantido na confirmação.
import { onMounted, ref } from 'vue';
import { CalendarDays, Clock, ExternalLink, MapPin, User } from 'lucide-vue-next';
import Botao from '../../componentes/base/Botao.vue';
import Cartao from '../../componentes/base/Cartao.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import Etiqueta from '../../componentes/base/Etiqueta.vue';
import EstadoErro from '../../componentes/estados/EstadoErro.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
import CrachaData from '../../componentes/marca/CrachaData.vue';
import IconeRede from '../../componentes/marca/IconeRede.vue';
import { listarPedidos } from '../../api/pedidos.js';
import { useConfiguracoes } from '../../stores/configuracoes.js';
import { useSessao } from '../../stores/sessao.js';
import { formatarIntervaloHoras, formatarKz } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import { gerarLinkWhatsapp } from '../../utilitarios/whatsapp.js';

const configuracoes = useConfiguracoes();
const sessao = useSessao();

const inscricoes = ref([]);
const pagina = ref(1);
const totalPaginas = ref(1);
const aCarregar = ref(true);
const aCarregarMais = ref(false);
const erro = ref(null);

async function carregar(mais = false) {
  if (mais) aCarregarMais.value = true;
  else aCarregar.value = true;
  erro.value = null;
  try {
    const proxima = mais ? pagina.value + 1 : 1;
    const resposta = await listarPedidos({ pagina: proxima, tipo: 'workshop' });
    inscricoes.value = mais ? [...inscricoes.value, ...resposta.dados] : resposta.dados;
    pagina.value = proxima;
    totalPaginas.value = resposta.paginacao.totalPaginas;
  } catch (falha) {
    erro.value = falha;
  } finally {
    aCarregar.value = false;
    aCarregarMais.value = false;
  }
}

function whatsapp(pedido) {
  return gerarLinkWhatsapp(configuracoes, {
    nome: sessao.utilizador?.nome ?? '',
    item: pedido.descricaoItem,
    valor: formatarKz(pedido.valorKz),
    referencia: pedido.referencia,
  });
}

const titulo = (pedido) => pedido.workshop?.titulo ?? pedido.descricaoItem;
const local = (pedido) =>
  [pedido.workshop?.local?.nome, pedido.workshop?.local?.endereco, pedido.workshop?.local?.cidade]
    .filter(Boolean)
    .join(', ');

function explicacao(pedido) {
  if (pedido.estado === 'pendente') {
    return `Combine o pagamento no WhatsApp com a referência ${pedido.referencia}. O lugar fica garantido quando o pagamento for confirmado.`;
  }
  if (pedido.estado === 'confirmado') return 'Lugar garantido. Até breve!';
  if (pedido.estado === 'rejeitado') return `Motivo: ${pedido.motivo}`;
  const quem =
    pedido.canceladoPor === 'aluno'
      ? 'Cancelou esta inscrição.'
      : 'Esta inscrição foi cancelada pela Vanuza Cursos.';
  return pedido.motivo ? `${quem} Motivo: ${pedido.motivo}` : quem;
}

onMounted(() => carregar());
</script>

<template>
  <div class="contentor inscricoes">
    <CabecalhoPagina titulo="Workshops" />

    <div v-if="aCarregar" class="inscricoes__lista" aria-busy="true">
      <Esqueleto v-for="n in 2" :key="n" forma="bloco" altura="160px" />
    </div>

    <EstadoErro
      v-else-if="erro && !inscricoes.length"
      titulo="Não foi possível carregar as inscrições"
      :mensagem="mensagemErro(erro)"
      :id-pedido="erro.idPedido ?? ''"
      @tentar="carregar()"
    />

    <EstadoVazio
      v-else-if="!inscricoes.length"
      :nivel="2"
      :icone="CalendarDays"
      titulo="Ainda não se inscreveu num workshop"
      texto="Os workshops presenciais têm lugares limitados."
    >
      <Botao :para="{ name: 'workshops' }">Ver workshops</Botao>
    </EstadoVazio>

    <template v-else>
      <ul class="inscricoes__lista">
        <li v-for="pedido in inscricoes" :key="pedido.referencia">
          <Cartao
            como="article"
            class="inscricao"
            :class="{ 'inscricao--apagada': ['cancelado', 'rejeitado'].includes(pedido.estado) }"
            :aria-labelledby="`inscricao-${pedido.referencia}`"
          >
            <CrachaData
              v-if="pedido.workshop || pedido.sessao"
              :data="pedido.sessao?.inicio ?? pedido.workshop.data"
              class="inscricao__data"
            />
            <div class="inscricao__corpo">
              <div class="inscricao__topo">
                <p class="inscricao__referencia texto-pequeno">{{ pedido.referencia }}</p>
                <Etiqueta :estado="pedido.estado" />
              </div>
              <h2 :id="`inscricao-${pedido.referencia}`" class="texto-h3 inscricao__titulo">
                <RouterLink
                  v-if="pedido.workshop"
                  :to="{ name: 'workshop', params: { slug: pedido.workshop.slug } }"
                >
                  {{ titulo(pedido) }}
                </RouterLink>
                <template v-else>{{ titulo(pedido) }}</template>
              </h2>
              <ul class="inscricao__factos texto-pequeno">
                <li v-if="pedido.participante">
                  <User :size="16" aria-hidden="true" />
                  <span>
                    <span class="so-leitor-ecra">Participante: </span>{{ pedido.participante.nome
                    }}{{
                      Number.isInteger(pedido.participante.idade)
                        ? `, ${pedido.participante.idade} anos`
                        : ''
                    }}
                  </span>
                </li>
                <li v-if="pedido.sessao">
                  <Clock :size="16" aria-hidden="true" />
                  {{ pedido.sessao.publico }} ·
                  {{ formatarIntervaloHoras(pedido.sessao.inicio, pedido.sessao.fim) }}
                </li>
                <li v-if="local(pedido)">
                  <MapPin :size="16" aria-hidden="true" />
                  <span>
                    {{ local(pedido) }}
                    <a
                      v-if="pedido.workshop?.local?.mapaUrl && pedido.estado === 'confirmado'"
                      :href="pedido.workshop.local.mapaUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inscricao__mapa"
                    >
                      Ver no mapa<ExternalLink :size="14" aria-hidden="true" />
                      <span class="so-leitor-ecra"> (abre noutra janela)</span>
                    </a>
                  </span>
                </li>
              </ul>
              <p class="inscricao__explicacao texto-pequeno">
                <span class="inscricao__valor">{{ formatarKz(pedido.valorKz) }}</span> ·
                {{ explicacao(pedido) }}
              </p>
              <div v-if="pedido.estado === 'pendente'" class="inscricao__acoes">
                <Botao
                  v-if="whatsapp(pedido)"
                  variante="whatsapp"
                  :href="whatsapp(pedido)"
                  nova-janela
                >
                  <template #icone><IconeRede rede="whatsapp" /></template>
                  Combinar pagamento
                </Botao>
                <Botao
                  v-if="pedido.workshop"
                  variante="terciario"
                  :para="{
                    name: 'workshop-pedido',
                    params: { slug: pedido.workshop.slug },
                    query: { referencia: pedido.referencia },
                  }"
                >
                  Ver pedido<span class="so-leitor-ecra">{{ ` ${pedido.referencia}` }}</span>
                </Botao>
              </div>
            </div>
          </Cartao>
        </li>
      </ul>

      <div v-if="pagina < totalPaginas" class="inscricoes__mais">
        <Botao
          variante="secundario"
          :a-carregar="aCarregarMais"
          texto-a-carregar="A carregar…"
          @click="carregar(true)"
        >
          Mostrar mais inscrições
        </Botao>
        <p v-if="erro" class="texto-pequeno inscricoes__erro" role="alert">
          {{ mensagemErro(erro) }}
        </p>
      </div>
    </template>
  </div>
</template>

<style scoped>
.inscricoes {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-6);
}

.inscricoes__lista {
  display: grid;
  gap: var(--esp-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.inscricao {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
  align-items: start;
  padding: var(--esp-6);
}

.inscricao--apagada .inscricao__data {
  filter: grayscale(1);
  opacity: 0.7;
}

.inscricao__corpo {
  display: grid;
  gap: var(--esp-2);
  min-width: 0;
}

.inscricao__topo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--esp-2);
}

.inscricao__referencia {
  margin: 0;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--tinta-700);
}

.inscricao__titulo,
.inscricao__explicacao {
  margin: 0;
}

.inscricao__titulo a {
  color: var(--tinta-900);
}

.inscricao__factos {
  display: grid;
  gap: var(--esp-1);
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--tinta-700);
}

.inscricao__factos li {
  display: flex;
  gap: var(--esp-2);
  align-items: flex-start;
}

.inscricao__factos svg {
  flex: none;
  margin-top: 2px;
  color: var(--ouro-700);
}

.inscricao__mapa {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
  margin-left: var(--esp-2);
  font-weight: 600;
}

.inscricao__explicacao {
  color: var(--tinta-700);
}

.inscricao__valor {
  font-weight: 600;
  color: var(--tinta-900);
}

.inscricao__acoes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-3);
  margin-top: var(--esp-2);
}

.inscricoes__mais {
  display: grid;
  justify-items: center;
  gap: var(--esp-2);
}

.inscricoes__erro {
  margin: 0;
  color: var(--erro);
}

@media (min-width: 480px) {
  .inscricao {
    grid-template-columns: auto minmax(0, 1fr);
  }
}
</style>
