<script setup>
// Os meus cursos (DESIGN 12.8): saudação, "Continuar onde parou" em destaque (o curso com
// atividade mais recente) e a lista de cursos com o progresso.
import { computed, onMounted, ref } from 'vue';
import { BookOpen, CircleCheck } from 'lucide-vue-next';
import Botao from '../../componentes/base/Botao.vue';
import Cartao from '../../componentes/base/Cartao.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import EstadoErro from '../../componentes/estados/EstadoErro.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
import BarraProgresso from '../../componentes/cursos/BarraProgresso.vue';
import BotaoCertificado from '../../componentes/certificados/BotaoCertificado.vue';
import { listarMeusCursos } from '../../api/cursosAluno.js';
import { useSessao } from '../../stores/sessao.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import { capaCurso } from '../../utilitarios/youtube.js';

const sessao = useSessao();

/** @type {import('vue').Ref<'a-carregar' | 'pronto' | 'erro'>} */
const estado = ref('a-carregar');
const erro = ref(null);
const cursos = ref([]);
const capasFalhadas = ref(new Set());

/** O curso mais recente que ainda não está concluído (a lista vem pela última atividade). */
const continuar = computed(() =>
  cursos.value.find((item) => item.progresso.percentagem < 100 && item.progresso.ultimaAulaId),
);
const restantes = computed(() => cursos.value.filter((item) => item !== continuar.value));

const aprender = (item) => ({ name: 'aprender', params: { slug: item.curso.slug } });
const aulasFeitas = (item) =>
  `${item.progresso.aulasConcluidas} de ${item.curso.totalAulas} ${
    item.curso.totalAulas === 1 ? 'aula concluída' : 'aulas concluídas'
  }`;
function textoBotao(item) {
  if (item.progresso.percentagem >= 100) return 'Rever';
  return item.progresso.aulasConcluidas || item.progresso.ultimaAulaId ? 'Continuar' : 'Começar';
}
const capa = (item) => (capasFalhadas.value.has(item.curso.id) ? null : capaCurso(item.curso));
function capaFalhou(item) {
  capasFalhadas.value = new Set([...capasFalhadas.value, item.curso.id]);
}

async function carregar() {
  estado.value = 'a-carregar';
  try {
    cursos.value = await listarMeusCursos();
    estado.value = 'pronto';
  } catch (falha) {
    erro.value = falha;
    estado.value = 'erro';
  }
}

onMounted(carregar);
</script>

