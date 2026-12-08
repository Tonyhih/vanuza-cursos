<script setup>
// Os meus pedidos (DESIGN 6.3 "Pedido" e 12.8): referência, curso, valor, data e estado. Nos
// pendentes: combinar no WhatsApp e cancelar.
import { onMounted, ref } from 'vue';
import { Receipt } from 'lucide-vue-next';
import Botao from '../../componentes/base/Botao.vue';
import Cartao from '../../componentes/base/Cartao.vue';
import Dialogo from '../../componentes/base/Dialogo.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import Etiqueta from '../../componentes/base/Etiqueta.vue';
import EstadoErro from '../../componentes/estados/EstadoErro.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
import IconeRede from '../../componentes/marca/IconeRede.vue';
import { cancelarPedido, listarPedidos } from '../../api/pedidos.js';
import { useConfiguracoes } from '../../stores/configuracoes.js';
import { useNotificacoes } from '../../stores/notificacoes.js';
import { useSessao } from '../../stores/sessao.js';
import { formatarData, formatarKz } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import { gerarLinkWhatsapp } from '../../utilitarios/whatsapp.js';

const configuracoes = useConfiguracoes();
const sessao = useSessao();
const notificacoes = useNotificacoes();

const pedidos = ref([]);
const pagina = ref(1);
const totalPaginas = ref(1);
const aCarregar = ref(true);
const aCarregarMais = ref(false);
const erro = ref(null);

const aCancelar = ref(null);
const cancelando = ref(false);
const erroCancelar = ref('');

