<script setup>
// Pedido criado (DESIGN.md 12.4): ecrã curto e tranquilizador, com a referência em destaque e o
// botão do WhatsApp com a mensagem do modelo. Também serve para rever um pedido pendente.
// Serve os pedidos de curso (/checkout/:slug) e de workshop (/workshops/:slug/pedido).
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { CircleCheck, CircleX, Hourglass } from 'lucide-vue-next';
import Botao from '../../componentes/base/Botao.vue';
import BotaoCopiar from '../../componentes/base/BotaoCopiar.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import EstadoErro from '../../componentes/estados/EstadoErro.vue';
import IconeRede from '../../componentes/marca/IconeRede.vue';
import { obterEstadoCurso, obterPedido } from '../../api/pedidos.js';
import { useConfiguracoes } from '../../stores/configuracoes.js';
import { useSessao } from '../../stores/sessao.js';
import { formatarIntervaloHoras, formatarKz } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import { gerarLinkWhatsapp } from '../../utilitarios/whatsapp.js';

const route = useRoute();
const router = useRouter();
const sessao = useSessao();
const configuracoes = useConfiguracoes();

const pedido = ref(null);
const erro = ref(null);
const aCarregar = ref(true);

const whatsapp = computed(() =>
  pedido.value
    ? gerarLinkWhatsapp(configuracoes, {
        nome: sessao.utilizador?.nome ?? '',
        item: pedido.value.descricaoItem,
        valor: formatarKz(pedido.value.valorKz),
        referencia: pedido.value.referencia,
      })
    : null,
);
const eWorkshop = computed(() => route.name === 'workshop-pedido');
const paginaItem = computed(() => ({
  name: eWorkshop.value ? 'workshop' : 'curso',
  params: { slug: route.params.slug },
}));

async function carregar() {
  // O watch também dispara ao sair da página: aí não há nada a carregar.
  if (route.name !== 'pedido-criado' && route.name !== 'workshop-pedido') return;
  aCarregar.value = true;
  erro.value = null;
  try {
    let referencia = route.query.referencia;
    // Workshop sem referência: não há "o" pedido do workshop (pode haver vários participantes).
    if (!referencia && eWorkshop.value) {
      await router.replace(paginaItem.value);
      return;
    }
    // Sem referência (ex.: endereço guardado): procura o pedido pendente deste curso.
    if (!referencia) {
      const estado = await obterEstadoCurso(String(route.params.slug));
      referencia = estado.pedidoPendente?.referencia;
      if (!referencia) {
        await router.replace(paginaItem.value);
        return;
      }
    }
    pedido.value = await obterPedido(String(referencia));
  } catch (falha) {
    if (falha?.estado === 404) {
      await router.replace({ name: 'conta-pedidos' });
      return;
    }
    erro.value = falha;
  } finally {
    aCarregar.value = false;
  }
}

watch(() => [route.params.slug, route.query.referencia], carregar, { immediate: true });
</script>

