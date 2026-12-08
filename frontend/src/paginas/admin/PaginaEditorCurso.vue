<script setup>
// Editor de curso (DESIGN 12.11): separadores "Dados", "Aulas" e "Pré-visualizar"; aviso de
// alterações por guardar; edição concorrente → pede para recarregar (API 409).
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Plus, X } from 'lucide-vue-next';
import Botao from '../../componentes/base/Botao.vue';
import Campo from '../../componentes/base/Campo.vue';
import CaixaSelecao from '../../componentes/base/CaixaSelecao.vue';
import Dialogo from '../../componentes/base/Dialogo.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import Etiqueta from '../../componentes/base/Etiqueta.vue';
import Separadores from '../../componentes/base/Separadores.vue';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import ResumoErros from '../../componentes/base/ResumoErros.vue';
import EditorAulas from './cursos/EditorAulas.vue';
import PreVisualizacaoCurso from './cursos/PreVisualizacaoCurso.vue';
import * as api from '../../api/admin.js';
import { useNotificacoes } from '../../stores/notificacoes.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import { esconderImagem, extrairIdYoutube, miniaturaYoutube } from '../../utilitarios/youtube.js';
import {
  cursoVazio,
  deApi,
  gerarSlug,
  paraApi,
  rotuloCampo,
  separadorDoCampo,
  validarCurso,
} from '../../utilitarios/editorCurso.js';

const route = useRoute();
const router = useRouter();
const notificacoes = useNotificacoes();

const formulario = ref(cursoVazio());
const carga = ref('a-carregar'); // a-carregar | pronto | erro | nao-encontrado
const erroCarga = ref('');
const separador = ref('dados');
const erros = reactive({});
const mostrarResumo = ref(false);
const resumo = ref(null);
const erroGeral = ref('');
const conflito = ref(false);
const aGuardar = ref(false);
const aMudarEstado = ref(false);
const confirmar = ref(null); // 'arquivar' | 'apagar' | null
/** Corpo do último estado gravado, para saber se há alterações por guardar. */
const instantaneo = ref('');

const novo = computed(() => !formulario.value.id);
const sujo = computed(() => JSON.stringify(paraApi(formulario.value)) !== instantaneo.value);
const slugSugerido = computed(() => gerarSlug(formulario.value.titulo));
const idApresentacao = computed(() => extrairIdYoutube(formulario.value.idVideoApresentacao));

const listaErros = computed(() =>
  Object.entries(erros)
    .filter(([, mensagem]) => mensagem)
    .map(([campo, mensagem]) => ({ campo, rotulo: rotuloCampo(campo), mensagem })),
);

const separadores = computed(() => {
  const contar = (chave) =>
    listaErros.value.filter((e) => separadorDoCampo(e.campo) === chave).length;
  return [
    { chave: 'dados', texto: 'Dados', contador: contar('dados') },
    { chave: 'aulas', texto: `Aulas (${totalAulas.value})`, contador: contar('aulas') },
    { chave: 'previa', texto: 'Pré-visualizar' },
  ];
});
const totalAulas = computed(() =>
  formulario.value.modulos.reduce((soma, modulo) => soma + modulo.aulas.length, 0),
);

function limparErros() {
  for (const chave of Object.keys(erros)) delete erros[chave];
  mostrarResumo.value = false;
  erroGeral.value = '';
}

/** Mostra um curso vindo da API e marca-o como gravado. */
function definirCurso(curso) {
  formulario.value = deApi(curso, formulario.value);
  instantaneo.value = JSON.stringify(paraApi(formulario.value));
}

async function carregar() {
  limparErros();
  conflito.value = false;
  if (route.name === 'admin-curso-novo') {
    formulario.value = cursoVazio();
    instantaneo.value = JSON.stringify(paraApi(formulario.value));
    carga.value = 'pronto';
    return;
  }
  carga.value = 'a-carregar';
  try {
    formulario.value = cursoVazio();
    definirCurso(await api.obterCurso(route.params.id));
    carga.value = 'pronto';
  } catch (erro) {
    carga.value = erro?.estado === 404 ? 'nao-encontrado' : 'erro';
    erroCarga.value = mensagemErro(erro);
  }
}

watch(
  () => route.params.id,
  (id) => {
    if (route.name === 'admin-curso' && id !== formulario.value.id) carregar();
  },
);

/** Valida um campo ao sair dele (DESIGN 7.4: nunca enquanto se escreve). */
function aoSair(caminho) {
  erros[caminho] = validarCurso(formulario.value)[caminho] ?? '';
}

