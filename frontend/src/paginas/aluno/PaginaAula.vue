<script setup>
// Leitor de aula (DESIGN.md 6.6 e 12.9): vídeo 16:9 sobre café, título, anterior / concluída /
// seguinte e a descrição. Programa numa coluna lateral no desktop e num painel inferior no
// telemóvel. Sem aula no endereço, abre a última aula aberta (ou a primeira por fazer).
import { computed, nextTick, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  ListVideo,
  Lock,
  SearchX,
  X,
} from 'lucide-vue-next';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import Botao from '../../componentes/base/Botao.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import EstadoErro from '../../componentes/estados/EstadoErro.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import LeitorVideo from '../../componentes/cursos/LeitorVideo.vue';
import ProgramaLeitor from '../../componentes/cursos/ProgramaLeitor.vue';
import CartaoCertificado from '../../componentes/certificados/CartaoCertificado.vue';
import { guardarUltimaAula, marcarAula, obterCursoAluno } from '../../api/cursosAluno.js';
import { useTitulo } from '../../composables/useTitulo.js';
import { useNotificacoes } from '../../stores/notificacoes.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';

const route = useRoute();
const router = useRouter();
const notificacoes = useNotificacoes();

/** @type {import('vue').Ref<'a-carregar' | 'pronto' | 'sem-acesso' | 'nao-existe' | 'erro'>} */
const estado = ref('a-carregar');
const erro = ref(null);
const curso = ref(null);
const progresso = ref(null);
const aMarcar = ref(false);
const acabouDeConcluir = ref(false);
/** Certificado emitido ao concluir (API.md 6: vem na resposta da última aula). */
const certificado = ref(null);
const painel = ref(null);
const titulo = ref(null);

