<script setup>
// Painel da administração (DESIGN 12.11, T11.1): 4 indicadores (pedidos pendentes, alunos,
// inscrições ativas, receita do mês em Luanda) e os 5 pedidos pendentes mais antigos, com
// ações rápidas: tratar o pedido (abre-o em Pedidos) e falar com o aluno no WhatsApp.
import { computed, onMounted, ref } from 'vue';
import { CircleCheck, MessageCircle } from 'lucide-vue-next';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import Botao from '../../componentes/base/Botao.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
import { obterPainel } from '../../api/admin.js';
import { useSessao } from '../../stores/sessao.js';
import { formatarData, formatarKz } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import { formatarTelefone, linkWhatsapp } from '../../utilitarios/whatsapp.js';

const sessao = useSessao();

const carga = ref('a-carregar');
const erroCarga = ref('');
const painel = ref(null);

const formatoMes = new Intl.DateTimeFormat('pt-PT', { month: 'long', timeZone: 'Africa/Luanda' });
const mesAtual = formatoMes.format(new Date());
const numero = new Intl.NumberFormat('pt-PT');

const indicadores = computed(() => {
  const p = painel.value;
  if (!p) return [];
  return [
    {
      chave: 'pendentes',
      rotulo: 'Pedidos pendentes',
      valor: numero.format(p.pedidosPendentes),
      para: { name: 'admin-pedidos' },
      ligacao: 'Ver pedidos',
      destaque: p.pedidosPendentes > 0,
    },
    {
      chave: 'alunos',
      rotulo: 'Alunos',
      valor: numero.format(p.alunos),
      para: { name: 'admin-alunos' },
      ligacao: 'Ver alunos',
    },
    {
      chave: 'inscricoes',
      rotulo: 'Inscrições ativas em cursos',
      valor: numero.format(p.inscricoesAtivas),
      para: { name: 'admin-cursos' },
      ligacao: 'Ver cursos',
    },
    {
      chave: 'receita',
      rotulo: `Receita de ${mesAtual}`,
      valor: formatarKz(p.receitaMesKz),
      nota: 'Pedidos confirmados este mês',
    },
  ];
});

/** "hoje", "há 1 dia", "há 5 dias". */
function antiguidade(data) {
  const dias = Math.floor((Date.now() - new Date(data).getTime()) / 86_400_000);
  if (dias < 1) return 'hoje';
  return dias === 1 ? 'há 1 dia' : `há ${dias} dias`;
}

function conversa(pedido) {
  const telefone = pedido.aluno?.telefone;
  if (!telefone) return null;
  const nome = pedido.aluno.nome.split(' ')[0];
  return linkWhatsapp(
    telefone,
    `Olá ${nome}, é a Vanuza Cursos. Sobre o seu pedido ${pedido.referencia} (${pedido.descricaoItem}):`,
  );
}

async function carregar() {
  carga.value = 'a-carregar';
  try {
    painel.value = await obterPainel();
    carga.value = 'pronto';
  } catch (falha) {
    erroCarga.value = mensagemErro(falha);
    carga.value = 'erro';
  }
}

onMounted(carregar);
</script>

