<script setup>
// Ficha do aluno (T8.6): dados e estado da conta, cursos com progresso (dar e retirar acesso),
// certificados e pedidos recentes. Desativar termina todas as sessões; reativar mantém tudo.
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { ArrowLeft, BookOpen, Mail, Phone, SearchX } from 'lucide-vue-next';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import Botao from '../../componentes/base/Botao.vue';
import Campo from '../../componentes/base/Campo.vue';
import Cartao from '../../componentes/base/Cartao.vue';
import Dialogo from '../../componentes/base/Dialogo.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import Etiqueta from '../../componentes/base/Etiqueta.vue';
import EstadoErro from '../../componentes/estados/EstadoErro.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import BarraProgresso from '../../componentes/cursos/BarraProgresso.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
import {
  concederAcesso,
  listarCursos,
  mudarAtivoAluno,
  obterAluno,
  retirarAcesso,
} from '../../api/admin.js';
import { useTitulo } from '../../composables/useTitulo.js';
import { useNotificacoes } from '../../stores/notificacoes.js';
import { formatarData, formatarKz } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import { formatarTelefone } from '../../utilitarios/whatsapp.js';

const route = useRoute();
const notificacoes = useNotificacoes();

/** @type {import('vue').Ref<'a-carregar' | 'pronto' | 'nao-existe' | 'erro'>} */
const estado = ref('a-carregar');
const erro = ref(null);
const aluno = ref(null);
const cursos = ref([]);

const cursoEscolhido = ref('');
const aConceder = ref(false);
const erroConceder = ref('');

/** Diálogo em curso: { tipo: 'retirar', inscricao } | { tipo: 'desativar' } */
const dialogo = ref(null);
const motivo = ref('');
const erroDialogo = ref('');
const aEnviar = ref(false);

useTitulo(() => aluno.value?.nome);

/** Cursos a que ainda pode dar acesso (sem inscrição ativa). */
const cursosDisponiveis = computed(() => {
  const ativos = new Set(
    (aluno.value?.inscricoes ?? []).filter((i) => i.ativa && i.curso).map((i) => i.curso.id),
  );
  return cursos.value.filter((curso) => !ativos.has(curso.id) && curso.estado !== 'arquivado');
});

const ORIGENS = { pedido: 'Pagamento confirmado', manual: 'Acesso dado pela administração' };

async function carregar() {
  estado.value = 'a-carregar';
  try {
    const [dados, lista] = await Promise.all([
      obterAluno(String(route.params.id)),
      listarCursos().catch(() => []),
    ]);
    aluno.value = dados;
    cursos.value = lista;
    estado.value = 'pronto';
  } catch (falha) {
    erro.value = falha;
    estado.value = falha?.estado === 404 ? 'nao-existe' : 'erro';
  }
}

watch(
  () => route.params.id,
  (id) => id && carregar(),
  { immediate: true },
);

async function darAcesso() {
  if (!cursoEscolhido.value) {
    erroConceder.value = 'Escolha um curso.';
    return;
  }
  aConceder.value = true;
  erroConceder.value = '';
  try {
    const inscricao = await concederAcesso(aluno.value.id, cursoEscolhido.value);
    notificacoes.mostrar(`Acesso a ${inscricao.curso?.titulo ?? 'o curso'} dado.`);
    cursoEscolhido.value = '';
    await carregar();
  } catch (falha) {
    erroConceder.value = mensagemErro(falha);
  } finally {
    aConceder.value = false;
  }
}

function abrirRetirar(inscricao) {
  dialogo.value = { tipo: 'retirar', inscricao };
  motivo.value = '';
  erroDialogo.value = '';
}

function abrirDesativar() {
  dialogo.value = { tipo: 'desativar' };
  erroDialogo.value = '';
}

async function confirmarDialogo() {
  const atual = dialogo.value;
  if (atual.tipo === 'retirar' && motivo.value.trim().length < 3) {
    erroDialogo.value = 'Escreva o motivo (pelo menos 3 caracteres).';
    return;
  }
  aEnviar.value = true;
  erroDialogo.value = '';
  try {
    if (atual.tipo === 'retirar') {
      await retirarAcesso(aluno.value.id, atual.inscricao.curso.id, motivo.value);
      notificacoes.mostrar(`Acesso a ${atual.inscricao.curso.titulo} retirado.`);
    } else {
      await mudarAtivoAluno(aluno.value.id, false);
      notificacoes.mostrar('Conta desativada. As sessões abertas terminaram.');
    }
    dialogo.value = null;
    await carregar();
  } catch (falha) {
    erroDialogo.value = mensagemErro(falha);
  } finally {
    aEnviar.value = false;
  }
}

