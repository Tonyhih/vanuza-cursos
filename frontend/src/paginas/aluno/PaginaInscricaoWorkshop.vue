<script setup>
// Inscrição no workshop (DESIGN.md 12.6): passo único. Escolher a sessão (cartões com vagas),
// nome do participante, idade (só nas sessões com faixa etária), resumo do valor e "Confirmar
// inscrição". Depois, o ecrã do pedido com o WhatsApp (12.4).
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, SearchX } from 'lucide-vue-next';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import Botao from '../../componentes/base/Botao.vue';
import Campo from '../../componentes/base/Campo.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import ResumoErros from '../../componentes/base/ResumoErros.vue';
import EstadoErro from '../../componentes/estados/EstadoErro.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import CrachaData from '../../componentes/marca/CrachaData.vue';
import CartaoSessao from '../../componentes/workshops/CartaoSessao.vue';
import { criarPedidoWorkshop } from '../../api/pedidos.js';
import { obterWorkshop } from '../../api/publico.js';
import { useFormulario } from '../../composables/useFormulario.js';
import { useTitulo } from '../../composables/useTitulo.js';
import { formatarKz } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import { faixaEtaria, temInscricoesAbertas } from '../../utilitarios/workshops.js';

const route = useRoute();
const router = useRouter();

/** @type {import('vue').Ref<'a-carregar' | 'pronto' | 'nao-existe' | 'erro'>} */
const estado = ref('a-carregar');
const erroCarregar = ref(null);
const workshop = ref(null);

const slug = computed(() => String(route.params.slug ?? '').toLowerCase());
const paginaWorkshop = computed(() => ({ name: 'workshop', params: { slug: slug.value } }));
const abertas = computed(() => temInscricoesAbertas(workshop.value));

const disponivel = (sessao) => sessao.inscricoesAbertas && !sessao.esgotada;
const sessaoDe = (id) => workshop.value?.sessoes.find((sessao) => sessao.id === id) ?? null;

/** Idade (texto do campo) → inteiro, ou null se não for um número inteiro. */
function lerIdade(texto) {
  const valor = String(texto ?? '').trim();
  return /^\d{1,3}$/.test(valor) ? Number(valor) : null;
}

const formulario = useFormulario(
  { sessaoId: '', nome: '', idade: '' },
  {
    sessaoId: (valor) => (sessaoDe(valor) ? '' : 'Escolha uma sessão.'),
    nome: (valor) => {
      const texto = String(valor ?? '').trim();
      if (!texto) return 'Indique o nome de quem vai participar.';
      if (texto.length < 2) return 'O nome tem de ter pelo menos 2 letras.';
      return '';
    },
    idade: (valor, valores) => {
      const sessao = sessaoDe(valores.sessaoId);
      if (!faixaEtaria(sessao)) return '';
      const idade = lerIdade(valor);
      if (idade === null) return 'Indique a idade do participante (em anos).';
      if (idade < sessao.idadeMin || idade > sessao.idadeMax) {
        return `Esta sessão é para participantes dos ${sessao.idadeMin} aos ${sessao.idadeMax} anos.`;
      }
      return '';
    },
  },
  {
    rotulos: { sessaoId: 'Sessão', nome: 'Nome do participante', idade: 'Idade' },
    campoApi: (campo) =>
      ({ 'participante.nome': 'nome', 'participante.idade': 'idade' })[campo] ?? campo,
  },
);
const { valores, erros } = formulario;

const sessao = computed(() => sessaoDe(valores.sessaoId));
const faixa = computed(() => faixaEtaria(sessao.value));

useTitulo(() => (workshop.value ? `Inscrição: ${workshop.value.titulo}` : null));

async function carregar() {
  estado.value = 'a-carregar';
  erroCarregar.value = null;
  try {
    workshop.value = await obterWorkshop(slug.value);
    // Escolhe a sessão sozinho quando só há uma possível (ou a que veio no endereço).
    const possiveis = workshop.value.sessoes.filter(disponivel);
    const pedida = possiveis.find((s) => s.id === route.query.sessao);
    if (!sessaoDe(valores.sessaoId) || !disponivel(sessaoDe(valores.sessaoId))) {
      valores.sessaoId = pedida?.id ?? (possiveis.length === 1 ? possiveis[0].id : '');
    }
    estado.value = 'pronto';
  } catch (falha) {
    erroCarregar.value = falha;
    estado.value = falha?.estado === 404 ? 'nao-existe' : 'erro';
  }
}