async function carregar(mais = false) {
  if (mais) aCarregarMais.value = true;
  else aCarregar.value = true;
  erro.value = null;
  try {
    const proxima = mais ? pagina.value + 1 : 1;
    const resposta = await listarPedidos({ pagina: proxima });
    pedidos.value = mais ? [...pedidos.value, ...resposta.dados] : resposta.dados;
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

function textoCancelado(pedido) {
  if (pedido.canceladoPor === 'aluno') return 'Cancelou este pedido.';
  return 'Este pedido foi cancelado pela Vanuza Cursos.';
}

function pedirCancelamento(pedido) {
  erroCancelar.value = '';
  aCancelar.value = pedido;
}

async function confirmarCancelamento() {
  cancelando.value = true;
  erroCancelar.value = '';
  try {
    const atualizado = await cancelarPedido(aCancelar.value.referencia);
    pedidos.value = pedidos.value.map((p) =>
      p.referencia === atualizado.referencia ? atualizado : p,
    );
    notificacoes.mostrar(`Pedido ${atualizado.referencia} cancelado.`);
    aCancelar.value = null;
  } catch (falha) {
    if (falha?.codigo === 'ESTADO_INVALIDO') {
      // Já foi tratado entretanto (ex.: confirmado): mostra o estado atual.
      aCancelar.value = null;
      notificacoes.mostrar('Este pedido já tinha sido tratado. A lista foi atualizada.');
      await carregar();
    } else {
      erroCancelar.value = mensagemErro(falha);
    }
  } finally {
    cancelando.value = false;
  }
}

onMounted(() => carregar());
</script>

<template>
  <div class="contentor pedidos">
    <CabecalhoPagina titulo="Pedidos" />

    <div v-if="aCarregar" class="pedidos__lista" aria-busy="true">
      <Esqueleto v-for="n in 2" :key="n" forma="bloco" altura="140px" />
    </div>

    <EstadoErro
      v-else-if="erro && !pedidos.length"
      titulo="Não foi possível carregar os pedidos"
      :mensagem="mensagemErro(erro)"
      :id-pedido="erro.idPedido ?? ''"
      @tentar="carregar()"
    />

    <EstadoVazio
      v-else-if="!pedidos.length"
      :nivel="2"
      :icone="Receipt"
      titulo="Ainda não fez pedidos"
      texto="Quando pedir um curso, acompanha aqui o estado do pagamento."
    >
      <Botao :para="{ name: 'cursos' }">Ver cursos</Botao>
    </EstadoVazio>

    <template v-else>
      <ul class="pedidos__lista">
        <li v-for="pedido in pedidos" :key="pedido.referencia">
          <Cartao como="article" class="pedido" :aria-labelledby="`pedido-${pedido.referencia}`">
            <div class="pedido__topo">
              <p class="pedido__referencia texto-pequeno">{{ pedido.referencia }}</p>
              <Etiqueta :estado="pedido.estado" />
            </div>
            <h2 :id="`pedido-${pedido.referencia}`" class="texto-h3 pedido__titulo">
              <RouterLink
                v-if="pedido.curso"
                :to="{ name: 'curso', params: { slug: pedido.curso.slug } }"
              >
                {{ pedido.descricaoItem }}
              </RouterLink>
              <RouterLink
                v-else-if="pedido.workshop"
                :to="{ name: 'workshop', params: { slug: pedido.workshop.slug } }"
              >
                {{ pedido.descricaoItem }}
              </RouterLink>
              <template v-else>{{ pedido.descricaoItem }}</template>
            </h2>
            <p class="pedido__dados texto-pequeno">
              <span class="pedido__valor">{{ formatarKz(pedido.valorKz) }}</span>
              <span class="texto-terciario"> · Pedido a {{ formatarData(pedido.criadoEm) }} </span>
            </p>

            <p v-if="pedido.estado === 'pendente'" class="pedido__explicacao texto-pequeno">
              Combine o pagamento no WhatsApp com a referência {{ pedido.referencia }}.
            </p>
            <p v-else-if="pedido.estado === 'confirmado'" class="pedido__explicacao texto-pequeno">
              Pagamento confirmado{{
                pedido.decididoEm ? ` a ${formatarData(pedido.decididoEm)}` : ''
              }}.
            </p>
            <p v-else-if="pedido.estado === 'rejeitado'" class="pedido__explicacao texto-pequeno">
              Motivo: {{ pedido.motivo }}
            </p>
            <p v-else class="pedido__explicacao texto-pequeno">
              {{ textoCancelado(pedido) }}
              <template v-if="pedido.motivo"> Motivo: {{ pedido.motivo }}</template>
            </p>

            <div v-if="pedido.estado === 'pendente'" class="pedido__acoes">
              <Botao
                v-if="whatsapp(pedido)"
                variante="whatsapp"
                :href="whatsapp(pedido)"
                nova-janela
              >
                <template #icone><IconeRede rede="whatsapp" /></template>
                Combinar pagamento
              </Botao>
              <Botao variante="terciario" @click="pedirCancelamento(pedido)">
                Cancelar pedido<span class="so-leitor-ecra">{{ ` ${pedido.referencia}` }}</span>
              </Botao>
            </div>
            <div v-else-if="pedido.estado === 'confirmado'" class="pedido__acoes">
              <Botao
                v-if="pedido.tipo === 'workshop'"
                variante="secundario"
                :para="{ name: 'conta-workshops' }"
              >
                Ver as minhas inscrições
              </Botao>
              <Botao v-else variante="secundario" :para="{ name: 'conta-cursos' }">
                Ir para os meus cursos
              </Botao>
            </div>
          </Cartao>
        </li>
      </ul>

      <div v-if="pagina < totalPaginas" class="pedidos__mais">
        <Botao
          variante="secundario"
          :a-carregar="aCarregarMais"
          texto-a-carregar="A carregar…"
          @click="carregar(true)"
        >
          Mostrar mais pedidos
        </Botao>
        <p v-if="erro" class="texto-pequeno pedidos__erro" role="alert">{{ mensagemErro(erro) }}</p>
      </div>
    </template>

    <Dialogo
      :aberto="Boolean(aCancelar)"
      titulo="Cancelar este pedido?"
      texto-confirmar="Cancelar pedido"
      texto-cancelar="Manter"
      perigo
      :a-carregar="cancelando"
      @update:aberto="(aberto) => !aberto && (aCancelar = null)"
      @confirmar="confirmarCancelamento"
    >
      <p>
        O pedido {{ aCancelar?.referencia }} ({{ aCancelar?.descricaoItem }}) deixa de estar à
        espera de pagamento. Se já pagou, fale connosco no WhatsApp antes de cancelar.
      </p>
      <p v-if="erroCancelar" class="pedidos__erro" role="alert">{{ erroCancelar }}</p>
    </Dialogo>
  </div>
</template>

<style scoped>
.pedidos {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-6);
}

.pedidos__lista {
  display: grid;
  gap: var(--esp-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.pedido {
  display: grid;
  gap: var(--esp-2);
  padding: var(--esp-6);
}

.pedido__topo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--esp-2);
}

.pedido__referencia {
  margin: 0;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--tinta-700);
}

.pedido__titulo,
.pedido__dados,
.pedido__explicacao {
  margin: 0;
}

.pedido__titulo a {
  color: var(--tinta-900);
}

.pedido__valor {
  font-weight: 600;
}

.pedido__explicacao {
  color: var(--tinta-700);
}

.pedido__acoes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-3);
  margin-top: var(--esp-2);
}

.pedidos__mais {
  display: grid;
  justify-items: center;
  gap: var(--esp-2);
}

.pedidos__erro {
  margin: 0;
  color: var(--erro);
}
</style>
