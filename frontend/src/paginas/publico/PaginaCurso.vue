<script setup>
// Detalhe do curso (DESIGN.md 12.3). Mostra logo o cartão do catálogo (se já o houver) e completa
// com o CursoDetalhe da API. Só as aulas gratuitas trazem idVideo; as restantes aparecem fechadas.
import { computed, nextTick, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { ArrowLeft, BookOpen, Check, CirclePlay, Clock, SearchX } from 'lucide-vue-next';
import Botao from '../../componentes/base/Botao.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import AvisoArranque from '../../componentes/estados/AvisoArranque.vue';
import EstadoErro from '../../componentes/estados/EstadoErro.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import CartaoCompra from '../../componentes/cursos/CartaoCompra.vue';
import LeitorVideo from '../../componentes/cursos/LeitorVideo.vue';
import PartilhaCurso from '../../componentes/cursos/PartilhaCurso.vue';
import ProgramaCurso from '../../componentes/cursos/ProgramaCurso.vue';
import { obterCurso } from '../../api/publico.js';
import { useArranqueFrio } from '../../composables/useArranqueFrio.js';
import { useInscricaoCurso } from '../../composables/useInscricaoCurso.js';
import { useTitulo } from '../../composables/useTitulo.js';
import { useCatalogo } from '../../stores/catalogo.js';
import { useConfiguracoes } from '../../stores/configuracoes.js';
import { formatarDuracao } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import { capaCurso } from '../../utilitarios/youtube.js';

const route = useRoute();
const catalogo = useCatalogo();
const configuracoes = useConfiguracoes();
const { verificar } = useArranqueFrio();

/** @type {import('vue').Ref<'a-carregar' | 'pronto' | 'nao-existe' | 'erro'>} */
const estado = ref('a-carregar');
const erro = ref(null);
const detalhe = ref(null);
/** Aula de amostra escolhida no programa (no lugar do vídeo de apresentação). */
const amostra = ref(null);
const leitor = ref(null);

const slug = computed(() => String(route.params.slug ?? '').toLowerCase());
/** O detalhe, ou o cartão do catálogo enquanto o detalhe não chega. */
const curso = computed(() => detalhe.value ?? catalogo.porSlug(slug.value));
const capa = computed(() => (curso.value ? capaCurso(curso.value) : null));
const capaFalhou = ref(false);
const paragrafos = computed(() =>
  (detalhe.value?.descricao ?? '')
    .split(/\n\s*\n/)
    .map((paragrafo) => paragrafo.trim())
    .filter(Boolean),
);
const aulas = computed(() =>
  curso.value?.totalAulas === 1 ? '1 aula' : `${curso.value?.totalAulas ?? 0} aulas`,
);
const endereco = computed(() => window.location.origin + route.fullPath.split(/[?#]/)[0]);
const sobreFormadora = computed(() => {
  const texto = configuracoes.sobre?.texto?.trim() ?? '';
  if (texto.length <= 280) return texto;
  return `${texto.slice(0, 280).replace(/\s+\S*$/, '')}…`;
});

/** O que está no leitor: a amostra escolhida ou o vídeo de apresentação. */
const video = computed(() => {
  if (amostra.value) {
    return {
      id: amostra.value.idVideo,
      titulo: `Vídeo da aula: ${amostra.value.titulo}`,
      iniciar: true,
    };
  }
  if (curso.value?.idVideoApresentacao) {
    return {
      id: curso.value.idVideoApresentacao,
      titulo: `Vídeo de apresentação: ${curso.value.titulo}`,
      iniciar: false,
    };
  }
  return null;
});

const {
  estado: estadoInscricao,
  aInscrever,
  erro: erroInscricao,
  inscrever,
} = useInscricaoCurso(curso);

useTitulo(
  () => (estado.value === 'nao-existe' ? 'Curso não encontrado' : curso.value?.titulo),
  () => (estado.value === 'nao-existe' ? null : curso.value?.resumo),
);

async function carregar() {
  estado.value = 'a-carregar';
  erro.value = null;
  detalhe.value = null;
  amostra.value = null;
  capaFalhou.value = false;
  if (!curso.value) verificar();
  try {
    detalhe.value = await obterCurso(slug.value);
    estado.value = 'pronto';
  } catch (falha) {
    erro.value = falha;
    estado.value = falha?.estado === 404 ? 'nao-existe' : 'erro';
  }
}

async function verAmostra(aula) {
  amostra.value = aula;
  await nextTick();
  leitor.value?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  leitor.value?.focus({ preventScroll: true });
}

watch(slug, carregar, { immediate: true });
</script>

<template>
  <!-- Inexistente ou não publicado. -->
  <section v-if="estado === 'nao-existe'" class="secao">
    <div class="contentor">
      <EstadoVazio
        :icone="SearchX"
        :nivel="1"
        titulo="Este curso não existe"
        texto="Pode ter mudado de endereço ou já não estar disponível. Veja os cursos que temos agora."
      >
        <Botao :para="{ name: 'cursos' }">Ver cursos</Botao>
      </EstadoVazio>
    </div>
  </section>

  <section v-else-if="estado === 'erro' && !curso" class="secao">
    <div class="contentor">
      <EstadoErro
        titulo="Não foi possível carregar o curso"
        :mensagem="mensagemErro(erro)"
        :id-pedido="erro?.idPedido ?? ''"
        @tentar="carregar"
      />
    </div>
  </section>

  <!-- Sem nada para mostrar ainda (primeira visita, API a acordar). -->
  <section v-else-if="!curso" class="secao" aria-busy="true">
    <div class="contentor curso">
      <div class="curso__principal">
        <AvisoArranque class="curso__aviso" />
        <Esqueleto forma="bloco" altura="clamp(180px, 40vw, 420px)" />
        <Esqueleto :linhas="4" />
      </div>
    </div>
  </section>

  <article v-else class="secao curso-pagina" :aria-busy="estado === 'a-carregar'">
    <div class="contentor">
      <RouterLink :to="{ name: 'cursos' }" class="curso__voltar texto-pequeno">
        <ArrowLeft :size="16" aria-hidden="true" /> Cursos
      </RouterLink>
    </div>

    <div class="contentor curso">
      <div class="curso__principal">
        <div ref="leitor" class="curso__media" tabindex="-1">
          <LeitorVideo
            v-if="video"
            :id-video="video.id"
            :titulo="video.titulo"
            :iniciar="video.iniciar"
          />
          <div v-else class="curso__capa">
            <img v-if="capa && !capaFalhou" :src="capa" alt="" @error="capaFalhou = true" />
            <BookOpen v-else :size="56" :stroke-width="1.25" aria-hidden="true" />
          </div>
          <p v-if="amostra" class="texto-pequeno curso__a-ver">
            A ver a aula de amostra: <strong>{{ amostra.titulo }}</strong>
            <button
              v-if="curso.idVideoApresentacao"
              type="button"
              class="curso__repor"
              @click="amostra = null"
            >
              Voltar à apresentação
            </button>
          </p>
        </div>

        <header class="curso__cabecalho">
          <p class="texto-etiqueta curso__tipo">Curso online</p>
          <h1 class="curso__titulo">{{ curso.titulo }}</h1>
          <p class="texto-corpo-lg texto-secundario">{{ curso.resumo }}</p>
          <ul class="curso__factos">
            <li><CirclePlay :size="18" aria-hidden="true" /> {{ aulas }}</li>
            <li v-if="curso.duracaoTotalMin">
              <Clock :size="18" aria-hidden="true" /> {{ formatarDuracao(curso.duracaoTotalMin) }}
            </li>
          </ul>
        </header>

        <EstadoErro
          v-if="estado === 'erro'"
          titulo="Não foi possível carregar o programa"
          :mensagem="mensagemErro(erro)"
          @tentar="carregar"
        />
        <Esqueleto v-else-if="!detalhe" :linhas="6" />

        <template v-else>
          <section v-if="detalhe.aprendizagens.length" aria-labelledby="titulo-aprender">
            <h2 id="titulo-aprender" class="texto-h3">O que vai aprender</h2>
            <ul class="curso__aprender">
              <li v-for="item in detalhe.aprendizagens" :key="item">
                <Check :size="20" aria-hidden="true" /> {{ item }}
              </li>
            </ul>
          </section>

          <section aria-labelledby="titulo-programa">
            <h2 id="titulo-programa" class="texto-h3">Programa</h2>
            <ProgramaCurso
              v-if="detalhe.modulos.length"
              :modulos="detalhe.modulos"
              :aula-atual="amostra?.id ?? null"
              @ver="verAmostra"
            />
            <p v-else class="texto-secundario">As aulas estão a ser preparadas.</p>
          </section>

          <section v-if="paragrafos.length" aria-labelledby="titulo-sobre-curso">
            <h2 id="titulo-sobre-curso" class="texto-h3">Sobre o curso</h2>
            <div class="largura-leitura curso__descricao">
              <p v-for="(paragrafo, i) in paragrafos" :key="i">{{ paragrafo }}</p>
            </div>
          </section>

          <section v-if="curso.publicoAlvo" aria-labelledby="titulo-para-quem">
            <h2 id="titulo-para-quem" class="texto-h3">Para quem é</h2>
            <p class="largura-leitura">{{ curso.publicoAlvo }}</p>
          </section>
        </template>

        <section v-if="sobreFormadora" aria-labelledby="titulo-formadora">
          <h2 id="titulo-formadora" class="texto-h3">A formadora</h2>
          <p class="largura-leitura">{{ sobreFormadora }}</p>
          <RouterLink :to="{ name: 'inicio', hash: '#sobre' }">Saber mais</RouterLink>
        </section>

        <section aria-labelledby="titulo-partilhar">
          <h2 id="titulo-partilhar" class="texto-h3">Partilhar</h2>
          <PartilhaCurso :titulo="curso.titulo" :endereco="endereco" />
        </section>
      </div>

      <aside class="curso__lateral" aria-label="Inscrição">
        <div class="curso__compra">
          <CartaoCompra
            :curso="curso"
            :estado="estadoInscricao"
            :a-inscrever="aInscrever"
            :erro="erroInscricao"
            @inscrever="inscrever"
          />
        </div>
      </aside>
    </div>

    <!-- Telemóvel: preço e botão sempre à mão. -->
    <div class="curso__barra">
      <CartaoCompra
        :curso="curso"
        :estado="estadoInscricao"
        :a-inscrever="aInscrever"
        :erro="erroInscricao"
        compacto
        @inscrever="inscrever"
      />
    </div>
  </article>
</template>

<style scoped>
.curso__voltar {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
  min-height: var(--alvo-minimo);
  margin-bottom: var(--esp-2);
}

.curso {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-8);
}

.curso__principal {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-8);
  align-content: start;
}

.curso__principal > section h2 {
  margin-bottom: var(--esp-4);
}

.curso__aviso {
  margin-bottom: var(--esp-4);
}

.curso__media:focus {
  outline: none;
}

.curso__capa {
  display: grid;
  place-items: center;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: var(--raio-l);
  background: var(--creme-100);
  color: var(--ouro-600);
}

.curso__capa img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.curso__a-ver {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-2) var(--esp-4);
  align-items: center;
  margin: var(--esp-3) 0 0;
}

.curso__repor {
  min-height: var(--alvo-minimo);
  padding: 0;
  border: 0;
  background: none;
  color: var(--ouro-900);
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
}

.curso__cabecalho {
  display: grid;
  gap: var(--esp-3);
}

.curso__cabecalho p {
  margin: 0;
}

.curso__tipo {
  color: var(--ouro-700);
}

.curso__titulo {
  margin: 0;
}

.curso__factos {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-6);
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--tinta-700);
}