async function reativarConta() {
  aEnviar.value = true;
  try {
    await mudarAtivoAluno(aluno.value.id, true);
    notificacoes.mostrar('Conta reativada. O aluno pode voltar a entrar.');
    await carregar();
  } catch (falha) {
    notificacoes.mostrar(mensagemErro(falha));
  } finally {
    aEnviar.value = false;
  }
}

async function devolverAcesso(inscricao) {
  cursoEscolhido.value = inscricao.curso.id;
  await darAcesso();
}

const aulasTexto = (inscricao) =>
  `${inscricao.progresso.aulasConcluidas} de ${inscricao.curso?.totalAulas ?? 0} aulas`;
</script>

<template>
  <div class="ficha">
    <RouterLink :to="{ name: 'admin-alunos' }" class="ficha__voltar texto-pequeno">
      <ArrowLeft :size="16" aria-hidden="true" /> Alunos
    </RouterLink>

    <div v-if="estado === 'a-carregar'" aria-busy="true" class="ficha__esqueleto">
      <Esqueleto :linhas="2" />
      <Esqueleto forma="bloco" altura="180px" />
    </div>

    <EstadoVazio
      v-else-if="estado === 'nao-existe'"
      :icone="SearchX"
      :nivel="1"
      titulo="Este aluno não existe"
      texto="Volte à lista de alunos e procure de novo."
    >
      <Botao :para="{ name: 'admin-alunos' }">Ver alunos</Botao>
    </EstadoVazio>

    <EstadoErro
      v-else-if="estado === 'erro'"
      titulo="Não foi possível abrir a ficha"
      :mensagem="mensagemErro(erro)"
      :id-pedido="erro?.idPedido ?? ''"
      @tentar="carregar"
    />

    <template v-else-if="aluno">
      <CabecalhoPagina :titulo="aluno.nome" />

      <section class="ficha__conta" aria-label="Conta">
        <ul class="ficha__contactos">
          <li>
            <Mail :size="18" aria-hidden="true" />
            <a :href="`mailto:${aluno.email}`">{{ aluno.email }}</a>
          </li>
          <li>
            <Phone :size="18" aria-hidden="true" />
            <a :href="`tel:${aluno.telefone}`">{{ formatarTelefone(aluno.telefone) }}</a>
          </li>
        </ul>
        <p class="texto-pequeno texto-secundario ficha__datas">
          Conta criada a {{ formatarData(aluno.criadoEm) }}
          <template v-if="aluno.ultimoAcessoEm">
            · último acesso a {{ formatarData(aluno.ultimoAcessoEm) }}
          </template>
        </p>
        <div class="ficha__estado">
          <Etiqueta v-if="aluno.ativo" estado="confirmado" texto="Conta ativa" />
          <Etiqueta v-else estado="cancelado" texto="Conta desativada" />
          <Botao v-if="aluno.ativo" variante="perigo" @click="abrirDesativar">
            Desativar conta
          </Botao>
          <Botao v-else variante="secundario" :a-carregar="aEnviar" @click="reativarConta">
            Reativar conta
          </Botao>
        </div>
      </section>

      <section class="ficha__seccao" aria-labelledby="titulo-cursos">
        <h2 id="titulo-cursos" class="ficha__titulo-seccao">Cursos</h2>

        <p v-if="!aluno.inscricoes.length" class="texto-secundario">
          Ainda não tem acesso a nenhum curso.
        </p>
        <ul v-else class="ficha__inscricoes">
          <li
            v-for="inscricao in aluno.inscricoes"
            :key="inscricao.curso?.id ?? inscricao.concedidaEm"
          >
            <Cartao class="inscricao" :class="{ 'inscricao--retirada': !inscricao.ativa }">
              <div class="inscricao__topo">
                <h3 class="inscricao__curso">
                  <BookOpen :size="18" aria-hidden="true" />
                  {{ inscricao.curso?.titulo ?? 'Curso apagado' }}
                </h3>
                <Etiqueta v-if="inscricao.ativa" estado="confirmado" texto="Com acesso" />
                <Etiqueta v-else estado="cancelado" texto="Acesso retirado" />
              </div>
              <BarraProgresso
                :percentagem="inscricao.progresso.percentagem"
                :descricao="aulasTexto(inscricao)"
              />
              <p class="texto-pequeno texto-secundario">
                {{ aulasTexto(inscricao) }} · {{ ORIGENS[inscricao.origem] }} a
                {{ formatarData(inscricao.concedidaEm) }}
                <template v-if="inscricao.progresso.concluidoEm">
                  · concluído a {{ formatarData(inscricao.progresso.concluidoEm) }}
                </template>
              </p>
              <p v-if="!inscricao.ativa" class="texto-pequeno inscricao__motivo">
                Retirado a {{ formatarData(inscricao.retiradaEm) }}: {{ inscricao.motivoRetirada }}
              </p>
              <div v-if="inscricao.curso" class="inscricao__acoes">
                <Botao v-if="inscricao.ativa" variante="terciario" @click="abrirRetirar(inscricao)">
                  Retirar acesso<span class="so-leitor-ecra">{{
                    ` a ${inscricao.curso.titulo}`
                  }}</span>
                </Botao>
                <Botao
                  v-else
                  variante="secundario"
                  :a-carregar="aConceder && cursoEscolhido === inscricao.curso.id"
                  @click="devolverAcesso(inscricao)"
                >
                  Devolver acesso<span class="so-leitor-ecra">{{
                    ` a ${inscricao.curso.titulo}`
                  }}</span>
                </Botao>
              </div>
            </Cartao>
          </li>
        </ul>

        <form class="ficha__conceder" @submit.prevent="darAcesso">
          <label for="curso-conceder" class="ficha__rotulo">Dar acesso a um curso</label>
          <p id="ajuda-conceder" class="texto-pequeno texto-secundario ficha__ajuda">
            Para quem pagou de outra forma ou recebeu o curso de oferta. Não cria pedido.
          </p>
          <div class="ficha__linha">
            <select
              id="curso-conceder"
              v-model="cursoEscolhido"
              class="ficha__select"
              aria-describedby="ajuda-conceder"
              :disabled="!cursosDisponiveis.length"
            >
              <option value="">
                {{ cursosDisponiveis.length ? 'Escolha um curso' : 'Já tem todos os cursos' }}
              </option>
              <option v-for="curso in cursosDisponiveis" :key="curso.id" :value="curso.id">
                {{ curso.titulo }}{{ curso.estado === 'rascunho' ? ' (rascunho)' : '' }}
              </option>
            </select>
            <Botao
              tipo="submit"
              variante="secundario"
              :a-carregar="aConceder"
              :desativado="!cursosDisponiveis.length"
            >
              Dar acesso
            </Botao>
          </div>
          <p v-if="erroConceder" class="ficha__erro texto-pequeno" role="alert">
            {{ erroConceder }}
          </p>
        </form>
      </section>

      <section class="ficha__seccao" aria-labelledby="titulo-certificados">
        <h2 id="titulo-certificados" class="ficha__titulo-seccao">Certificados</h2>
        <p v-if="!aluno.certificados?.length" class="texto-secundario">
          Ainda não concluiu nenhum curso.
        </p>
        <ul v-else class="ficha__pedidos">
          <li
            v-for="certificado in aluno.certificados"
            :key="certificado.codigo"
            class="pedido-linha"
          >
            <RouterLink
              :to="{ name: 'admin-certificados', query: { q: certificado.codigo } }"
              class="pedido-linha__referencia"
            >
              {{ certificado.codigo }}
            </RouterLink>
            <span class="pedido-linha__item">{{ certificado.tituloCurso }}</span>
            <span class="texto-pequeno texto-secundario">
              {{ formatarData(certificado.concluidoEm) }}
            </span>
            <Etiqueta v-if="certificado.revogado" estado="rejeitado" texto="Revogado" />
            <Etiqueta v-else estado="confirmado" texto="Válido" />
          </li>
        </ul>
      </section>

      <section class="ficha__seccao" aria-labelledby="titulo-pedidos">
        <h2 id="titulo-pedidos" class="ficha__titulo-seccao">Pedidos</h2>
        <p v-if="!aluno.pedidos.length" class="texto-secundario">Ainda não fez pedidos.</p>
        <ul v-else class="ficha__pedidos">
          <li v-for="pedido in aluno.pedidos" :key="pedido.referencia" class="pedido-linha">
            <RouterLink
              :to="{ name: 'admin-pedidos', query: { q: pedido.referencia } }"
              class="pedido-linha__referencia"
            >
              {{ pedido.referencia }}
            </RouterLink>
            <span class="pedido-linha__item">{{ pedido.descricaoItem }}</span>
            <span class="pedido-linha__valor">{{ formatarKz(pedido.valorKz) }}</span>
            <span class="texto-pequeno texto-secundario">{{ formatarData(pedido.criadoEm) }}</span>
            <Etiqueta :estado="pedido.estado" />
          </li>
        </ul>
      </section>
    </template>

    <Dialogo
      :aberto="Boolean(dialogo)"
      :titulo="
        dialogo?.tipo === 'retirar'
          ? `Retirar o acesso a ${dialogo.inscricao.curso.titulo}?`
          : `Desativar a conta de ${aluno?.nome ?? ''}?`
      "
      :texto-confirmar="dialogo?.tipo === 'retirar' ? 'Retirar acesso' : 'Desativar conta'"
      texto-cancelar="Voltar"
      perigo
      :a-carregar="aEnviar"
      @update:aberto="(aberto) => !aberto && (dialogo = null)"
      @confirmar="confirmarDialogo"
    >
      <template v-if="dialogo?.tipo === 'retirar'">
        <p>
          O aluno deixa de ver as aulas. O progresso fica guardado e volta se devolver o acesso.
        </p>
        <Campo
          v-model="motivo"
          nome="motivo"
          rotulo="Motivo"
          ajuda="Fica registado na ficha (ex.: pagamento devolvido)."
          multilinha
          :linhas="2"
          :maxlength="300"
        />
      </template>
      <AvisoEmLinha v-else-if="dialogo" tipo="aviso">
        <p>
          A pessoa sai de todas as sessões e não consegue voltar a entrar. Os cursos, o progresso e
          os pedidos ficam guardados; pode reativar a conta quando quiser.
        </p>
      </AvisoEmLinha>
      <p v-if="erroDialogo" class="ficha__erro" role="alert">{{ erroDialogo }}</p>
    </Dialogo>
  </div>
