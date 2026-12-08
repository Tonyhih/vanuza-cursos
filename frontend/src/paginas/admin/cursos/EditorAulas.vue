<script setup>
// Separador "Aulas" do editor (DESIGN 12.11): módulos com aulas, botões subir/descer e
// validação do link do YouTube com miniatura. Subir a primeira aula de um módulo leva-a para
// o fim do módulo anterior (e descer a última, para o início do seguinte).
import { reactive, watch } from 'vue';
import {
  ChevronDown,
  ChevronUp,
  CircleCheck,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
  TriangleAlert,
} from 'lucide-vue-next';
import Botao from '../../../componentes/base/Botao.vue';
import Campo from '../../../componentes/base/Campo.vue';
import CaixaSelecao from '../../../componentes/base/CaixaSelecao.vue';
import Etiqueta from '../../../componentes/base/Etiqueta.vue';
import EstadoVazio from '../../../componentes/estados/EstadoVazio.vue';
import { validarYoutube } from '../../../api/admin.js';
import {
  esconderImagem,
  extrairIdYoutube,
  linkYoutube,
  miniaturaYoutube,
} from '../../../utilitarios/youtube.js';
import { formatarDuracao } from '../../../utilitarios/formatar.js';
import { mensagemErro } from '../../../utilitarios/mensagensErro.js';
import { novaAula, novoModulo } from '../../../utilitarios/editorCurso.js';
import { ListTree } from 'lucide-vue-next';

const modulos = defineModel('modulos', { type: Array, required: true });

const props = defineProps({
  /** caminho → mensagem (ex.: "modulos.0.aulas.1.idVideo"). */
  erros: { type: Object, required: true },
});

const emit = defineEmits([
  /** Um campo perdeu o foco: o editor valida-o. */
  'sair',
  /** Mudou a ordem: os erros com índices deixam de corresponder. */
  'reordenar',
  /** Erro vindo da verificação do YouTube para um campo. */
  'erro',
]);

/** Aulas abertas para edição (por chave). As novas abrem logo. */
const abertas = reactive(new Set());
/** Verificação do vídeo de cada aula (por chave). */
const verificacoes = reactive({});

const erro = (caminho) => props.erros[caminho] ?? '';
const temErros = (m, a) =>
  Object.keys(props.erros).some(
    (caminho) => caminho.startsWith(`modulos.${m}.aulas.${a}.`) && props.erros[caminho],
  );

// Abre as aulas que têm erros (ex.: depois de submeter).
watch(
  () => props.erros,
  () => {
    modulos.value.forEach((modulo, m) =>
      modulo.aulas.forEach((aula, a) => {
        if (temErros(m, a)) abertas.add(aula.chave);
      }),
    );
  },
  { deep: true },
);

function alternar(aula) {
  if (abertas.has(aula.chave)) abertas.delete(aula.chave);
  else abertas.add(aula.chave);
}

function adicionarModulo() {
  const modulo = novoModulo();
  modulos.value.push(modulo);
  abertas.add(modulo.aulas[0].chave);
}

function adicionarAula(modulo) {
  const aula = novaAula();
  modulo.aulas.push(aula);
  abertas.add(aula.chave);
}

function trocar(lista, i, j) {
  [lista[i], lista[j]] = [lista[j], lista[i]];
}

function moverModulo(m, direcao) {
  const destino = m + direcao;
  if (destino < 0 || destino >= modulos.value.length) return;
  trocar(modulos.value, m, destino);
  emit('reordenar');
}

function removerModulo(m) {
  const modulo = modulos.value[m];
  const comAulas = modulo.aulas.some((aula) => aula.titulo || aula.idVideo);
  if (
    comAulas &&
    !window.confirm(`Remover o módulo "${modulo.titulo || m + 1}" e as suas aulas?`)
  ) {
    return;
  }
  modulos.value.splice(m, 1);
  emit('reordenar');
}

function moverAula(m, a, direcao) {
  const aulas = modulos.value[m].aulas;
  const destino = a + direcao;
  if (destino >= 0 && destino < aulas.length) {
    trocar(aulas, a, destino);
  } else if (direcao < 0 && m > 0) {
    modulos.value[m - 1].aulas.push(aulas.splice(a, 1)[0]);
  } else if (direcao > 0 && m < modulos.value.length - 1) {
    modulos.value[m + 1].aulas.unshift(aulas.splice(a, 1)[0]);
  } else {
    return;
  }
  emit('reordenar');
}

