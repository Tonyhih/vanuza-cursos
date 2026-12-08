<script setup>
// Editor de workshop (DESIGN 12.11): separadores "Dados", "Sessões" e "Inscritos" (imprimível);
// publicar, encerrar inscrições, voltar a rascunho, cancelar com motivo (avisa os inscritos) e
// apagar. Alterações por guardar e edição concorrente tratadas como no editor de cursos.
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router';
import { ArrowLeft, ExternalLink, Plus, X } from 'lucide-vue-next';
import Botao from '../../componentes/base/Botao.vue';
import Campo from '../../componentes/base/Campo.vue';
import CaixaSelecao from '../../componentes/base/CaixaSelecao.vue';
import Dialogo from '../../componentes/base/Dialogo.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import Etiqueta from '../../componentes/base/Etiqueta.vue';
import Separadores from '../../componentes/base/Separadores.vue';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import ResumoErros from '../../componentes/base/ResumoErros.vue';
import InscritosWorkshop from './workshops/InscritosWorkshop.vue';
import * as api from '../../api/admin.js';
import { useNotificacoes } from '../../stores/notificacoes.js';
import { formatarData } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import {
  MAX_SESSOES,
  MAX_TEMAS,
  deApi,
  gerarSlug,
  novaSessao,
  novoTema,
  paraApi,
  rotuloCampo,
  separadorDoCampo,
  validarWorkshop,
  workshopVazio,
} from '../../utilitarios/editorWorkshop.js';

const route = useRoute();
const router = useRouter();
const notificacoes = useNotificacoes();

const formulario = ref(workshopVazio());
/** Último WorkshopAdmin recebido da API (para os inscritos e para o que já está gravado). */
const gravado = ref(null);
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
const confirmar = ref(null); // 'rascunho' | 'encerrar' | 'cancelar' | 'apagar' | null
const motivo = ref('');
const erroMotivo = ref('');
const instantaneo = ref('');

const novo = computed(() => !formulario.value.id);
const cancelado = computed(() => formulario.value.estado === 'cancelado');
const sujo = computed(
  () => !cancelado.value && JSON.stringify(paraApi(formulario.value)) !== instantaneo.value,
);
const slugSugerido = computed(() => gerarSlug(formulario.value.titulo));
const confirmados = computed(() =>
  formulario.value.sessoes.reduce((soma, sessao) => soma + sessao.vagasOcupadas, 0),
);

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
    {
      chave: 'sessoes',
      texto: `Sessões (${formulario.value.sessoes.length})`,
      contador: contar('sessoes'),
    },
    ...(novo.value ? [] : [{ chave: 'inscritos', texto: `Inscritos (${confirmados.value})` }]),
  ];
});

function limparErros() {
  for (const chave of Object.keys(erros)) delete erros[chave];
  mostrarResumo.value = false;
  erroGeral.value = '';
}

function definirWorkshop(workshop) {
  gravado.value = workshop;
  formulario.value = deApi(workshop, formulario.value);
  instantaneo.value = JSON.stringify(paraApi(formulario.value));
}

async function carregar() {
  limparErros();
  conflito.value = false;
  if (route.name === 'admin-workshop-novo') {
    gravado.value = null;
    formulario.value = workshopVazio();
    instantaneo.value = JSON.stringify(paraApi(formulario.value));
    separador.value = 'dados';
    carga.value = 'pronto';
    return;
  }
  carga.value = 'a-carregar';
  try {
    formulario.value = workshopVazio();
    definirWorkshop(await api.obterWorkshopAdmin(route.params.id));
    carga.value = 'pronto';
  } catch (erro) {
    carga.value = erro?.estado === 404 ? 'nao-encontrado' : 'erro';
    erroCarga.value = mensagemErro(erro);
  }
}

watch(
  () => route.params.id,
  (id) => {
    if (route.name === 'admin-workshop' && id !== formulario.value.id) carregar();
  },
);

function aoSair(caminho) {
  erros[caminho] = validarWorkshop(formulario.value)[caminho] ?? '';
}

