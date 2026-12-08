<script setup>
// Detalhe do workshop (DESIGN.md 12.5): cabeçalho com imagem e curva da marca, crachá de data
// grande, título display, local com mapa; temas em 2 colunas com filete; sessões; "Inscrever-me".
// Mostra logo o cartão do catálogo (se já o houver) e completa com o WorkshopDetalhe da API.
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { ArrowLeft, CalendarDays, ExternalLink, MapPin, SearchX } from 'lucide-vue-next';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import Botao from '../../componentes/base/Botao.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import AvisoArranque from '../../componentes/estados/AvisoArranque.vue';
import EstadoErro from '../../componentes/estados/EstadoErro.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import PartilhaCurso from '../../componentes/cursos/PartilhaCurso.vue';
import CrachaData from '../../componentes/marca/CrachaData.vue';
import CurvaMarca from '../../componentes/marca/CurvaMarca.vue';
import CartaoSessao from '../../componentes/workshops/CartaoSessao.vue';
import TemasWorkshop from '../../componentes/workshops/TemasWorkshop.vue';
import { obterWorkshop } from '../../api/publico.js';
import { useArranqueFrio } from '../../composables/useArranqueFrio.js';
import { useTitulo } from '../../composables/useTitulo.js';
import { useCatalogo } from '../../stores/catalogo.js';
import { formatarData } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import { temInscricoesAbertas } from '../../utilitarios/workshops.js';

const route = useRoute();
const catalogo = useCatalogo();
const { verificar } = useArranqueFrio();

/** @type {import('vue').Ref<'a-carregar' | 'pronto' | 'nao-existe' | 'erro'>} */
const estado = ref('a-carregar');
const erro = ref(null);
const detalhe = ref(null);
const imagemFalhou = ref(false);