function escolher(escolhida) {
  valores.sessaoId = escolhida.id;
  erros.sessaoId = '';
  // A idade pode ter deixado de ser precisa (ou passado a ser): volta a validar se já tem erro.
  if (erros.idade) formulario.validarCampo('idade');
}

function irParaPedido(referencia) {
  return router.push({
    name: 'workshop-pedido',
    params: { slug: slug.value },
    query: { referencia },
  });
}

function enviar() {
  formulario.submeter(
    async () => {
      const idade = faixa.value ? lerIdade(valores.idade) : null;
      const pedido = await criarPedidoWorkshop({
        workshopId: workshop.value.id,
        sessaoId: valores.sessaoId,
        participante: {
          nome: valores.nome.trim(),
          ...(idade === null ? {} : { idade }),
        },
      });
      await irParaPedido(pedido.referencia);
    },
    {
      aoErro(falha) {
        const referencia = falha?.detalhes?.[0]?.referencia;
        if (falha?.codigo === 'PEDIDO_PENDENTE_EXISTE' && referencia) {
          irParaPedido(referencia);
          return true;
        }
        if (falha?.codigo === 'REGRA_NEGOCIO') {
          erros.idade = falha.detalhes?.[0]?.mensagem ?? mensagemErro(falha);
          return true;
        }
        if (falha?.codigo === 'SESSAO_ESGOTADA' || falha?.codigo === 'INSCRICOES_FECHADAS') {
          // A sessão mudou entretanto: mostra as vagas atuais.
          formulario.erroGeral.value = `${mensagemErro(falha)} Escolha outra sessão, se houver.`;
          valores.sessaoId = '';
          carregar();
          return true;
        }
        return false;
      },
    },
  );
}

watch(slug, carregar, { immediate: true });
</script>