</template>

<style scoped>
.ficha {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-6);
  max-width: 960px;
}

.ficha__voltar {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
  justify-self: start;
  margin-top: var(--esp-4);
}

.ficha__voltar + :deep(.cabecalho-pagina) {
  padding-top: var(--esp-2);
}

.ficha__esqueleto {
  display: grid;
  gap: var(--esp-6);
}

.ficha__conta {
  display: grid;
  gap: var(--esp-3);
  margin-top: calc(-1 * var(--esp-4));
}

.ficha__contactos {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-2) var(--esp-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.ficha__contactos li {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-2);
  min-width: 0;
  overflow-wrap: anywhere;
}

.ficha__datas {
  margin: 0;
}

.ficha__estado {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--esp-3) var(--esp-4);
}

.ficha__seccao {
  display: grid;
  gap: var(--esp-4);
  padding-top: var(--esp-6);
  border-top: var(--filete);
}

.ficha__titulo-seccao {
  margin: 0;
  font-family: var(--fonte-texto);
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.ficha__inscricoes,
.ficha__pedidos {
  display: grid;
  gap: var(--esp-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.inscricao {
  display: grid;
  gap: var(--esp-3);
  padding: var(--esp-4) var(--esp-6);
}

.inscricao p {
  margin: 0;
}

.inscricao--retirada {
  background: var(--creme-50);
}

.inscricao__topo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--esp-2) var(--esp-4);
}

.inscricao__curso {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-2);
  margin: 0;
  font-family: var(--fonte-texto);
  font-size: 1.0625rem;
  font-weight: 600;
}