function removerAula(m, a) {
  const aula = modulos.value[m].aulas[a];
  if (
    (aula.titulo || aula.idVideo) &&
    !window.confirm(`Remover a aula "${aula.titulo || a + 1}"?`)
  ) {
    return;
  }
  modulos.value[m].aulas.splice(a, 1);
  emit('reordenar');
}

const primeiraAula = (m, a) => m === 0 && a === 0;
const ultimaAula = (m, a) =>
  m === modulos.value.length - 1 && a === modulos.value[m].aulas.length - 1;

/** Ao sair do campo do vídeo: mostra a miniatura e confirma o vídeo no YouTube. */
async function verificarVideo(aula, caminho) {
  emit('sair', caminho);
  const id = extrairIdYoutube(aula.idVideo);
  if (!id) {
    delete verificacoes[aula.chave];
    return;
  }
  aula.idVideo = id;
  if (verificacoes[aula.chave]?.id === id) return;
  verificacoes[aula.chave] = { id, estado: 'a-verificar' };
  try {
    const dados = await validarYoutube(id);
    if (verificacoes[aula.chave]?.id !== id) return;
    verificacoes[aula.chave] = {
      id,
      estado: dados.verificado ? 'ok' : 'aviso',
      titulo: dados.titulo,
      mensagem: dados.aviso,
    };
    if (dados.titulo && !aula.titulo.trim()) aula.titulo = dados.titulo.slice(0, 120);
  } catch (erroApi) {
    if (verificacoes[aula.chave]?.id !== id) return;
    if (erroApi?.codigo === 'REGRA_NEGOCIO') {
      delete verificacoes[aula.chave];
      emit('erro', caminho, erroApi.message);
    } else {
      verificacoes[aula.chave] = {
        id,
        estado: 'aviso',
        mensagem: `Não foi possível confirmar o vídeo agora. ${mensagemErro(erroApi)}`,
      };
    }
  }
}

const idDoVideo = (aula) => extrairIdYoutube(aula.idVideo);
</script>