const slug = computed(() => String(route.params.slug ?? '').toLowerCase());
const aulas = computed(() => (curso.value?.modulos ?? []).flatMap((modulo) => modulo.aulas));
const indice = computed(() => aulas.value.findIndex((aula) => aula.id === route.params.aulaId));
const aula = computed(() => aulas.value[indice.value] ?? null);
const anterior = computed(() => (indice.value > 0 ? aulas.value[indice.value - 1] : null));
const seguinte = computed(() => aulas.value[indice.value + 1] ?? null);
const concluidas = computed(() => new Set(progresso.value?.aulasConcluidas ?? []));
const aulaConcluida = computed(() => Boolean(aula.value && concluidas.value.has(aula.value.id)));
const textoProgresso = computed(
  () =>
    `${concluidas.value.size} de ${aulas.value.length} aulas · ${progresso.value?.percentagem ?? 0} %`,
);
const paragrafos = computed(() =>
  (aula.value?.descricao ?? '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean),
);

useTitulo(() =>
  aula.value && curso.value ? `${aula.value.titulo} · ${curso.value.titulo}` : null,
);

const paraAula = (aulaId) => ({ name: 'aprender', params: { slug: slug.value, aulaId } });

/** Aula a abrir quando o endereço não a diz (ou diz uma que já não existe). */
function aulaInicial() {
  const ids = aulas.value.map((a) => a.id);
  const ultima = progresso.value?.ultimaAulaId;
  if (ultima && ids.includes(ultima)) return ultima;
  return ids.find((id) => !concluidas.value.has(id)) ?? ids[0];
}

async function carregar() {
  estado.value = 'a-carregar';
  try {
    const dados = await obterCursoAluno(slug.value);
    curso.value = dados.curso;
    progresso.value = dados.progresso;
    estado.value = 'pronto';
    escolherAula();
  } catch (falha) {
    erro.value = falha;
    if (falha?.codigo === 'SEM_ACESSO_AO_CURSO') estado.value = 'sem-acesso';
    else if (falha?.estado === 404) estado.value = 'nao-existe';
    else estado.value = 'erro';
  }
}

function escolherAula() {
  if (estado.value !== 'pronto' || !aulas.value.length) return;
  if (!aula.value) router.replace(paraAula(aulaInicial()));
}

// Ao mudar de aula: guarda-a como a última aberta (sem esperar nem incomodar se falhar),
// volta ao topo e leva o foco ao título, para quem usa leitor de ecrã.
watch(
  () => aula.value?.id,
  async (id) => {
    if (!id) return;
    acabouDeConcluir.value = false;
    guardarUltimaAula(slug.value, id).catch(() => {});
    if (progresso.value) progresso.value = { ...progresso.value, ultimaAulaId: id };
    await nextTick();
    window.scrollTo?.({ top: 0 });
    titulo.value?.focus({ preventScroll: true });
  },
);

watch(() => route.params.aulaId, escolherAula);
watch(slug, carregar, { immediate: true });

async function alternarConcluida() {
  if (!aula.value || aMarcar.value) return;
  const marcar = !aulaConcluida.value;
  aMarcar.value = true;
  try {
    const antes = progresso.value?.concluidoEm;
    const resposta = await marcarAula(slug.value, aula.value.id, marcar);
    progresso.value = { ...resposta.progresso, ultimaAulaId: aula.value.id };
    if (marcar) {
      notificacoes.mostrar('Aula marcada como concluída.');
      acabouDeConcluir.value = !antes && Boolean(resposta.progresso.concluidoEm);
      if (resposta.certificado) certificado.value = resposta.certificado;
    }
  } catch (falha) {
    notificacoes.mostrar(mensagemErro(falha));
  } finally {
    aMarcar.value = false;
  }
}

function abrirPainel() {
  painel.value?.showModal();
}

function fecharPainel() {
  painel.value?.close();
}
</script>

<template>
  <div class="aula">
    <header class="aula__topo">
      <RouterLink :to="{ name: 'conta-cursos' }" class="aula__voltar">
        <ArrowLeft :size="20" aria-hidden="true" />
        <span>Os meus cursos</span>
      </RouterLink>
      <template v-if="estado === 'pronto' && curso">
        <p class="aula__curso">{{ curso.titulo }}</p>
        <div class="aula__progresso" :title="textoProgresso">
          <span class="so-leitor-ecra">Progresso: {{ textoProgresso }}</span>
          <span class="aula__barra" aria-hidden="true">
            <span class="aula__barra-cheia" :style="{ width: `${progresso?.percentagem ?? 0}%` }" />
          </span>
          <span class="aula__percentagem texto-pequeno" aria-hidden="true">
            {{ progresso?.percentagem ?? 0 }} %
          </span>
        </div>
      </template>
    </header>

    <div v-if="estado === 'a-carregar'" class="aula__esqueleto contentor" aria-busy="true">
      <Esqueleto forma="bloco" altura="min(56vw, 480px)" />
      <Esqueleto :linhas="3" />
    </div>

    <div v-else-if="estado === 'sem-acesso'" class="contentor aula__estado">
      <EstadoVazio
        :icone="Lock"
        :nivel="1"
        titulo="Ainda não tem acesso a este curso"
        texto="O curso abre aqui depois de o pagamento ser confirmado."
      >
        <Botao :para="{ name: 'curso', params: { slug } }">Ver o curso</Botao>
      </EstadoVazio>
    </div>

    <div v-else-if="estado === 'nao-existe'" class="contentor aula__estado">
      <EstadoVazio
        :icone="SearchX"
        :nivel="1"
        titulo="Este curso não existe"
        texto="Pode ter mudado de endereço. Os seus cursos estão todos na sua área."
      >
        <Botao :para="{ name: 'conta-cursos' }">Os meus cursos</Botao>
      </EstadoVazio>
    </div>

    <div v-else-if="estado === 'erro'" class="contentor aula__estado">
      <EstadoErro
        titulo="Não foi possível abrir o curso"
        :mensagem="mensagemErro(erro)"
        :id-pedido="erro?.idPedido ?? ''"
        @tentar="carregar"
      />
    </div>

    <div v-else-if="!aulas.length" class="contentor aula__estado">
      <EstadoVazio
        :icone="ListVideo"
        :nivel="1"
        titulo="Este curso ainda não tem aulas"
        texto="As aulas aparecem aqui assim que forem publicadas."
      />
    </div>

    <div v-else-if="aula" class="aula__grelha">
      <div class="aula__principal">
        <div class="aula__video">
          <LeitorVideo :id-video="aula.idVideo" :titulo="`Vídeo da aula: ${aula.titulo}`" />
        </div>

        <div class="aula__corpo">
          <p class="aula__posicao texto-pequeno">Aula {{ indice + 1 }} de {{ aulas.length }}</p>
          <h1 ref="titulo" class="aula__titulo" tabindex="-1">{{ aula.titulo }}</h1>

          <AvisoEmLinha
            v-if="acabouDeConcluir"
            tipo="sucesso"
            titulo="Parabéns, concluiu o curso!"
            class="aula__parabens"
          >
            <p>
              Terminou todas as aulas de {{ curso.titulo }}.{{
                certificado ? ' O seu certificado está pronto.' : ''
              }}
            </p>
          </AvisoEmLinha>
          <CartaoCertificado
            v-if="acabouDeConcluir && certificado"
            :codigo="certificado.codigo"
            :titulo-curso="curso.titulo"
            :slug="curso.slug"
            brilho
            class="aula__certificado"
          />

          <div class="aula__acoes">
            <Botao
              variante="secundario"
              :para="anterior ? paraAula(anterior.id) : undefined"
              :desativado="!anterior"
              class="aula__navegar"
            >
              <template #icone><ChevronLeft :size="18" aria-hidden="true" /></template>
              Anterior
            </Botao>
            <Botao
              :variante="aulaConcluida ? 'secundario' : 'principal'"
              :a-carregar="aMarcar"
              texto-a-carregar="A guardar…"
              :aria-pressed="aulaConcluida ? 'true' : 'false'"
              class="aula__marcar"
              @click="alternarConcluida"
            >
              <template v-if="aulaConcluida" #icone>
                <CircleCheck :size="18" aria-hidden="true" />
              </template>
              {{ aulaConcluida ? 'Concluída' : 'Marcar como concluída' }}
            </Botao>
            <Botao
              variante="secundario"
              :para="seguinte ? paraAula(seguinte.id) : undefined"
              :desativado="!seguinte"
              class="aula__navegar"
            >
              <span class="aula__seguinte">
                Seguinte <ChevronRight :size="18" aria-hidden="true" />
              </span>
            </Botao>
          </div>

          <div v-if="paragrafos.length" class="aula__descricao">
            <p v-for="(paragrafo, i) in paragrafos" :key="i">{{ paragrafo }}</p>
          </div>

          <Botao
            variante="secundario"
            largura-total
            class="aula__abrir-programa"
            @click="abrirPainel"
          >
            <template #icone><ListVideo :size="18" aria-hidden="true" /></template>
            Programa ({{ concluidas.size }}/{{ aulas.length }})
          </Botao>
        </div>
      </div>

      <aside class="aula__lateral" aria-label="Programa">
        <ProgramaLeitor
          :slug="slug"
          :modulos="curso.modulos"
          :aula-atual="aula.id"
          :concluidas="concluidas"
        />
      </aside>

      <dialog ref="painel" class="aula__painel" aria-labelledby="titulo-painel">
        <div class="aula__painel-topo">
          <h2 id="titulo-painel" class="aula__painel-titulo">
            Programa ({{ concluidas.size }}/{{ aulas.length }})
          </h2>
          <button type="button" class="aula__fechar" @click="fecharPainel">
            <X :size="22" aria-hidden="true" />
            <span class="so-leitor-ecra">Fechar o programa</span>
          </button>
        </div>
        <ProgramaLeitor
          :slug="slug"
          :modulos="curso.modulos"
          :aula-atual="aula.id"
          :concluidas="concluidas"
          @escolher="fecharPainel"
        />
      </dialog>
    </div>
  </div>
</template>

<style scoped>
.aula__topo {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: var(--esp-4);
  min-height: 56px;
  padding: var(--esp-2) var(--esp-4);
  border-bottom: var(--filete);
  background: var(--creme-50);
}

.aula__voltar {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-2);
  min-height: var(--alvo-minimo);
  color: var(--tinta-900);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}