.inscricao__curso svg {
  flex-shrink: 0;
  color: var(--ouro-700);
}

.inscricao__motivo {
  color: var(--tinta-700);
}

.inscricao__acoes {
  display: flex;
  justify-content: flex-end;
}

.ficha__conceder {
  display: grid;
  gap: var(--esp-1);
  padding: var(--esp-4) var(--esp-6);
  border: 1px dashed var(--creme-200);
  border-radius: var(--raio-l);
}

.ficha__rotulo {
  font-weight: 600;
  font-size: var(--tamanho-pequeno);
}

.ficha__ajuda {
  margin: 0 0 var(--esp-2);
}

.ficha__linha {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-3);
}

.ficha__select {
  flex: 1 1 240px;
  min-width: 0;
  min-height: var(--altura-controlo);
  padding: 0 var(--esp-3);
  border: 1px solid var(--tinta-500);
  border-radius: var(--raio-m);
  background: var(--branco);
  color: var(--tinta-900);
  font: inherit;
  font-size: 1rem;
}

.ficha__select:focus-visible {
  outline: 2px solid var(--ouro-700);
  outline-offset: 2px;
}

.ficha__erro {
  margin: var(--esp-2) 0 0;
  color: var(--erro);
}

.pedido-linha {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--esp-1) var(--esp-4);
  padding: var(--esp-3) 0;
  border-bottom: var(--filete);
}

.pedido-linha__referencia {
  font-weight: 700;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.pedido-linha__valor {
  font-weight: 600;
  white-space: nowrap;
}

@media (max-width: 699px) {
  .pedido-linha {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .pedido-linha__item {
    grid-column: 1 / -1;
    grid-row: 2;
  }
}

@media (min-width: 700px) {
  .pedido-linha {
    grid-template-columns: auto minmax(0, 1fr) auto auto auto;
  }
}
</style>