/** Depois de mover ou remover módulos e aulas, os índices dos erros mudaram. */
function aoReordenar() {
  const todos = validarCurso(formulario.value);
  for (const chave of Object.keys(erros)) if (chave.startsWith('modulos')) delete erros[chave];
  if (mostrarResumo.value) {
    for (const [chave, mensagem] of Object.entries(todos)) {
      if (chave.startsWith('modulos')) erros[chave] = mensagem;
    }
  }
}

async function mostrarErros(lista) {
  limparErros();
  for (const [campo, mensagem] of lista) erros[campo] = mensagem;
  mostrarResumo.value = true;
  separador.value = separadorDoCampo(lista[0][0]);
  await nextTick();
  resumo.value?.focar?.();
}

/** Erros da API: no campo certo quando há detalhes; senão uma mensagem geral. */
function tratarErroApi(erro) {
  const detalhes = (erro?.detalhes ?? []).filter((d) => d.campo);
  switch (erro?.codigo) {
    case 'VERSAO_DESATUALIZADA':
      conflito.value = true;
      return;
    case 'SLUG_EM_USO':
      mostrarErros([['slug', 'Já existe um curso com este endereço. Escolha outro.']]);
      return;
    case 'VALIDACAO':
    case 'REGRA_NEGOCIO':
      if (detalhes.length) {
        mostrarErros(detalhes.map((d) => [d.campo, d.mensagem])).then(() => {
          if (erro.codigo === 'REGRA_NEGOCIO') erroGeral.value = erro.message;
        });
        return;
      }
      erroGeral.value = erro.message;
      return;
    default:
      erroGeral.value = mensagemErro(erro);
  }
}

async function guardar() {
  erroGeral.value = '';
  const todos = Object.entries(validarCurso(formulario.value));
  if (todos.length) {
    await mostrarErros(todos);
    return;
  }
  limparErros();
  aGuardar.value = true;
  try {
    if (novo.value) {
      const curso = await api.criarCurso(paraApi(formulario.value));
      definirCurso(curso);
      await router.replace({ name: 'admin-curso', params: { id: curso.id } });
      notificacoes.mostrar('Curso criado em rascunho.');
    } else {
      definirCurso(await api.guardarCurso(formulario.value.id, paraApi(formulario.value)));
      notificacoes.mostrar('Alterações guardadas.');
    }
  } catch (erro) {
    tratarErroApi(erro);
  } finally {
    aGuardar.value = false;
  }
}

const MENSAGENS_ESTADO = {
  publicado: 'Curso publicado.',
  rascunho: 'O curso voltou a rascunho.',
  arquivado: 'Curso arquivado.',
};

async function mudarEstado(estado) {
  confirmar.value = null;
  if (sujo.value) {
    erroGeral.value = 'Guarde as alterações antes de mudar o estado do curso.';
    return;
  }
  limparErros();
  aMudarEstado.value = true;
  try {
    definirCurso(await api.mudarEstadoCurso(formulario.value.id, estado, formulario.value.versao));
    notificacoes.mostrar(MENSAGENS_ESTADO[estado]);
  } catch (erro) {
    tratarErroApi(erro);
  } finally {
    aMudarEstado.value = false;
  }
}

async function apagar() {
  aMudarEstado.value = true;
  try {
    await api.apagarCurso(formulario.value.id);
    confirmar.value = null;
    instantaneo.value = JSON.stringify(paraApi(formulario.value));
    await router.push({ name: 'admin-cursos' });
    notificacoes.mostrar('Curso apagado.');
  } catch (erro) {
    confirmar.value = null;
    tratarErroApi(erro);
  } finally {
    aMudarEstado.value = false;
  }
}

function adicionarAprendizagem() {
  formulario.value.aprendizagens.push('');
}

function removerAprendizagem(i) {
  formulario.value.aprendizagens.splice(i, 1);
  if (!formulario.value.aprendizagens.length) formulario.value.aprendizagens.push('');
  for (const chave of Object.keys(erros))
    if (chave.startsWith('aprendizagens.')) delete erros[chave];
}

// Alterações por guardar: confirmar antes de sair da página ou fechar o separador.
onBeforeRouteLeave(() => {
  if (sujo.value && !window.confirm('Tem alterações por guardar. Sair sem guardar?')) return false;
  return true;
});