<template>
  <div class="contentor meus-cursos">
    <CabecalhoPagina
      :titulo="sessao.primeiroNome ? `Olá, ${sessao.primeiroNome}` : 'Os meus cursos'"
      :subtitulo="
        cursos.length ? 'Continue a aprender ao seu ritmo.' : 'Os seus cursos aparecem aqui.'
      "
    />

    <div v-if="estado === 'a-carregar'" class="meus-cursos__grelha" aria-busy="true">
      <Esqueleto v-for="n in 2" :key="n" forma="cartao" />
    </div>

    <EstadoErro
      v-else-if="estado === 'erro'"
      titulo="Não foi possível carregar os seus cursos"
      :mensagem="mensagemErro(erro)"
      :id-pedido="erro?.idPedido ?? ''"
      @tentar="carregar"
    />

    <template v-else-if="!cursos.length">
      <h2 class="so-leitor-ecra">Os meus cursos</h2>
      <EstadoVazio
        :icone="BookOpen"
        titulo="Ainda não tem cursos"
        texto="Escolha um curso e combine o pagamento connosco pelo WhatsApp. O curso aparece aqui assim que o pagamento for confirmado."
      >
        <Botao :para="{ name: 'cursos' }">Ver cursos</Botao>
      </EstadoVazio>
    </template>

    <template v-else>
      <section v-if="continuar" class="meus-cursos__continuar" aria-labelledby="titulo-continuar">
        <h2 id="titulo-continuar" class="meus-cursos__titulo-seccao">Continuar onde parou</h2>
        <Cartao class="continuar">
          <div class="continuar__capa">
            <img
              v-if="capa(continuar)"
              :src="capa(continuar)"
              alt=""
              loading="lazy"
              @error="capaFalhou(continuar)"
            />
            <BookOpen v-else :size="40" :stroke-width="1.5" aria-hidden="true" />
          </div>
          <div class="continuar__texto">
            <h3 class="continuar__curso">{{ continuar.curso.titulo }}</h3>
            <BarraProgresso
              :percentagem="continuar.progresso.percentagem"
              :descricao="aulasFeitas(continuar)"
            />
            <p class="texto-pequeno texto-secundario">{{ aulasFeitas(continuar) }}</p>
            <Botao :para="aprender(continuar)">
              Continuar<span class="so-leitor-ecra">{{ ` ${continuar.curso.titulo}` }}</span>
            </Botao>
          </div>
        </Cartao>
      </section>

      <section aria-labelledby="titulo-lista">
        <h2 id="titulo-lista" class="meus-cursos__titulo-seccao">
          {{ continuar ? 'Todos os meus cursos' : 'Os meus cursos' }}
        </h2>
        <ul class="meus-cursos__grelha">
          <li v-for="item in restantes" :key="item.curso.id">
            <Cartao como="article" class="curso-aluno">
              <div class="curso-aluno__capa">
                <img
                  v-if="capa(item)"
                  :src="capa(item)"
                  alt=""
                  loading="lazy"
                  @error="capaFalhou(item)"
                />
                <BookOpen v-else :size="36" :stroke-width="1.5" aria-hidden="true" />
              </div>
              <div class="curso-aluno__texto">
                <h3 class="curso-aluno__titulo">{{ item.curso.titulo }}</h3>
                <p
                  v-if="item.progresso.percentagem >= 100"
                  class="curso-aluno__concluido texto-pequeno"
                >
                  <CircleCheck :size="16" aria-hidden="true" /> Curso concluído
                </p>
                <BarraProgresso
                  :percentagem="item.progresso.percentagem"
                  :descricao="aulasFeitas(item)"
                />
                <p class="texto-pequeno texto-secundario">{{ aulasFeitas(item) }}</p>
                <div v-if="item.certificado" class="curso-aluno__certificado">
                  <BotaoCertificado
                    :codigo="item.certificado.codigo"
                    :slug="item.curso.slug"
                    :contexto="item.curso.titulo"
                    largura-total
                  />
                  <RouterLink
                    :to="{ name: 'certificado', params: { codigo: item.certificado.codigo } }"
                    class="texto-pequeno curso-aluno__codigo"
                  >
                    Verificar o certificado {{ item.certificado.codigo }}
                  </RouterLink>
                </div>
                <Botao
                  :para="aprender(item)"
                  :variante="item.progresso.percentagem >= 100 ? 'secundario' : 'principal'"
                  largura-total
                >
                  {{ textoBotao(item)
                  }}<span class="so-leitor-ecra">{{ ` ${item.curso.titulo}` }}</span>
                </Botao>
              </div>
            </Cartao>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style scoped>
.meus-cursos {
  display: grid;
  gap: var(--esp-8);
  padding-bottom: var(--esp-12);
}

.meus-cursos__titulo-seccao {
  margin: 0 0 var(--esp-4);
  font-family: var(--fonte-texto);
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.meus-cursos__grelha {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

@media (min-width: 600px) {
  .meus-cursos__grelha {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1000px) {
  .meus-cursos__grelha {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.continuar {
  display: grid;
  gap: var(--esp-4);
  padding: 0;
  overflow: hidden;
}

.continuar__capa,
.curso-aluno__capa {
  display: grid;
  place-items: center;
  aspect-ratio: 16 / 9;
  background: var(--creme-100);
  color: var(--ouro-700);
}

.continuar__capa img,
.curso-aluno__capa img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.continuar__texto,
.curso-aluno__texto {
  display: grid;
  gap: var(--esp-3);
  padding: var(--esp-6);
}

.continuar__texto p,
.curso-aluno__texto p {
  margin: 0;
}

.continuar__curso {
  margin: 0;
  font-size: 1.75rem;
}

.continuar__texto :deep(.botao) {
  justify-self: start;
}

@media (min-width: 800px) {
  .continuar {
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    align-items: center;
  }

  .continuar__capa {
    height: 100%;
    aspect-ratio: auto;
    min-height: 220px;
  }
}

.curso-aluno {
  display: grid;
  height: 100%;
  padding: 0;
  overflow: hidden;
  grid-template-rows: auto 1fr;
}

.curso-aluno__texto {
  align-content: start;
}

.curso-aluno__texto > :deep(.botao) {
  margin-top: auto;
}

.curso-aluno__certificado {
  display: grid;
  gap: var(--esp-1);
  justify-items: center;
}

.curso-aluno__codigo {
  display: inline-flex;
  align-items: center;
  min-height: var(--alvo-minimo);
  font-weight: 600;
}

.curso-aluno__titulo {
  margin: 0;
  font-size: 1.375rem;
}

.curso-aluno__concluido {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
  color: var(--sucesso);
  font-weight: 600;
}
</style>