.curso__factos li,
.curso__aprender li {
  display: flex;
  gap: var(--esp-2);
  align-items: flex-start;
}

.curso__factos svg,
.curso__aprender svg {
  flex: none;
  margin-top: 3px;
  color: var(--ouro-700);
}

.curso__descricao {
  display: grid;
  gap: var(--esp-4);
}

.curso__descricao p {
  margin: 0;
}

.curso__aprender {
  display: grid;
  gap: var(--esp-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

/* Telemóvel: cartão lateral escondido; barra fixa no fundo. */
.curso__lateral {
  display: none;
}

.curso__barra {
  position: fixed;
  inset: auto 0 0;
  z-index: 20;
  padding: var(--esp-3) var(--margem-lateral) calc(var(--esp-3) + env(safe-area-inset-bottom));
  border-top: var(--filete);
  background: var(--branco);
  box-shadow: 0 -4px 16px rgb(43 31 23 / 8%);
}

.curso-pagina {
  padding-bottom: calc(var(--espaco-secao) + 88px);
}

@media (min-width: 600px) {
  .curso__aprender {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* Desktop: 8 + 4 colunas, cartão de compra fixo (DESIGN 12.3). */
@media (min-width: 900px) {
  .curso {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    gap: var(--esp-12);
  }

  .curso__lateral {
    display: block;
  }

  .curso__compra {
    position: sticky;
    top: calc(64px + var(--esp-6));
    padding: var(--esp-6);
    border: var(--filete);
    border-radius: var(--raio-l);
    background: var(--branco);
    box-shadow: var(--sombra-1);
  }

  .curso__barra {
    display: none;
  }

  .curso-pagina {
    padding-bottom: var(--espaco-secao);
  }
}
</style>