function avisarAoFechar(evento) {
  if (!sujo.value) return;
  evento.preventDefault();
  evento.returnValue = '';
}

onMounted(() => {
  carregar();
  window.addEventListener('beforeunload', avisarAoFechar);
});
onBeforeUnmount(() => window.removeEventListener('beforeunload', avisarAoFechar));

const erro = (caminho) => erros[caminho] ?? '';
</script>

<template>
  <div class="editor">
    <RouterLink :to="{ name: 'admin-cursos' }" class="editor__voltar">
      <ArrowLeft :size="18" aria-hidden="true" />
      Cursos
    </RouterLink>

    <div v-if="carga === 'a-carregar'" aria-busy="true" class="editor__carga">
      <Esqueleto forma="texto" :linhas="2" />
      <Esqueleto forma="bloco" altura="360px" />
    </div>

    <AvisoEmLinha
      v-else-if="carga === 'nao-encontrado'"
      tipo="aviso"
      titulo="Este curso não existe"
    >
      Pode ter sido apagado.
      <RouterLink :to="{ name: 'admin-cursos' }">Ver todos os cursos</RouterLink>
    </AvisoEmLinha>

    <AvisoEmLinha
      v-else-if="carga === 'erro'"
      tipo="erro"
      titulo="Não foi possível carregar o curso"
    >
      <p>{{ erroCarga }}</p>
      <Botao variante="secundario" class="editor__tentar" @click="carregar">Tentar de novo</Botao>
    </AvisoEmLinha>

    <template v-else>
      <header class="editor__cabecalho">
        <div class="editor__titulo-linha">
          <h1 class="editor__titulo">
            {{ formulario.titulo.trim() || (novo ? 'Novo curso' : 'Curso') }}
          </h1>
          <Etiqueta v-if="!novo" :estado="formulario.estado" />
        </div>
        <div class="editor__acoes">
          <span v-if="sujo" class="editor__sujo" role="status">Alterações por guardar</span>
          <template v-if="!novo">
            <Botao
              v-if="formulario.estado !== 'publicado'"
              variante="secundario"
              :a-carregar="aMudarEstado"
              texto-a-carregar="A publicar…"
              @click="mudarEstado('publicado')"
            >
              {{ formulario.estado === 'arquivado' ? 'Publicar de novo' : 'Publicar' }}
            </Botao>
            <Botao
              v-if="formulario.estado !== 'rascunho'"
              variante="terciario"
              :desativado="aMudarEstado"
              @click="mudarEstado('rascunho')"
            >
              Voltar a rascunho
            </Botao>
            <Botao
              v-if="formulario.estado !== 'arquivado'"
              variante="terciario"
              :desativado="aMudarEstado"
              @click="confirmar = 'arquivar'"
            >
              Arquivar
            </Botao>
            <Botao
              v-if="formulario.estado === 'rascunho'"
              variante="perigo"
              :desativado="aMudarEstado"
              @click="confirmar = 'apagar'"
            >
              Apagar
            </Botao>
          </template>
          <Botao :a-carregar="aGuardar" texto-a-carregar="A guardar…" @click="guardar">
            {{ novo ? 'Criar curso' : 'Guardar' }}
          </Botao>
        </div>
      </header>

      <AvisoEmLinha v-if="conflito" tipo="aviso" titulo="Este curso foi alterado entretanto">
        <p>
          Outra janela ou outra pessoa gravou alterações. Recarregue para ver a versão mais recente
          (o que escreveu aqui e não guardou perde-se).
        </p>
        <Botao variante="secundario" class="editor__tentar" @click="carregar">Recarregar</Botao>
      </AvisoEmLinha>
      <ResumoErros v-if="mostrarResumo" ref="resumo" :erros="listaErros" />
      <AvisoEmLinha v-if="erroGeral" tipo="erro">{{ erroGeral }}</AvisoEmLinha>

      <Separadores v-model="separador" :separadores="separadores" rotulo="Partes do curso" />

      <!-- Dados -->
      <div
        v-show="separador === 'dados'"
        id="painel-dados"
        role="tabpanel"
        aria-labelledby="separador-dados"
        class="editor__painel"
      >
        <section class="editor__grupo" aria-labelledby="grupo-apresentacao">
          <h2 id="grupo-apresentacao" class="editor__subtitulo">Apresentação</h2>
          <Campo
            v-model="formulario.titulo"
            nome="titulo"
            rotulo="Título"
            :maxlength="120"
            :erro="erro('titulo')"
            @blur="aoSair('titulo')"
          />
          <Campo
            v-model="formulario.slug"
            nome="slug"
            rotulo="Endereço"
            opcional
            :placeholder="slugSugerido"
            :desativado="!novo && formulario.estado !== 'rascunho'"
            :ajuda="
              !novo && formulario.estado !== 'rascunho'
                ? `/cursos/${formulario.slug} (só muda enquanto o curso está em rascunho).`
                : `Fica /cursos/${formulario.slug || slugSugerido || '…'}. Se ficar vazio, é criado a partir do título.`
            "
            :erro="erro('slug')"
            @blur="aoSair('slug')"
          />
          <Campo
            v-model="formulario.resumo"
            nome="resumo"
            rotulo="Resumo"
            multilinha
            :linhas="2"
            :maxlength="200"
            ajuda="Uma ou duas frases. Aparece nos cartões e nas pesquisas."
            :erro="erro('resumo')"
            @blur="aoSair('resumo')"
          />
          <Campo
            v-model="formulario.descricao"
            nome="descricao"
            rotulo="Descrição"
            multilinha
            :linhas="8"
            :maxlength="5000"
            ajuda="Separe os parágrafos com uma linha em branco."
            :erro="erro('descricao')"
            @blur="aoSair('descricao')"
          />
          <fieldset class="editor__lista">
            <legend class="editor__legenda">
              O que vai aprender <span class="texto-terciario">(opcional, até 12)</span>
            </legend>
            <div v-for="(_, i) in formulario.aprendizagens" :key="i" class="editor__item">
              <Campo
                v-model="formulario.aprendizagens[i]"
                :nome="`aprendizagens.${i}`"
                :rotulo="`Item ${i + 1}`"
                :maxlength="160"
                :erro="erro(`aprendizagens.${i}`)"
                @blur="aoSair(`aprendizagens.${i}`)"
              />
              <button
                type="button"
                class="editor__remover"
                :aria-label="`Remover o item ${i + 1}`"
                @click="removerAprendizagem(i)"
              >
                <X :size="18" aria-hidden="true" />
              </button>
            </div>
            <Botao
              v-if="formulario.aprendizagens.length < 12"
              variante="terciario"
              class="editor__adicionar"
              @click="adicionarAprendizagem"
            >
              <template #icone><Plus :size="18" aria-hidden="true" /></template>
              Adicionar item
            </Botao>
          </fieldset>
          <Campo
            v-model="formulario.publicoAlvo"
            nome="publicoAlvo"
            rotulo="Para quem é"
            opcional
            :maxlength="200"
            :erro="erro('publicoAlvo')"
            @blur="aoSair('publicoAlvo')"
          />
        </section>

        <section class="editor__grupo" aria-labelledby="grupo-preco">
          <h2 id="grupo-preco" class="editor__subtitulo">Preço e catálogo</h2>
          <Campo
            v-model="formulario.precoKz"
            nome="precoKz"
            rotulo="Preço"
            inputmode="numeric"
            sufixo="Kz"
            :erro="erro('precoKz')"
            @blur="aoSair('precoKz')"
          />
          <CaixaSelecao v-model="formulario.destaque" nome="destaque">
            Destacar na página inicial
          </CaixaSelecao>
          <Campo
            v-model="formulario.ordem"
            nome="ordem"
            rotulo="Ordem no catálogo"
            inputmode="numeric"
            ajuda="Número menor aparece primeiro."
            :erro="erro('ordem')"
            @blur="aoSair('ordem')"
          />
        </section>

        <section class="editor__grupo" aria-labelledby="grupo-imagem">
          <h2 id="grupo-imagem" class="editor__subtitulo">Imagem e vídeo</h2>
          <Campo
            v-model="formulario.idVideoApresentacao"
            nome="idVideoApresentacao"
            rotulo="Vídeo de apresentação (YouTube)"
            tipo="url"
            opcional
            ajuda="Público: qualquer pessoa o pode ver na página do curso."
            :erro="erro('idVideoApresentacao')"
            @blur="aoSair('idVideoApresentacao')"
          />
          <img
            v-if="idApresentacao"
            class="editor__miniatura"
            :src="miniaturaYoutube(idApresentacao)"
            @error="esconderImagem"
            alt="Miniatura do vídeo de apresentação"
            width="240"
            height="135"
          />
          <Campo
            v-model="formulario.imagemCapaUrl"
            nome="imagemCapaUrl"
            rotulo="Imagem de capa"
            tipo="url"
            opcional
            ajuda="Endereço https:// de uma imagem. Se ficar vazio, usa-se a miniatura do vídeo de apresentação."
            :erro="erro('imagemCapaUrl')"
            @blur="aoSair('imagemCapaUrl')"
          />
        </section>
      </div>

      <!-- Aulas -->
      <div
        v-show="separador === 'aulas'"
        id="painel-aulas"
        role="tabpanel"
        aria-labelledby="separador-aulas"
        class="editor__painel"
      >
        <AvisoEmLinha v-if="erros.modulos" tipo="erro">{{ erros.modulos }}</AvisoEmLinha>
        <EditorAulas
          v-model:modulos="formulario.modulos"
          :erros="erros"
          @sair="aoSair"
          @reordenar="aoReordenar"
          @erro="(caminho, mensagem) => (erros[caminho] = mensagem)"
        />
      </div>

      <!-- Pré-visualizar -->
      <div
        v-if="separador === 'previa'"
        id="painel-previa"
        role="tabpanel"
        aria-labelledby="separador-previa"
        class="editor__painel"
      >
        <PreVisualizacaoCurso :curso="formulario" />
      </div>

      <div class="editor__rodape">
        <Botao :a-carregar="aGuardar" texto-a-carregar="A guardar…" @click="guardar">
          {{ novo ? 'Criar curso' : 'Guardar' }}
        </Botao>
      </div>
    </template>

    <Dialogo
      :aberto="confirmar === 'arquivar'"
      titulo="Arquivar este curso?"
      texto-confirmar="Arquivar"
      :a-carregar="aMudarEstado"
      @confirmar="mudarEstado('arquivado')"
      @cancelar="confirmar = null"
      @update:aberto="(aberto) => !aberto && (confirmar = null)"
    >
      O curso deixa de aparecer no catálogo e não aceita novos pedidos. Pode publicá-lo de novo mais
      tarde.
    </Dialogo>
    <Dialogo
      :aberto="confirmar === 'apagar'"
      :titulo="`Apagar «${formulario.titulo}»?`"
      texto-confirmar="Apagar curso"
      perigo
      :a-carregar="aMudarEstado"
      @confirmar="apagar"
      @cancelar="confirmar = null"
      @update:aberto="(aberto) => !aberto && (confirmar = null)"
    >
      O curso e as suas aulas são apagados de vez. Isto não pode ser desfeito.
    </Dialogo>
  </div>