/** Depois de remover temas ou sessões, os índices mudaram: refaz esses erros. */
function revalidarListas(prefixo) {
  for (const chave of Object.keys(erros)) if (chave.startsWith(prefixo)) delete erros[chave];
  if (!mostrarResumo.value) return;
  for (const [chave, mensagem] of Object.entries(validarWorkshop(formulario.value))) {
    if (chave.startsWith(prefixo)) erros[chave] = mensagem;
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

function tratarErroApi(erro) {
  const detalhes = (erro?.detalhes ?? []).filter((d) => d.campo);
  switch (erro?.codigo) {
    case 'VERSAO_DESATUALIZADA':
      conflito.value = true;
      return;
    case 'SLUG_EM_USO':
      mostrarErros([['slug', 'Já existe um workshop com este endereço. Escolha outro.']]);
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
    case 'TEM_DEPENDENCIAS':
    case 'ESTADO_INVALIDO':
      erroGeral.value = erro.message;
      return;
    default:
      erroGeral.value = mensagemErro(erro);
  }
}

async function guardar() {
  erroGeral.value = '';
  const todos = Object.entries(validarWorkshop(formulario.value));
  if (todos.length) {
    await mostrarErros(todos);
    return;
  }
  limparErros();
  aGuardar.value = true;
  try {
    if (novo.value) {
      const workshop = await api.criarWorkshop(paraApi(formulario.value));
      definirWorkshop(workshop);
      await router.replace({ name: 'admin-workshop', params: { id: workshop.id } });
      notificacoes.mostrar('Workshop criado em rascunho.');
    } else {
      definirWorkshop(await api.guardarWorkshop(formulario.value.id, paraApi(formulario.value)));
      notificacoes.mostrar('Alterações guardadas.');
    }
  } catch (erro) {
    tratarErroApi(erro);
  } finally {
    aGuardar.value = false;
  }
}

const MENSAGENS_ESTADO = {
  publicado: 'Workshop publicado: as inscrições estão abertas.',
  rascunho: 'O workshop voltou a rascunho.',
  encerrado: 'Inscrições encerradas.',
};

async function mudarEstado(estado) {
  confirmar.value = null;
  if (sujo.value) {
    erroGeral.value = 'Guarde as alterações antes de mudar o estado do workshop.';
    return;
  }
  limparErros();
  aMudarEstado.value = true;
  try {
    definirWorkshop(
      await api.mudarEstadoWorkshop(formulario.value.id, estado, formulario.value.versao),
    );
    notificacoes.mostrar(MENSAGENS_ESTADO[estado]);
  } catch (erro) {
    tratarErroApi(erro);
  } finally {
    aMudarEstado.value = false;
  }
}

function pedirCancelamento() {
  motivo.value = '';
  erroMotivo.value = '';
  confirmar.value = 'cancelar';
}

async function cancelarWorkshop() {
  const texto = motivo.value.trim();
  if (texto.length < 3 || texto.length > 300) {
    erroMotivo.value = 'Escreva o motivo (entre 3 e 300 caracteres). Os inscritos vão vê-lo.';
    return;
  }
  erroMotivo.value = '';
  aMudarEstado.value = true;
  try {
    const { workshop, pedidosCancelados } = await api.cancelarWorkshop(formulario.value.id, texto);
    confirmar.value = null;
    limparErros();
    definirWorkshop(workshop);
    notificacoes.mostrar(
      pedidosCancelados === 1
        ? 'Workshop cancelado. 1 inscrição foi cancelada.'
        : `Workshop cancelado. ${pedidosCancelados} inscrições foram canceladas.`,
    );
  } catch (erro) {
    confirmar.value = null;
    tratarErroApi(erro);
  } finally {
    aMudarEstado.value = false;
  }
}

async function apagar() {
  aMudarEstado.value = true;
  try {
    await api.apagarWorkshop(formulario.value.id);
    confirmar.value = null;
    instantaneo.value = JSON.stringify(paraApi(formulario.value));
    await router.push({ name: 'admin-workshops' });
    notificacoes.mostrar('Workshop apagado.');
  } catch (erro) {
    confirmar.value = null;
    tratarErroApi(erro);
  } finally {
    aMudarEstado.value = false;
  }
}

function adicionarTema() {
  formulario.value.temas.push(novoTema());
}

function removerTema(i) {
  formulario.value.temas.splice(i, 1);
  revalidarListas('temas');
}

function adicionarSessao() {
  const anterior = formulario.value.sessoes.at(-1);
  const sessao = novaSessao();
  // Uma sessão nova começa onde a anterior acabou (é o caso mais comum: manhã e tarde).
  if (anterior?.horaFim) sessao.horaInicio = anterior.horaFim;
  formulario.value.sessoes.push(sessao);
}

function removerSessao(i) {
  formulario.value.sessoes.splice(i, 1);
  revalidarListas('sessoes');
}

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
    <RouterLink :to="{ name: 'admin-workshops' }" class="editor__voltar nao-imprimir">
      <ArrowLeft :size="18" aria-hidden="true" />
      Workshops
    </RouterLink>

    <div v-if="carga === 'a-carregar'" aria-busy="true" class="editor__carga">
      <Esqueleto forma="texto" :linhas="2" />
      <Esqueleto forma="bloco" altura="360px" />
    </div>

    <AvisoEmLinha
      v-else-if="carga === 'nao-encontrado'"
      tipo="aviso"
      titulo="Este workshop não existe"
    >
      Pode ter sido apagado.
      <RouterLink :to="{ name: 'admin-workshops' }">Ver todos os workshops</RouterLink>
    </AvisoEmLinha>

    <AvisoEmLinha
      v-else-if="carga === 'erro'"
      tipo="erro"
      titulo="Não foi possível carregar o workshop"
    >
      <p>{{ erroCarga }}</p>
      <Botao variante="secundario" class="editor__tentar" @click="carregar">Tentar de novo</Botao>
    </AvisoEmLinha>

    <template v-else>
      <header class="editor__cabecalho nao-imprimir">
        <div class="editor__titulo-linha">
          <h1 class="editor__titulo">
            {{ formulario.titulo.trim() || (novo ? 'Novo workshop' : 'Workshop') }}
          </h1>
          <Etiqueta v-if="!novo" :estado="formulario.estado" />
        </div>
        <div v-if="!cancelado" class="editor__acoes">
          <span v-if="sujo" class="editor__sujo" role="status">Alterações por guardar</span>
          <template v-if="!novo">
            <Botao
              v-if="formulario.estado !== 'publicado'"
              variante="secundario"
              :a-carregar="aMudarEstado"
              texto-a-carregar="A publicar…"
              @click="mudarEstado('publicado')"
            >
              {{ formulario.estado === 'encerrado' ? 'Reabrir inscrições' : 'Publicar' }}
            </Botao>
            <Botao
              v-if="formulario.estado === 'publicado'"
              variante="terciario"
              :desativado="aMudarEstado"
              @click="confirmar = 'encerrar'"
            >
              Encerrar inscrições
            </Botao>
            <Botao
              v-if="formulario.estado !== 'rascunho'"
              variante="terciario"
              :desativado="aMudarEstado"
              @click="confirmar = 'rascunho'"
            >
              Voltar a rascunho
            </Botao>
            <Botao
              v-if="formulario.estado !== 'rascunho'"
              variante="perigo"
              :desativado="aMudarEstado"
              @click="pedirCancelamento"
            >
              Cancelar workshop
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
            {{ novo ? 'Criar workshop' : 'Guardar' }}
          </Botao>
        </div>
      </header>

      <AvisoEmLinha
        v-if="cancelado"
        class="nao-imprimir"
        tipo="aviso"
        titulo="Este workshop foi cancelado"
      >
        <p>
          Motivo: {{ formulario.motivoCancelamento }}. As inscrições foram canceladas e os inscritos
          veem este motivo na conta. Um workshop cancelado já não pode ser alterado.
        </p>
      </AvisoEmLinha>
      <AvisoEmLinha
        v-else-if="!novo && formulario.estado === 'publicado'"
        class="nao-imprimir"
        tipo="info"
      >
        Publicado: aparece no site e aceita inscrições até ao início de cada sessão.
        <RouterLink
          :to="{ name: 'workshop', params: { slug: formulario.slug } }"
          target="_blank"
          class="editor__ver"
        >
          Ver no site<ExternalLink :size="14" aria-hidden="true" />
          <span class="so-leitor-ecra"> (abre noutra janela)</span>
        </RouterLink>
      </AvisoEmLinha>
      <AvisoEmLinha v-if="conflito" tipo="aviso" titulo="Este workshop foi alterado entretanto">
        <p>
          Outra janela ou outra pessoa gravou alterações (ou alguém se inscreveu). Recarregue para
          ver a versão mais recente (o que escreveu aqui e não guardou perde-se).
        </p>
        <Botao variante="secundario" class="editor__tentar" @click="carregar">Recarregar</Botao>
      </AvisoEmLinha>
      <ResumoErros v-if="mostrarResumo" ref="resumo" :erros="listaErros" />
      <AvisoEmLinha v-if="erroGeral" tipo="erro" class="nao-imprimir">{{ erroGeral }}</AvisoEmLinha>

      <Separadores
        v-model="separador"
        class="nao-imprimir"
        :separadores="separadores"
        rotulo="Partes do workshop"
      />

      <!-- Dados -->
      <fieldset
        v-show="separador === 'dados'"
        id="painel-dados"
        role="tabpanel"
        aria-labelledby="separador-dados"
        class="editor__painel nao-imprimir"
        :disabled="cancelado"
      >
        <section class="editor__grupo" aria-labelledby="grupo-apresentacao">
          <h2 id="grupo-apresentacao" class="editor__subtitulo">Apresentação</h2>
          <Campo
            v-model="formulario.titulo"
            nome="titulo"
            rotulo="Título"
            :maxlength="120"
            placeholder="Ex.: Bolos de festa"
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
                ? `/workshops/${formulario.slug} (só muda enquanto o workshop está em rascunho).`
                : `Fica /workshops/${formulario.slug || slugSugerido || '…'}. Se ficar vazio, é criado a partir do título.`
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
            ajuda="Uma ou duas frases. Aparece nos cartões e na página inicial."
            :erro="erro('resumo')"
            @blur="aoSair('resumo')"
          />
          <Campo
            v-model="formulario.descricao"
            nome="descricao"
            rotulo="Descrição"
            opcional
            multilinha
            :linhas="6"
            :maxlength="5000"
            ajuda="Separe os parágrafos com uma linha em branco."
            :erro="erro('descricao')"
            @blur="aoSair('descricao')"
          />
          <Campo
            v-model="formulario.imagemUrl"
            nome="imagemUrl"
            rotulo="Imagem"
            tipo="url"
            opcional
            ajuda="Endereço https:// de uma imagem (ex.: o cartaz sem dados pessoais)."
            :erro="erro('imagemUrl')"
            @blur="aoSair('imagemUrl')"
          />
        </section>

        <section class="editor__grupo" aria-labelledby="grupo-quando">
          <h2 id="grupo-quando" class="editor__subtitulo">Dia e local</h2>
          <Campo
            v-model="formulario.data"
            nome="data"
            rotulo="Dia do workshop"
            tipo="date"
            :ajuda="
              formulario.data
                ? `${formatarData(`${formulario.data}T12:00:00+01:00`, 'longa')}. As horas de cada sessão ficam no separador «Sessões».`
                : 'As horas de cada sessão ficam no separador «Sessões».'
            "
            :erro="erro('data')"
            @blur="aoSair('data')"
          />
          <Campo
            v-model="formulario.local.nome"
            nome="local.nome"
            rotulo="Local"
            :maxlength="160"
            placeholder="Ex.: Sala de eventos do Hotel Exemplo"
            :erro="erro('local.nome')"
            @blur="aoSair('local.nome')"
          />
          <Campo
            v-model="formulario.local.endereco"
            nome="local.endereco"
            rotulo="Morada"
            opcional
            :maxlength="200"
            :erro="erro('local.endereco')"
            @blur="aoSair('local.endereco')"
          />
          <Campo
            v-model="formulario.local.cidade"
            nome="local.cidade"
            rotulo="Cidade"
            :maxlength="80"
            :erro="erro('local.cidade')"
            @blur="aoSair('local.cidade')"
          />
          <Campo
            v-model="formulario.local.mapaUrl"
            nome="local.mapaUrl"
            rotulo="Link do mapa"
            tipo="url"
            opcional
            ajuda="Ex.: link do Google Maps. Só aparece a quem tem a inscrição confirmada."
            :erro="erro('local.mapaUrl')"
            @blur="aoSair('local.mapaUrl')"
          />
        </section>

        <section class="editor__grupo" aria-labelledby="grupo-temas">
          <h2 id="grupo-temas" class="editor__subtitulo">
            Temas <span class="texto-terciario editor__nota">(opcional, até {{ MAX_TEMAS }})</span>
          </h2>
          <p class="texto-pequeno texto-secundario editor__explicacao">
            O que se vai aprender, como no cartaz: um título por tema e os pontos por baixo.
          </p>
          <AvisoEmLinha v-if="erros.temas" tipo="erro">{{ erros.temas }}</AvisoEmLinha>
          <div v-for="(tema, t) in formulario.temas" :key="tema.chave" class="editor__tema">
            <div class="editor__tema-topo">
              <h3 class="editor__tema-titulo">Tema {{ t + 1 }}</h3>
              <button
                v-if="!cancelado"
                type="button"
                class="editor__remover"
                :aria-label="`Remover o tema ${t + 1}`"
                @click="removerTema(t)"
              >
                <X :size="18" aria-hidden="true" />
              </button>
            </div>
            <Campo
              v-model="tema.titulo"
              :nome="`temas.${t}.titulo`"
              rotulo="Título do tema"
              :maxlength="80"
              :erro="erro(`temas.${t}.titulo`)"
              @blur="aoSair(`temas.${t}.titulo`)"
            />
            <Campo
              v-model="tema.pontos"
              :nome="`temas.${t}.pontos`"
              rotulo="Pontos"
              opcional
              multilinha
              :linhas="4"
              ajuda="Um ponto por linha (até 10)."
              :erro="erro(`temas.${t}.pontos`)"
              @blur="aoSair(`temas.${t}.pontos`)"
            />
          </div>
          <Botao
            v-if="!cancelado && formulario.temas.length < MAX_TEMAS"
            variante="terciario"
            class="editor__adicionar"
            @click="adicionarTema"
          >
            <template #icone><Plus :size="18" aria-hidden="true" /></template>
            Adicionar tema
          </Botao>
        </section>
      </fieldset>

      <!-- Sessões -->
      <fieldset
        v-show="separador === 'sessoes'"
        id="painel-sessoes"
        role="tabpanel"
        aria-labelledby="separador-sessoes"
        class="editor__painel nao-imprimir"
        :disabled="cancelado"
      >
        <p class="texto-pequeno texto-secundario editor__explicacao">
          Cada sessão tem o seu público, horário, preço e vagas (ex.: «Crianças» de manhã e
          «Adultos» à tarde). As vagas só ficam ocupadas quando o pagamento é confirmado.
        </p>
        <AvisoEmLinha v-if="erros.sessoes" tipo="erro">{{ erros.sessoes }}</AvisoEmLinha>
        <section
          v-for="(sessao, s) in formulario.sessoes"
          :key="sessao.chave"
          class="editor__grupo editor__sessao"
          :aria-labelledby="`sessao-${sessao.chave}`"
        >
          <div class="editor__tema-topo">
            <h2 :id="`sessao-${sessao.chave}`" class="editor__subtitulo">
              Sessão {{ s + 1
              }}<span v-if="sessao.publico.trim()" class="texto-terciario editor__nota">{{
                ` · ${sessao.publico.trim()}`
              }}</span>
            </h2>
            <button
              v-if="!cancelado && formulario.sessoes.length > 1 && !sessao.vagasOcupadas"
              type="button"
              class="editor__remover"
              :aria-label="`Remover a sessão ${s + 1}`"
              @click="removerSessao(s)"
            >
              <X :size="18" aria-hidden="true" />
            </button>
          </div>
          <p v-if="sessao.vagasOcupadas && !cancelado" class="editor__ocupadas texto-pequeno">
            {{
              sessao.vagasOcupadas === 1
                ? '1 inscrição confirmada'
                : `${sessao.vagasOcupadas} inscrições confirmadas`
            }}
            · a sessão não pode ser removida.
          </p>
          <Campo
            v-model="sessao.publico"
            :nome="`sessoes.${s}.publico`"
            rotulo="Público"
            :maxlength="40"
            placeholder="Ex.: Adultos, Crianças"
            :erro="erro(`sessoes.${s}.publico`)"
            @blur="aoSair(`sessoes.${s}.publico`)"
          />
          <CaixaSelecao v-model="sessao.comFaixa" :nome="`sessoes.${s}.comFaixa`">
            Só para uma faixa etária (ex.: crianças dos 6 aos 12 anos)
          </CaixaSelecao>
          <div v-if="sessao.comFaixa" class="editor__linha">
            <Campo
              v-model="sessao.idadeMin"
              :nome="`sessoes.${s}.idadeMin`"
              rotulo="Idade mínima"
              inputmode="numeric"
              sufixo="anos"
              :erro="erro(`sessoes.${s}.idadeMin`)"
              @blur="aoSair(`sessoes.${s}.idadeMin`)"
            />
            <Campo
              v-model="sessao.idadeMax"
              :nome="`sessoes.${s}.idadeMax`"
              rotulo="Idade máxima"
              inputmode="numeric"
              sufixo="anos"
              :erro="erro(`sessoes.${s}.idadeMax`)"
              @blur="aoSair(`sessoes.${s}.idadeMax`)"
            />
          </div>
          <div class="editor__linha">
            <Campo
              v-model="sessao.horaInicio"
              :nome="`sessoes.${s}.inicio`"
              rotulo="Começa às"
              tipo="time"
              :erro="erro(`sessoes.${s}.inicio`)"
              @blur="aoSair(`sessoes.${s}.inicio`)"
            />
            <Campo
              v-model="sessao.horaFim"
              :nome="`sessoes.${s}.fim`"
              rotulo="Acaba às"
              tipo="time"
              :erro="erro(`sessoes.${s}.fim`)"
              @blur="aoSair(`sessoes.${s}.fim`)"
            />
          </div>
          <div class="editor__linha">
            <Campo
              v-model="sessao.precoKz"
              :nome="`sessoes.${s}.precoKz`"
              rotulo="Preço"
              inputmode="numeric"
              sufixo="Kz"
              :erro="erro(`sessoes.${s}.precoKz`)"
              @blur="aoSair(`sessoes.${s}.precoKz`)"
            />
            <Campo
              v-model="sessao.vagas"
              :nome="`sessoes.${s}.vagas`"
              rotulo="Vagas"
              inputmode="numeric"
              :erro="erro(`sessoes.${s}.vagas`)"
              @blur="aoSair(`sessoes.${s}.vagas`)"
            />
          </div>
        </section>
        <Botao
          v-if="!cancelado && formulario.sessoes.length < MAX_SESSOES"
          variante="terciario"
          class="editor__adicionar"
          @click="adicionarSessao"
        >
          <template #icone><Plus :size="18" aria-hidden="true" /></template>
          Adicionar sessão
        </Botao>
      </fieldset>

      <!-- Inscritos -->
      <div
        v-if="separador === 'inscritos' && gravado"
        id="painel-inscritos"
        role="tabpanel"
        aria-labelledby="separador-inscritos"
        class="editor__painel"
      >
        <InscritosWorkshop :workshop="gravado" />
      </div>

      <div v-if="!cancelado && separador !== 'inscritos'" class="editor__rodape">
        <Botao :a-carregar="aGuardar" texto-a-carregar="A guardar…" @click="guardar">
          {{ novo ? 'Criar workshop' : 'Guardar' }}
        </Botao>
      </div>
    </template>

    <Dialogo
      :aberto="confirmar === 'encerrar'"
      titulo="Encerrar as inscrições?"
      texto-confirmar="Encerrar inscrições"
      :a-carregar="aMudarEstado"
      @confirmar="mudarEstado('encerrado')"
      @cancelar="confirmar = null"
      @update:aberto="(aberto) => !aberto && (confirmar = null)"
    >
      O workshop continua no site mas deixa de aceitar inscrições. As inscrições que já existem
      mantêm-se. Pode reabrir mais tarde.
    </Dialogo>
    <Dialogo
      :aberto="confirmar === 'rascunho'"
      titulo="Voltar a rascunho?"
      texto-confirmar="Voltar a rascunho"
      :a-carregar="aMudarEstado"
      @confirmar="mudarEstado('rascunho')"
      @cancelar="confirmar = null"
      @update:aberto="(aberto) => !aberto && (confirmar = null)"
    >
      O workshop deixa de aparecer no site. Só é possível enquanto ninguém se tiver inscrito.
    </Dialogo>
    <Dialogo
      :aberto="confirmar === 'cancelar'"
      :titulo="`Cancelar «${formulario.titulo}»?`"
      texto-confirmar="Cancelar workshop"
      texto-cancelar="Voltar"
      perigo
      :a-carregar="aMudarEstado"
      @confirmar="cancelarWorkshop"
      @cancelar="confirmar = null"
      @update:aberto="(aberto) => !aberto && (confirmar = null)"
    >
      <p class="editor__dialogo-texto">
        Todas as inscrições pendentes e confirmadas
        <template v-if="confirmados">
          ({{ confirmados === 1 ? '1 confirmada' : `${confirmados} confirmadas` }})
        </template>
        são canceladas e as vagas libertadas. Os inscritos veem o motivo na conta; a devolução dos
        pagamentos combina-se pelo WhatsApp. Isto não pode ser desfeito.
      </p>
      <Campo
        v-model="motivo"
        nome="motivo-cancelamento"
        rotulo="Motivo"
        multilinha
        :linhas="3"
        :maxlength="300"
        placeholder="Ex.: Por motivos de saúde da formadora. Vamos anunciar uma nova data."
        :erro="erroMotivo"
      />
    </Dialogo>
    <Dialogo
      :aberto="confirmar === 'apagar'"
      :titulo="`Apagar «${formulario.titulo}»?`"
      texto-confirmar="Apagar workshop"
      perigo
      :a-carregar="aMudarEstado"
      @confirmar="apagar"
      @cancelar="confirmar = null"
      @update:aberto="(aberto) => !aberto && (confirmar = null)"
    >
      O workshop e as suas sessões são apagados de vez. Isto não pode ser desfeito.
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
  order: 1;
  font-size: var(--tamanho-pequeno);
  color: var(--tinta-700);
}

.editor__ver {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
  margin-left: var(--esp-1);
  font-weight: 600;
}

.editor__painel {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-6);
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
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

.editor__nota {
  font-size: var(--tamanho-pequeno);
  letter-spacing: normal;
  text-transform: none;
  font-family: var(--fonte-texto);
  font-weight: 400;
}

.editor__explicacao {
  margin: 0;
}

.editor__tema {
  display: grid;
  gap: var(--esp-3);
  padding-top: var(--esp-4);
  border-top: var(--filete);
}

.editor__tema-topo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--esp-2);
}

.editor__tema-titulo {
  font-size: var(--tamanho-h3);
}

.editor__remover {
  display: grid;
  place-items: center;
  width: var(--alvo-minimo);
  height: var(--alvo-minimo);
  flex: none;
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

.editor__ocupadas {
  margin: 0;
  color: var(--ouro-700);
  font-weight: 600;
}

.editor__linha {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
}

.editor__adicionar,
.editor__tentar {
  justify-self: start;
}

.editor__rodape {
  display: flex;
  justify-content: flex-end;
}

.editor__dialogo-texto {
  margin: 0 0 var(--esp-4);
}

@media (min-width: 560px) {
  .editor__linha {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