<template>
  <div class="painel">
    <CabecalhoPagina titulo="Painel" :subtitulo="`Olá, ${sessao.primeiroNome}.`" />

    <div v-if="carga === 'a-carregar'" class="painel__esqueleto" aria-busy="true">
      <div class="painel__indicadores">
        <Esqueleto v-for="n in 4" :key="n" forma="bloco" altura="128px" />
      </div>
      <Esqueleto forma="bloco" altura="240px" />
    </div>

    <AvisoEmLinha
      v-else-if="carga === 'erro'"
      tipo="erro"
      titulo="Não foi possível carregar o painel"
    >
      <p>{{ erroCarga }}</p>
      <Botao variante="secundario" class="painel__tentar" @click="carregar">Tentar de novo</Botao>
    </AvisoEmLinha>

    <template v-else-if="painel">
      <section aria-labelledby="titulo-indicadores">
        <h2 id="titulo-indicadores" class="so-leitor-ecra">Indicadores</h2>
        <dl class="painel__indicadores">
          <div
            v-for="indicador in indicadores"
            :key="indicador.chave"
            class="indicador"
            :class="{ 'indicador--destaque': indicador.destaque }"
          >
            <dt class="indicador__rotulo">{{ indicador.rotulo }}</dt>
            <dd class="indicador__valor">{{ indicador.valor }}</dd>
            <dd v-if="indicador.para" class="indicador__extra">
              <RouterLink :to="indicador.para" class="texto-pequeno">
                {{ indicador.ligacao }}
              </RouterLink>
            </dd>
            <dd v-else-if="indicador.nota" class="indicador__extra texto-pequeno texto-terciario">
              {{ indicador.nota }}
            </dd>
          </div>
        </dl>
      </section>

      <section class="painel__pendentes" aria-labelledby="titulo-pendentes">
        <div class="painel__cabecalho-seccao">
          <h2 id="titulo-pendentes" class="painel__titulo-seccao">Pedidos à espera</h2>
          <RouterLink
            v-if="painel.pedidosPendentes > painel.pendentesMaisAntigos.length"
            :to="{ name: 'admin-pedidos' }"
            class="texto-pequeno"
          >
            Ver os {{ painel.pedidosPendentes }} pendentes
          </RouterLink>
        </div>

        <EstadoVazio
          v-if="!painel.pendentesMaisAntigos.length"
          :icone="CircleCheck"
          titulo="Nenhum pedido à espera"
          texto="Os novos pedidos aparecem aqui, os mais antigos primeiro."
        />

        <ul v-else class="painel__lista">
          <li
            v-for="pedido in painel.pendentesMaisAntigos"
            :key="pedido.referencia"
            class="pendente"
          >
            <div class="pendente__dados">
              <p class="pendente__topo">
                <strong class="pendente__referencia">{{ pedido.referencia }}</strong>
                <span class="texto-pequeno texto-terciario">
                  {{ formatarData(pedido.criadoEm) }} · {{ antiguidade(pedido.criadoEm) }}
                </span>
              </p>
              <p class="pendente__item">{{ pedido.descricaoItem }}</p>
              <p class="texto-pequeno texto-secundario">
                {{ pedido.aluno?.nome ?? '—' }}
                <template v-if="pedido.aluno?.telefone">
                  ·
                  <span class="pendente__telefone">{{
                    formatarTelefone(pedido.aluno.telefone)
                  }}</span>
                </template>
              </p>
            </div>
            <strong class="pendente__valor">{{ formatarKz(pedido.valorKz) }}</strong>
            <div class="pendente__acoes">
              <Botao
                :para="{ name: 'admin-pedidos', query: { q: pedido.referencia } }"
                variante="secundario"
              >
                Tratar<span class="so-leitor-ecra">{{ ` o pedido ${pedido.referencia}` }}</span>
              </Botao>
              <Botao
                v-if="conversa(pedido)"
                :href="conversa(pedido)"
                nova-janela
                variante="terciario"
              >
                <template #icone><MessageCircle :size="18" aria-hidden="true" /></template>
                WhatsApp<span class="so-leitor-ecra">{{
                  ` de ${pedido.aluno.nome} (abre noutra janela)`
                }}</span>
              </Botao>
            </div>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style scoped>
.painel {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-8);
  max-width: 1180px;
}

.painel__esqueleto {
  display: grid;
  gap: var(--esp-6);
}

.painel__tentar {
  margin-top: var(--esp-2);
}

.painel__indicadores {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--esp-3);
  margin: 0;
}

.indicador {
  display: grid;
  grid-template-rows: auto auto 1fr;
  gap: var(--esp-1);
  min-width: 0;
  padding: var(--esp-4);
  border: var(--filete);
  border-radius: var(--raio-l);
  background: var(--branco);
}

.indicador--destaque {
  border-color: var(--ouro-500);
  box-shadow: inset 0 3px 0 var(--ouro-500);
}

.indicador dd {
  margin: 0;
}

.indicador__rotulo {
  font-size: var(--tamanho-pequeno);
  color: var(--tinta-700);
}

.indicador__valor {
  font-family: var(--fonte-texto);
  font-size: clamp(1.375rem, 1.1rem + 1.2vw, 2rem);
  font-weight: 600;
  line-height: 1.2;
  color: var(--tinta-900);
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.indicador__extra {
  align-self: end;
}

.painel__pendentes {
  display: grid;
  gap: var(--esp-3);
}

.painel__cabecalho-seccao {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--esp-2) var(--esp-4);
}

.painel__titulo-seccao {
  margin: 0;
  font-family: var(--fonte-texto);
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.painel__lista {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
  border: var(--filete);
  border-radius: var(--raio-l);
  background: var(--branco);
}

.pendente {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--esp-2) var(--esp-4);
  padding: var(--esp-4);
}

.pendente + .pendente {
  border-top: var(--filete);
}

.pendente p {
  margin: 0;
}

.pendente__dados {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.pendente__topo {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--esp-3);
}

.pendente__referencia {
  letter-spacing: 0.04em;
}

.pendente__item {
  overflow-wrap: anywhere;
}

.pendente__telefone {
  white-space: nowrap;
}

.pendente__valor {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.pendente__acoes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-2);
  grid-column: 1 / -1;
}

@media (min-width: 900px) {
  .painel__indicadores {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .indicador {
    padding: var(--esp-6);
  }

  .pendente {
    grid-template-columns: minmax(0, 1fr) auto auto;
    align-items: center;
    padding: var(--esp-4) var(--esp-6);
  }

  .pendente__acoes {
    grid-column: auto;
    flex-wrap: nowrap;
  }
}
</style>