</template>

<style scoped>
.editor {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-6);
  max-width: 960px;
}

.editor__voltar {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
  justify-self: start;
  font-size: var(--tamanho-pequeno);
}

.editor__carga {
  display: grid;
  gap: var(--esp-4);
}

.editor__cabecalho {
  display: grid;
  gap: var(--esp-4);
}

.editor__titulo-linha {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--esp-3);
}

.editor__titulo {
  font-size: var(--tamanho-h1);
  overflow-wrap: anywhere;
}

.editor__acoes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--esp-2);
}

.editor__sujo {
  margin-right: auto;
  font-size: var(--tamanho-pequeno);
  color: var(--tinta-700);
}

.editor__painel {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-6);
}

.editor__grupo {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
  padding: var(--esp-6);
  background: var(--branco);
  border: var(--filete);
  border-radius: var(--raio-l);
}

.editor__subtitulo {
  font-size: var(--tamanho-h2);
}

.editor__lista {
  display: grid;
  gap: var(--esp-3);
  padding: 0;
  margin: 0;
  border: 0;
}

.editor__legenda {
  margin-bottom: var(--esp-2);
  font-size: var(--tamanho-pequeno);
  font-weight: 500;
}

.editor__item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: var(--esp-2);
}

.editor__remover {
  display: grid;
  place-items: center;
  width: var(--alvo-minimo);
  height: 48px;
  border: 0;
  border-radius: var(--raio-s);
  background: transparent;
  color: var(--tinta-700);
  cursor: pointer;
}

.editor__remover:hover {
  background: var(--creme-100);
  color: var(--erro);
}

.editor__adicionar,
.editor__tentar {
  justify-self: start;
}

.editor__miniatura {
  width: 240px;
  max-width: 100%;
  height: auto;
  border-radius: var(--raio-m);
}

.editor__rodape {
  display: flex;
  justify-content: flex-end;
}

@media (min-width: 900px) {
  .editor__cabecalho {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
  }

  .editor__acoes {
    justify-content: flex-end;
  }
}
</style>