const slug = computed(() => String(route.params.slug ?? '').toLowerCase());
const workshop = computed(
  () => detalhe.value ?? catalogo.workshops.find((w) => w.slug === slug.value) ?? null,
);
const paragrafos = computed(() =>
  (detalhe.value?.descricao ?? '')
    .split(/\n\s*\n/)
    .map((paragrafo) => paragrafo.trim())
    .filter(Boolean),
);
const morada = computed(() => {
  const local = workshop.value?.local;
  return local ? [local.nome, local.endereco, local.cidade].filter(Boolean).join(', ') : '';
});
const abertas = computed(() => temInscricoesAbertas(detalhe.value));
const endereco = computed(() => window.location.origin + route.fullPath.split(/[?#]/)[0]);
const inscrever = computed(() => ({ name: 'workshop-inscrever', params: { slug: slug.value } }));

useTitulo(
  () => (estado.value === 'nao-existe' ? 'Workshop não encontrado' : workshop.value?.titulo),
  () => (estado.value === 'nao-existe' ? null : workshop.value?.resumo),
);

async function carregar() {
  estado.value = 'a-carregar';
  erro.value = null;
  detalhe.value = null;
  imagemFalhou.value = false;
  if (!workshop.value) verificar();
  try {
    detalhe.value = await obterWorkshop(slug.value);
    estado.value = 'pronto';
  } catch (falha) {
    erro.value = falha;
    estado.value = falha?.estado === 404 ? 'nao-existe' : 'erro';
  }
}

watch(slug, carregar, { immediate: true });
</script>

<template>
  <section v-if="estado === 'nao-existe'" class="secao">
    <div class="contentor">
      <EstadoVazio
        :icone="SearchX"
        :nivel="1"
        titulo="Este workshop não existe"
        texto="Pode ter mudado de endereço ou já não estar disponível. Veja os próximos workshops."
      >
        <Botao :para="{ name: 'workshops' }">Ver workshops</Botao>
      </EstadoVazio>
    </div>
  </section>

  <section v-else-if="estado === 'erro' && !workshop" class="secao">
    <div class="contentor">
      <EstadoErro
        titulo="Não foi possível carregar o workshop"
        :mensagem="mensagemErro(erro)"
        :id-pedido="erro?.idPedido ?? ''"
        @tentar="carregar"
      />
    </div>
  </section>

  <section v-else-if="!workshop" class="secao" aria-busy="true">
    <div class="contentor workshop__esqueleto">
      <AvisoArranque />
      <Esqueleto forma="bloco" altura="clamp(180px, 40vw, 360px)" />
      <Esqueleto :linhas="4" />
    </div>
  </section>

  <article v-else class="workshop" :aria-busy="estado === 'a-carregar'">
    <header class="workshop__cabecalho">
      <div
        v-if="workshop.imagemUrl && !imagemFalhou"
        class="workshop__imagem"
        :class="{ 'workshop__imagem--apagada': workshop.estado !== 'publicado' }"
      >
        <img :src="workshop.imagemUrl" alt="" @error="imagemFalhou = true" />
      </div>
      <div class="contentor workshop__titulo-bloco">
        <RouterLink :to="{ name: 'workshops' }" class="workshop__voltar texto-pequeno">
          <ArrowLeft :size="16" aria-hidden="true" /> Workshops
        </RouterLink>
        <div class="workshop__identidade">
          <CrachaData :data="workshop.data" grande class="workshop__data" />
          <div class="workshop__textos">
            <p class="texto-etiqueta workshop__tipo">Workshop presencial</p>
            <h1 class="texto-display workshop__titulo">{{ workshop.titulo }}</h1>
            <p class="texto-corpo-lg texto-secundario workshop__resumo">{{ workshop.resumo }}</p>
          </div>
        </div>
        <ul class="workshop__factos">
          <li>
            <CalendarDays :size="18" aria-hidden="true" />
            <span class="workshop__data-longa">{{ formatarData(workshop.data, 'longa') }}</span>
          </li>
          <li v-if="morada">
            <MapPin :size="18" aria-hidden="true" />
            <span>
              {{ morada }}
              <a
                v-if="workshop.local.mapaUrl"
                :href="workshop.local.mapaUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="workshop__mapa"
              >
                Ver no mapa<ExternalLink :size="14" aria-hidden="true" />
                <span class="so-leitor-ecra"> (abre noutra janela)</span>
              </a>
            </span>
          </li>
        </ul>
      </div>
      <CurvaMarca cor="var(--creme-50)" />
    </header>

    <div class="contentor workshop__corpo">
      <AvisoEmLinha
        v-if="workshop.estado === 'cancelado'"
        tipo="erro"
        titulo="Este workshop foi cancelado"
      >
        {{ detalhe?.motivoCancelamento || 'Pedimos desculpa pelo incómodo.' }}
        Se já tinha pago, vamos entrar em contacto consigo.
      </AvisoEmLinha>
      <AvisoEmLinha
        v-else-if="workshop.estado === 'encerrado'"
        tipo="info"
        titulo="Este workshop já terminou"
      >
        Veja os próximos workshops ou siga-nos nas redes sociais para saber das novas datas.
      </AvisoEmLinha>

      <EstadoErro
        v-if="estado === 'erro'"
        titulo="Não foi possível carregar as sessões"
        :mensagem="mensagemErro(erro)"
        @tentar="carregar"
      />
      <Esqueleto v-else-if="!detalhe" :linhas="6" />

      <template v-else>
        <section v-if="detalhe.temas.length" aria-labelledby="titulo-temas">
          <h2 id="titulo-temas" class="texto-h3">O que vamos abordar</h2>
          <hr class="filete-titulo" />
          <TemasWorkshop :temas="detalhe.temas" />
        </section>

        <section aria-labelledby="titulo-sessoes">
          <h2 id="titulo-sessoes" class="texto-h3">Sessões</h2>
          <hr class="filete-titulo" />
          <ul class="workshop__sessoes">
            <li v-for="sessao in detalhe.sessoes" :key="sessao.id">
              <CartaoSessao :sessao="sessao" />
            </li>
          </ul>
          <div v-if="workshop.estado === 'publicado'" class="workshop__acao">
            <Botao v-if="abertas" :para="inscrever">Inscrever-me</Botao>
            <p v-else class="texto-secundario workshop__fechado" role="note">
              As inscrições estão fechadas: as sessões estão esgotadas ou já começaram.
            </p>
            <p v-if="abertas" class="texto-pequeno texto-secundario workshop__nota">
              O lugar fica garantido quando o pagamento for confirmado.
            </p>
          </div>
        </section>

        <section v-if="paragrafos.length" aria-labelledby="titulo-sobre-workshop">
          <h2 id="titulo-sobre-workshop" class="texto-h3">Sobre o workshop</h2>
          <div class="largura-leitura workshop__descricao">
            <p v-for="(paragrafo, i) in paragrafos" :key="i">{{ paragrafo }}</p>
          </div>
        </section>
      </template>

      <section aria-labelledby="titulo-partilhar">
        <h2 id="titulo-partilhar" class="texto-h3">Partilhar</h2>
        <PartilhaCurso :titulo="workshop.titulo" :endereco="endereco" />
      </section>
    </div>
  </article>
</template>

<style scoped>
.workshop__esqueleto {
  display: grid;
  gap: var(--esp-6);
}

.workshop__cabecalho {
  position: relative;
  overflow: hidden;
  background: var(--creme-100);
}

.workshop__imagem {
  position: absolute;
  inset: 0;
}

.workshop__imagem img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.18;
}

.workshop__imagem--apagada img {
  filter: grayscale(1);
}

.workshop__titulo-bloco {
  position: relative;
  display: grid;
  gap: var(--esp-6);
  padding-block: var(--esp-6) var(--esp-8);
}

.workshop__voltar {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
  justify-self: start;
  min-height: var(--alvo-minimo);
}

.workshop__identidade {
  display: grid;
  gap: var(--esp-6);
  align-items: center;
}

.workshop__data {
  box-shadow: var(--sombra-1);
}

.workshop__textos {
  display: grid;
  gap: var(--esp-3);
}

.workshop__tipo,
.workshop__titulo,
.workshop__resumo {
  margin: 0;
}

.workshop__tipo {
  color: var(--ouro-700);
}

.workshop__titulo {
  text-transform: uppercase;
  letter-spacing: 0.02em;
  overflow-wrap: anywhere;
}

.workshop__factos {
  display: grid;
  gap: var(--esp-3);
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--tinta-700);
}

.workshop__factos li {
  display: flex;
  gap: var(--esp-2);
  align-items: flex-start;
}

.workshop__factos svg {
  flex: none;
  margin-top: 3px;
  color: var(--ouro-700);
}

.workshop__data-longa {
  display: inline-block;
}

.workshop__data-longa::first-letter {
  text-transform: uppercase;
}

.workshop__mapa {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
  margin-left: var(--esp-2);
  font-weight: 600;
}

.workshop__mapa svg {
  margin-top: 0;
}

.workshop__corpo {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-12);
  padding-block: var(--esp-8) var(--espaco-secao);
}

.workshop__corpo > section h2 {
  margin-bottom: 0;
}

.workshop__sessoes {
  display: grid;
  gap: var(--esp-4);
  margin: var(--esp-6) 0 0;
  padding: 0;
  list-style: none;
}

.workshop__acao {
  display: grid;
  justify-items: start;
  gap: var(--esp-2);
  margin-top: var(--esp-6);
}

.workshop__fechado,
.workshop__nota {
  margin: 0;
}

.workshop__descricao {
  display: grid;
  gap: var(--esp-4);
  margin-top: var(--esp-4);
}

.workshop__descricao p {
  margin: 0;
}

@media (min-width: 640px) {
  .workshop__identidade {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .workshop__sessoes {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