<template>
  <div class="pedido-criado">
    <div v-if="aCarregar" class="pedido-criado__cartao" aria-busy="true">
      <Esqueleto :linhas="5" />
    </div>

    <EstadoErro
      v-else-if="erro"
      titulo="Não foi possível abrir o pedido"
      :mensagem="mensagemErro(erro)"
      :id-pedido="erro.idPedido ?? ''"
      @tentar="carregar"
    />

    <template v-else-if="pedido">
      <!-- Pendente: o caso normal, logo depois de "Inscrever-me". -->
      <template v-if="pedido.estado === 'pendente'">
        <CircleCheck
          class="pedido-criado__icone"
          :size="56"
          :stroke-width="1.5"
          aria-hidden="true"
        />
        <h1 class="pedido-criado__titulo">Pedido registado</h1>
        <p class="texto-secundario pedido-criado__frase">
          Falta só combinar o pagamento. Guarde a referência: é por ela que encontramos o seu
          pedido.
        </p>
      </template>
      <template v-else-if="pedido.estado === 'confirmado'">
        <CircleCheck
          class="pedido-criado__icone"
          :size="56"
          :stroke-width="1.5"
          aria-hidden="true"
        />
        <h1 class="pedido-criado__titulo">Pagamento confirmado</h1>
        <p class="texto-secundario pedido-criado__frase">
          {{ eWorkshop ? 'O lugar está garantido. Até breve!' : 'O curso já está na sua conta.' }}
        </p>
      </template>
      <template v-else>
        <CircleX
          class="pedido-criado__icone pedido-criado__icone--neutro"
          :size="56"
          :stroke-width="1.5"
          aria-hidden="true"
        />
        <h1 class="pedido-criado__titulo">
          {{ pedido.estado === 'rejeitado' ? 'Pedido rejeitado' : 'Pedido cancelado' }}
        </h1>
        <p v-if="pedido.motivo" class="texto-secundario pedido-criado__frase">
          Motivo: {{ pedido.motivo }}
        </p>
      </template>

      <div class="pedido-criado__cartao">
        <dl class="pedido-criado__dados">
          <div>
            <dt>{{ pedido.tipo === 'workshop' ? 'Workshop' : 'Curso' }}</dt>
            <dd>{{ pedido.descricaoItem }}</dd>
          </div>
          <div v-if="pedido.participante">
            <dt>Participante</dt>
            <dd>
              {{ pedido.participante.nome
              }}{{
                Number.isInteger(pedido.participante.idade)
                  ? `, ${pedido.participante.idade} anos`
                  : ''
              }}
            </dd>
          </div>
          <div v-if="pedido.sessao && pedido.workshop">
            <dt>Local e horário</dt>
            <dd>
              {{
                [pedido.workshop.local?.nome, pedido.workshop.local?.cidade]
                  .filter(Boolean)
                  .join(', ')
              }}
              · {{ formatarIntervaloHoras(pedido.sessao.inicio, pedido.sessao.fim) }}
            </dd>
          </div>
          <div>
            <dt>Valor</dt>
            <dd class="texto-preco">{{ formatarKz(pedido.valorKz) }}</dd>
          </div>
          <div class="pedido-criado__referencia">
            <dt>Referência</dt>
            <dd>
              <span class="pedido-criado__codigo">{{ pedido.referencia }}</span>
              <BotaoCopiar :texto="pedido.referencia" descricao="a referência" />
            </dd>
          </div>
        </dl>

        <template v-if="pedido.estado === 'pendente'">
          <ol class="pedido-criado__passos">
            <li>
              <strong>Envie-nos a mensagem no WhatsApp.</strong> Já vai preenchida com a referência
              e o valor; combinamos consigo a forma de pagamento.
            </li>
            <li v-if="pedido.tipo === 'workshop'">
              <strong>Quando o pagamento for confirmado,</strong> o lugar fica garantido, a
              inscrição aparece em "Workshops" e recebe um e-mail. Até lá a vaga não está reservada.
            </li>
            <li v-else>
              <strong>Quando o pagamento for confirmado,</strong> o curso aparece em "Os meus
              cursos" e recebe um e-mail.
            </li>
          </ol>
          <Botao v-if="whatsapp" variante="whatsapp" :href="whatsapp" nova-janela largura-total>
            <template #icone><IconeRede rede="whatsapp" /></template>
            Combinar pagamento no WhatsApp
          </Botao>
          <p v-else class="pedido-criado__sem-whatsapp texto-pequeno" role="note">
            <Hourglass :size="16" aria-hidden="true" />
            O contacto de WhatsApp ainda não está disponível. Entraremos em contacto pelo telefone
            da sua conta.
          </p>
        </template>
        <Botao
          v-else-if="pedido.estado === 'confirmado'"
          :para="{ name: pedido.tipo === 'workshop' ? 'conta-workshops' : 'conta-cursos' }"
          largura-total
        >
          {{ pedido.tipo === 'workshop' ? 'Ver as minhas inscrições' : 'Ir para os meus cursos' }}
        </Botao>
        <Botao v-else :para="paginaItem" variante="secundario" largura-total>
          {{ eWorkshop ? 'Voltar ao workshop' : 'Voltar ao curso' }}
        </Botao>
      </div>

      <RouterLink
        :to="{ name: eWorkshop ? 'conta-workshops' : 'conta-pedidos' }"
        class="pedido-criado__pedidos"
      >
        {{ eWorkshop ? 'Ver as minhas inscrições' : 'Ver os meus pedidos' }}
      </RouterLink>
    </template>
  </div>
</template>

<style scoped>
.pedido-criado {
  display: grid;
  justify-items: center;
  gap: var(--esp-4);
  width: 100%;
  max-width: 480px;
  text-align: center;
}

.pedido-criado__icone {
  color: var(--sucesso);
}

.pedido-criado__icone--neutro {
  color: var(--tinta-500);
}

.pedido-criado__titulo,
.pedido-criado__frase {
  margin: 0;
}

.pedido-criado__cartao {
  display: grid;
  gap: var(--esp-6);
  width: 100%;
  margin-top: var(--esp-2);
  padding: var(--esp-6);
  border: var(--filete);
  border-radius: var(--raio-l);
  background: var(--branco);
  box-shadow: var(--sombra-1);
  text-align: left;
}

.pedido-criado__dados {
  display: grid;
  gap: var(--esp-4);
  margin: 0;
}

.pedido-criado__dados > div {
  display: grid;
  gap: var(--esp-1);
}

.pedido-criado__dados dt {
  color: var(--tinta-500);
  font-size: var(--tamanho-pequeno);
}

.pedido-criado__dados dd {
  margin: 0;
  font-weight: 600;
}

.pedido-criado__referencia {
  padding: var(--esp-4);
  border-radius: var(--raio-m);
  background: var(--creme-100);
}

.pedido-criado__referencia dd {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--esp-3);
}

.pedido-criado__codigo {
  font-size: clamp(1.5rem, 6vw, 2rem);
  font-weight: 700;
  letter-spacing: 0.08em;
  font-variant-numeric: tabular-nums;
}

.pedido-criado__passos {
  display: grid;
  gap: var(--esp-3);
  margin: 0;
  padding-left: var(--esp-6);
  line-height: 1.6;
}

.pedido-criado__sem-whatsapp {
  display: flex;
  gap: var(--esp-2);
  margin: 0;
  color: var(--tinta-700);
}

.pedido-criado__pedidos {
  min-height: var(--alvo-minimo);
  display: inline-flex;
  align-items: center;
}
</style>