<template>
  <div class="inscricao">
    <div v-if="estado === 'a-carregar' && !workshop" class="inscricao__cartao" aria-busy="true">
      <Esqueleto :linhas="6" />
    </div>

    <EstadoVazio
      v-else-if="estado === 'nao-existe'"
      :icone="SearchX"
      :nivel="1"
      titulo="Este workshop não existe"
      texto="Pode ter mudado de endereço ou já não estar disponível."
    >
      <Botao :para="{ name: 'workshops' }">Ver workshops</Botao>
    </EstadoVazio>

    <EstadoErro
      v-else-if="estado === 'erro' && !workshop"
      titulo="Não foi possível abrir a inscrição"
      :mensagem="mensagemErro(erroCarregar)"
      :id-pedido="erroCarregar?.idPedido ?? ''"
      @tentar="carregar"
    />

    <section v-else-if="workshop" class="inscricao__cartao" aria-labelledby="titulo-pagina">
      <RouterLink :to="paginaWorkshop" class="inscricao__voltar texto-pequeno">
        <ArrowLeft :size="16" aria-hidden="true" /> Voltar ao workshop
      </RouterLink>
      <div class="inscricao__cabeca">
        <CrachaData :data="workshop.data" />
        <div>
          <h1 id="titulo-pagina" class="inscricao__titulo">Inscrição</h1>
          <p class="texto-secundario inscricao__workshop">{{ workshop.titulo }}</p>
        </div>
      </div>
      <hr class="filete-titulo" />

      <AvisoEmLinha
        v-if="!abertas"
        tipo="info"
        :titulo="
          workshop.estado === 'cancelado' ? 'Este workshop foi cancelado' : 'Inscrições fechadas'
        "
      >
        {{
          workshop.estado === 'cancelado'
            ? 'Já não é possível inscrever-se.'
            : 'As sessões estão esgotadas ou já começaram.'
        }}
        <RouterLink :to="{ name: 'workshops' }">Ver outros workshops</RouterLink>
      </AvisoEmLinha>

      <form v-else class="inscricao__formulario" novalidate @submit.prevent="enviar">
        <ResumoErros
          v-if="formulario.mostrarResumo.value"
          :ref="(componente) => (formulario.resumo.value = componente)"
          :erros="formulario.listaErros.value"
        />
        <AvisoEmLinha v-if="formulario.erroGeral.value" tipo="erro">
          {{ formulario.erroGeral.value }}
        </AvisoEmLinha>

        <fieldset
          id="campo-sessaoId"
          class="inscricao__sessoes"
          tabindex="-1"
          :aria-describedby="erros.sessaoId ? 'campo-sessaoId-erro' : undefined"
        >
          <legend class="inscricao__legenda">Sessão</legend>
          <p v-if="erros.sessaoId" id="campo-sessaoId-erro" class="inscricao__erro">
            {{ erros.sessaoId }}
          </p>
          <CartaoSessao
            v-for="opcao in workshop.sessoes"
            :key="opcao.id"
            :sessao="opcao"
            selecionavel
            nome="sessao"
            :selecionada="valores.sessaoId === opcao.id"
            @selecionar="escolher"
          />
        </fieldset>

        <Campo
          v-model="valores.nome"
          nome="nome"
          rotulo="Nome do participante"
          ajuda="Quem vai estar presente: pode ser você ou, por exemplo, um filho."
          autocomplete="off"
          :maxlength="80"
          :erro="erros.nome"
          @blur="formulario.aoSair('nome')"
        />
        <Campo
          v-if="faixa"
          v-model="valores.idade"
          nome="idade"
          rotulo="Idade do participante"
          tipo="number"
          inputmode="numeric"
          sufixo="anos"
          :ajuda="`Esta sessão é para participantes: ${faixa.toLowerCase()}.`"
          :erro="erros.idade"
          @blur="formulario.aoSair('idade')"
        />

        <div v-if="sessao" class="inscricao__resumo" aria-live="polite">
          <p class="inscricao__linha">
            <span>{{ sessao.publico }}</span>
            <span class="texto-preco">{{ formatarKz(sessao.precoKz) }}</span>
          </p>
          <p class="texto-pequeno texto-secundario inscricao__nota">
            O pagamento combina-se no WhatsApp. O lugar fica garantido quando for confirmado.
          </p>
        </div>

        <Botao
          tipo="submit"
          largura-total
          :a-carregar="formulario.aEnviar.value"
          texto-a-carregar="A registar a inscrição…"
        >
          Confirmar inscrição
        </Botao>
      </form>
    </section>
  </div>
</template>

<style scoped>
.inscricao {
  display: grid;
  justify-items: center;
  width: 100%;
  max-width: 560px;
}

.inscricao__cartao {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
  width: 100%;
  padding: var(--esp-6);
  border: var(--filete);
  border-radius: var(--raio-m);
  background: var(--branco);
  box-shadow: var(--sombra-1);
}

.inscricao__voltar {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
  justify-self: start;
  min-height: var(--alvo-minimo);
}

.inscricao__cabeca {
  display: flex;
  align-items: center;
  gap: var(--esp-4);
}

.inscricao__titulo {
  margin: 0;
  font-size: 2rem;
}

.inscricao__workshop {
  margin: 0;
}

.inscricao__formulario {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-6);
}

.inscricao__sessoes {
  display: grid;
  gap: var(--esp-3);
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.inscricao__sessoes:focus {
  outline: none;
}

.inscricao__legenda {
  margin-bottom: var(--esp-2);
  padding: 0;
  font-weight: 600;
}

.inscricao__erro {
  margin: 0;
  color: var(--erro);
  font-weight: 600;
}

.inscricao__resumo {
  display: grid;
  gap: var(--esp-2);
  padding: var(--esp-4);
  border-radius: var(--raio-m);
  background: var(--creme-100);
}

.inscricao__linha {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--esp-2);
  margin: 0;
  font-weight: 600;
}

.inscricao__nota {
  margin: 0;
}

@media (min-width: 600px) {
  .inscricao__cartao {
    padding: var(--esp-8);
  }
}
</style>