<template>
  <div class="aulas">
    <EstadoVazio
      v-if="!modulos.length"
      :icone="ListTree"
      :nivel="2"
      titulo="Ainda sem módulos"
      texto="Organize o curso em módulos (ex.: «À mesa», «Apresentação pessoal») e junte as aulas a cada um."
    >
      <Botao @click="adicionarModulo">
        <template #icone><Plus :size="18" aria-hidden="true" /></template>
        Adicionar módulo
      </Botao>
    </EstadoVazio>

    <section
      v-for="(modulo, m) in modulos"
      :key="modulo.chave"
      class="modulo"
      :aria-labelledby="`titulo-modulo-${modulo.chave}`"
    >
      <header class="modulo__cabecalho">
        <h2 :id="`titulo-modulo-${modulo.chave}`" class="modulo__numero">Módulo {{ m + 1 }}</h2>
        <div class="modulo__acoes">
          <button
            type="button"
            class="icone-botao"
            :disabled="m === 0"
            :aria-label="`Subir o módulo ${m + 1}`"
            @click="moverModulo(m, -1)"
          >
            <ChevronUp :size="20" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="icone-botao"
            :disabled="m === modulos.length - 1"
            :aria-label="`Descer o módulo ${m + 1}`"
            @click="moverModulo(m, 1)"
          >
            <ChevronDown :size="20" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="icone-botao icone-botao--perigo"
            :aria-label="`Remover o módulo ${m + 1}`"
            @click="removerModulo(m)"
          >
            <Trash2 :size="20" aria-hidden="true" />
          </button>
        </div>
      </header>

      <Campo
        v-model="modulo.titulo"
        :nome="`modulos.${m}.titulo`"
        rotulo="Título do módulo"
        :maxlength="120"
        :erro="erro(`modulos.${m}.titulo`)"
        @blur="emit('sair', `modulos.${m}.titulo`)"
      />

      <ol class="modulo__aulas">
        <li
          v-for="(aula, a) in modulo.aulas"
          :key="aula.chave"
          class="aula"
          :class="{ 'aula--erro': temErros(m, a) }"
        >
          <div class="aula__resumo">
            <img
              v-if="idDoVideo(aula)"
              class="aula__miniatura"
              :src="miniaturaYoutube(idDoVideo(aula))"
              @error="esconderImagem"
              alt=""
              width="96"
              height="54"
              loading="lazy"
            />
            <div v-else class="aula__miniatura aula__miniatura--vazia" aria-hidden="true" />
            <div class="aula__texto">
              <p class="aula__titulo">{{ a + 1 }}. {{ aula.titulo || 'Aula sem título' }}</p>
              <p class="aula__meta texto-terciario">
                <span v-if="Number(aula.duracaoMin) > 0">{{
                  formatarDuracao(Number(aula.duracaoMin))
                }}</span>
                <Etiqueta v-if="aula.gratuita" estado="amostra" />
                <span v-if="temErros(m, a)" class="aula__aviso-erro">
                  <TriangleAlert :size="14" aria-hidden="true" /> Por corrigir
                </span>
              </p>
            </div>
            <div class="aula__acoes">
              <button
                type="button"
                class="icone-botao"
                :aria-expanded="abertas.has(aula.chave) ? 'true' : 'false'"
                :aria-controls="`aula-${aula.chave}`"
                :aria-label="`${abertas.has(aula.chave) ? 'Fechar' : 'Editar'} a aula ${a + 1} do módulo ${m + 1}`"
                @click="alternar(aula)"
              >
                <Pencil :size="18" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="icone-botao"
                :disabled="primeiraAula(m, a)"
                :aria-label="`Subir a aula ${a + 1} do módulo ${m + 1}`"
                @click="moverAula(m, a, -1)"
              >
                <ChevronUp :size="18" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="icone-botao"
                :disabled="ultimaAula(m, a)"
                :aria-label="`Descer a aula ${a + 1} do módulo ${m + 1}`"
                @click="moverAula(m, a, 1)"
              >
                <ChevronDown :size="18" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="icone-botao icone-botao--perigo"
                :aria-label="`Remover a aula ${a + 1} do módulo ${m + 1}`"
                @click="removerAula(m, a)"
              >
                <Trash2 :size="18" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div v-if="abertas.has(aula.chave)" :id="`aula-${aula.chave}`" class="aula__edicao">
            <Campo
              v-model="aula.idVideo"
              :nome="`modulos.${m}.aulas.${a}.idVideo`"
              rotulo="Link do vídeo no YouTube"
              tipo="url"
              ajuda="Cole o link (ex.: https://youtu.be/…). O vídeo pode estar como «Não listado»."
              :erro="erro(`modulos.${m}.aulas.${a}.idVideo`)"
              @blur="verificarVideo(aula, `modulos.${m}.aulas.${a}.idVideo`)"
            />
            <p
              v-if="verificacoes[aula.chave]"
              class="aula__verificacao"
              :class="`aula__verificacao--${verificacoes[aula.chave].estado}`"
              role="status"
            >
              <LoaderCircle
                v-if="verificacoes[aula.chave].estado === 'a-verificar'"
                class="a-rodar"
                :size="16"
                aria-hidden="true"
              />
              <CircleCheck
                v-else-if="verificacoes[aula.chave].estado === 'ok'"
                :size="16"
                aria-hidden="true"
              />
              <TriangleAlert v-else :size="16" aria-hidden="true" />
              <span v-if="verificacoes[aula.chave].estado === 'a-verificar'"
                >A confirmar o vídeo…</span
              >
              <span v-else-if="verificacoes[aula.chave].estado === 'ok'">
                Vídeo confirmado: {{ verificacoes[aula.chave].titulo }}
              </span>
              <span v-else>{{ verificacoes[aula.chave].mensagem }}</span>
              <a
                :href="linkYoutube(verificacoes[aula.chave].id)"
                target="_blank"
                rel="noopener"
                class="aula__ver"
                >Ver no YouTube</a
              >
            </p>
            <Campo
              v-model="aula.titulo"
              :nome="`modulos.${m}.aulas.${a}.titulo`"
              rotulo="Título da aula"
              :maxlength="120"
              :erro="erro(`modulos.${m}.aulas.${a}.titulo`)"
              @blur="emit('sair', `modulos.${m}.aulas.${a}.titulo`)"
            />
            <Campo
              v-model="aula.duracaoMin"
              :nome="`modulos.${m}.aulas.${a}.duracaoMin`"
              rotulo="Duração"
              inputmode="numeric"
              sufixo="min"
              :erro="erro(`modulos.${m}.aulas.${a}.duracaoMin`)"
              @blur="emit('sair', `modulos.${m}.aulas.${a}.duracaoMin`)"
            />
            <Campo
              v-model="aula.descricao"
              :nome="`modulos.${m}.aulas.${a}.descricao`"
              rotulo="Descrição"
              multilinha
              :maxlength="5000"
              opcional
              ajuda="Aparece por baixo do vídeo, só para quem tem acesso."
              :erro="erro(`modulos.${m}.aulas.${a}.descricao`)"
              @blur="emit('sair', `modulos.${m}.aulas.${a}.descricao`)"
            />
            <CaixaSelecao v-model="aula.gratuita" :nome="`modulos.${m}.aulas.${a}.gratuita`">
              Amostra grátis: qualquer pessoa pode ver esta aula na página do curso.
            </CaixaSelecao>
          </div>
        </li>
      </ol>

      <Botao variante="terciario" @click="adicionarAula(modulo)">
        <template #icone><Plus :size="18" aria-hidden="true" /></template>
        Adicionar aula ao módulo {{ m + 1 }}
      </Botao>
    </section>

    <Botao
      v-if="modulos.length"
      variante="secundario"
      class="aulas__novo-modulo"
      @click="adicionarModulo"
    >
      <template #icone><Plus :size="18" aria-hidden="true" /></template>
      Adicionar módulo
    </Botao>
  </div>