.aula__curso {
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.aula__progresso {
  display: flex;
  align-items: center;
  gap: var(--esp-2);
  margin-left: auto;
}

.aula__barra {
  display: block;
  width: 96px;
  height: 6px;
  overflow: hidden;
  border-radius: var(--raio-pilula);
  background: var(--creme-200);
}

.aula__barra-cheia {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--ouro-700);
  transition: width 0.3s ease;
}

@media (max-width: 599px) {
  .aula__barra {
    display: none;
  }

  /* No telemóvel só a seta se vê; o texto fica para os leitores de ecrã. */
  .aula__voltar span {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

.aula__esqueleto,
.aula__estado {
  display: grid;
  gap: var(--esp-6);
  padding-block: var(--esp-8);
}

.aula__video {
  background: var(--cafe-900);
}

.aula__video :deep(.leitor) {
  max-width: 1100px;
  margin-inline: auto;
  border-radius: 0;
}

.aula__corpo {
  display: grid;
  gap: var(--esp-4);
  padding: var(--esp-6) var(--esp-4) var(--esp-12);
}

.aula__posicao {
  margin: 0;
  color: var(--tinta-500);
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.aula__titulo {
  margin: 0;
  font-size: 1.75rem;
}

.aula__titulo:focus {
  outline: none;
}

.aula__acoes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--esp-3);
}

.aula__marcar {
  grid-column: 1 / -1;
  grid-row: 1;
}

.aula__seguinte {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-2);
}

.aula__descricao {
  max-width: 68ch;
}

.aula__descricao p {
  margin: 0 0 var(--esp-3);
}

.aula__lateral {
  display: none;
}

.aula__painel {
  width: 100%;
  max-width: 100%;
  max-height: 85vh;
  margin: auto 0 0;
  padding: var(--esp-4) var(--esp-4) var(--esp-8);
  border: 0;
  border-radius: var(--raio-l) var(--raio-l) 0 0;
  background: var(--branco);
  color: var(--tinta-900);
}

.aula__painel::backdrop {
  background: rgb(42 33 24 / 55%);
}

.aula__painel-topo {
  position: sticky;
  top: calc(-1 * var(--esp-4));
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: calc(-1 * var(--esp-4)) calc(-1 * var(--esp-4)) var(--esp-4);
  padding: var(--esp-4);
  border-bottom: var(--filete);
  background: var(--branco);
}

.aula__painel-titulo {
  margin: 0;
  font-family: var(--fonte-texto);
  font-size: 1.125rem;
  letter-spacing: normal;
  text-transform: none;
}

.aula__fechar {
  display: inline-grid;
  place-items: center;
  width: var(--alvo-minimo);
  height: var(--alvo-minimo);
  border: 0;
  border-radius: var(--raio-pilula);
  background: transparent;
  color: var(--tinta-900);
  cursor: pointer;
}

@media (min-width: 600px) {
  .aula__acoes {
    grid-template-columns: auto 1fr auto;
  }

  .aula__marcar {
    grid-column: 2;
    justify-self: center;
  }

  .aula__corpo {
    padding-inline: var(--esp-8);
  }

  .aula__titulo {
    font-size: 2.25rem;
  }
}

/* Desktop: vídeo e programa lado a lado, programa numa coluna fixa de 360 px. */
@media (min-width: 1100px) {
  .aula__grelha {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 360px;
    align-items: start;
  }

  .aula__lateral {
    position: sticky;
    top: 57px;
    display: block;
    max-height: calc(100vh - 57px);
    overflow-y: auto;
    padding: var(--esp-6) var(--esp-4);
    border-left: var(--filete);
  }

  .aula__abrir-programa {
    display: none;
  }
}
</style>