</template>

<style scoped>
.aulas {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-6);
}

.modulo {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
  padding: var(--esp-4);
  background: var(--branco);
  border: var(--filete);
  border-radius: var(--raio-l);
}

.modulo__cabecalho {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--esp-3);
}

.modulo__numero {
  font-family: var(--fonte-texto);
  font-size: var(--tamanho-pequeno);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ouro-700);
}

.modulo__acoes,
.aula__acoes {
  display: flex;
  gap: var(--esp-1);
}

.modulo__aulas {
  display: grid;
  gap: var(--esp-3);
  padding: 0;
  margin: 0;
  list-style: none;
}

.aula {
  border: var(--filete);
  border-radius: var(--raio-m);
  background: var(--creme-50);
}

.aula--erro {
  border-color: var(--erro);
}

.aula__resumo {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: var(--esp-3);
  align-items: center;
  padding: var(--esp-3);
}

.aula__miniatura {
  width: 96px;
  height: 54px;
  border-radius: var(--raio-s);
  object-fit: cover;
  background: var(--creme-200);
}

.aula__texto {
  min-width: 0;
}

.aula__titulo {
  overflow: hidden;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.aula__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--esp-2);
  font-size: var(--tamanho-pequeno);
}

.aula__aviso-erro {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
  color: var(--erro);
}

.aula__acoes {
  grid-column: 1 / -1;
  justify-content: flex-end;
}

.aula__edicao {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
  padding: var(--esp-4);
  border-top: var(--filete);
}

.aula__verificacao {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--esp-2);
  margin-top: calc(-1 * var(--esp-2));
  font-size: var(--tamanho-pequeno);
}

.aula__verificacao--ok {
  color: var(--sucesso);
}

.aula__verificacao--aviso {
  color: var(--tinta-700);
}

.aula__ver {
  margin-left: auto;
}

.aulas__novo-modulo {
  justify-self: start;
}

.icone-botao {
  display: inline-grid;
  place-items: center;
  width: var(--alvo-minimo);
  height: var(--alvo-minimo);
  border: 0;
  border-radius: var(--raio-s);
  background: transparent;
  color: var(--tinta-700);
  cursor: pointer;
}

.icone-botao:hover:not(:disabled) {
  background: var(--creme-100);
  color: var(--tinta-900);
}

.icone-botao:disabled {
  color: var(--creme-200);
  cursor: not-allowed;
}

.icone-botao--perigo:hover:not(:disabled) {
  color: var(--erro);
}

.a-rodar {
  animation: rodar 1s linear infinite;
}

@keyframes rodar {
  to {
    transform: rotate(360deg);
  }
}

@media (min-width: 720px) {
  .modulo {
    padding: var(--esp-6);
  }

  .aula__resumo {
    grid-template-columns: auto minmax(0, 1fr) auto;
  }

  .aula__acoes {
    grid-column: auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .a-rodar {
    animation: none;
  }
}
</style>
