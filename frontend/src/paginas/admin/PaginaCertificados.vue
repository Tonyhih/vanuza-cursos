<script setup>
// Admin › Certificados (T10.4, API.md 7): pesquisa por código, nome ou curso; tabela no desktop,
// cartões no telemóvel (tabela.css); revogar com motivo (diálogo de perigo). Um certificado
// revogado deixa de ser válido na página pública e o PDF deixa de se poder descarregar.
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Award, ExternalLink, Search, X } from 'lucide-vue-next';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import Botao from '../../componentes/base/Botao.vue';
import Campo from '../../componentes/base/Campo.vue';
import Dialogo from '../../componentes/base/Dialogo.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import Etiqueta from '../../componentes/base/Etiqueta.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
import { pesquisarCertificados, revogarCertificado } from '../../api/admin.js';
import { useNotificacoes } from '../../stores/notificacoes.js';
import { formatarData } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';

const route = useRoute();
const router = useRouter();
const notificacoes = useNotificacoes();

const pesquisa = ref(String(route.query.q ?? ''));
const pesquisaAtiva = ref(pesquisa.value.trim());
const pagina = ref(1);
const certificados = ref([]);
const paginacao = ref(null);
const carga = ref('a-carregar');
const erroCarga = ref('');

const aRevogar = ref(null);
const motivo = ref('');
const erroMotivo = ref('');
const aEnviar = ref(false);

const comPesquisa = computed(() => Boolean(pesquisaAtiva.value));

async function carregar() {
  carga.value = 'a-carregar';
  try {
    const resposta = await pesquisarCertificados({ q: pesquisaAtiva.value, pagina: pagina.value });
    certificados.value = resposta.dados;
    paginacao.value = resposta.paginacao;
    carga.value = 'pronto';
  } catch (falha) {
    erroCarga.value = mensagemErro(falha);
    carga.value = 'erro';
  }
}

function pesquisar() {
  pesquisaAtiva.value = pesquisa.value.trim();
  pagina.value = 1;
  router.replace({ query: pesquisaAtiva.value ? { q: pesquisaAtiva.value } : {} });
  carregar();
}

function limparPesquisa() {
  pesquisa.value = '';
  pesquisar();
}

function mudarPagina(nova) {
  pagina.value = nova;
  carregar();
}

function pedirRevogacao(certificado) {
  motivo.value = '';
  erroMotivo.value = '';
  aRevogar.value = certificado;
}

function fecharDialogo() {
  if (!aEnviar.value) aRevogar.value = null;
}

async function revogar() {
  const texto = motivo.value.trim();
  if (texto.length < 3 || texto.length > 300) {
    erroMotivo.value = 'Escreva o motivo (entre 3 e 300 caracteres). Fica no registo.';
    return;
  }
  erroMotivo.value = '';
  aEnviar.value = true;
  const { codigo } = aRevogar.value;
  try {
    const atualizado = await revogarCertificado(codigo, texto);
    certificados.value = certificados.value.map((c) => (c.codigo === codigo ? atualizado : c));
    notificacoes.mostrar(`Certificado ${codigo} revogado.`);
  } catch (falha) {
    // Já revogado por outra sessão: atualiza a lista para mostrar o estado real.
    if (falha?.estado === 409) carregar();
    notificacoes.mostrar(mensagemErro(falha));
  } finally {
    aEnviar.value = false;
    aRevogar.value = null;
  }
}

onMounted(carregar);
</script>

<template>
  <div class="certificados">
    <CabecalhoPagina titulo="Certificados" />

    <form class="certificados__pesquisa" role="search" @submit.prevent="pesquisar">
      <Campo
        v-model="pesquisa"
        nome="pesquisa"
        rotulo="Procurar certificado"
        ajuda="Código (VC-XXXX-XXXX), nome do aluno ou curso."
        autocomplete="off"
        :maxlength="80"
      />
      <div class="certificados__botoes">
        <Botao tipo="submit">
          <template #icone><Search :size="18" aria-hidden="true" /></template>
          Procurar
        </Botao>
        <Botao v-if="comPesquisa" variante="terciario" @click="limparPesquisa">
          <template #icone><X :size="18" aria-hidden="true" /></template>
          Limpar
        </Botao>
      </div>
    </form>

    <p v-if="comPesquisa" class="texto-secundario certificados__resultado" role="status">
      Resultados para "{{ pesquisaAtiva }}".
    </p>

    <div v-if="carga === 'a-carregar'" aria-busy="true" class="certificados__esqueleto">
      <Esqueleto v-for="n in 3" :key="n" forma="bloco" altura="64px" />
    </div>

    <AvisoEmLinha
      v-else-if="carga === 'erro'"
      tipo="erro"
      titulo="Não foi possível carregar os certificados"
    >
      <p>{{ erroCarga }}</p>
      <Botao variante="secundario" class="certificados__tentar" @click="carregar">
        Tentar de novo
      </Botao>
    </AvisoEmLinha>

    <EstadoVazio
      v-else-if="!certificados.length"
      :icone="Award"
      :nivel="2"
      :titulo="comPesquisa ? 'Nenhum certificado encontrado' : 'Ainda não há certificados'"
      :texto="
        comPesquisa
          ? 'Confirme o código, o nome do aluno ou o título do curso.'
          : 'São emitidos automaticamente quando um aluno conclui todas as aulas de um curso.'
      "
    />

    <template v-else>
      <table class="tabela">
        <caption class="so-leitor-ecra">
          Certificados
        </caption>
        <thead>
          <tr>
            <th scope="col">Código</th>
            <th scope="col">Aluno</th>
            <th scope="col">Curso</th>
            <th scope="col">Concluído</th>
            <th scope="col">Estado</th>
            <th scope="col"><span class="so-leitor-ecra">Ações</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="certificado in certificados" :key="certificado.id">
            <th scope="row">
              <RouterLink
                :to="{ name: 'certificado', params: { codigo: certificado.codigo } }"
                target="_blank"
                class="tabela__codigo"
              >
                {{ certificado.codigo
                }}<ExternalLink :size="14" aria-hidden="true" class="tabela__externo" />
                <span class="so-leitor-ecra">{{ ` (verificação, abre noutra janela)` }}</span>
              </RouterLink>
            </th>
            <td data-rotulo="Aluno">
              <RouterLink
                v-if="certificado.aluno"
                :to="{ name: 'admin-aluno', params: { id: certificado.aluno.id } }"
                class="tabela__nome"
              >
                {{ certificado.nomeAluno }}
              </RouterLink>
              <span v-else class="tabela__nome">{{ certificado.nomeAluno }}</span>
            </td>
            <td data-rotulo="Curso">
              <span class="tabela__quebra">{{ certificado.tituloCurso }}</span>
            </td>
            <td data-rotulo="Concluído">{{ formatarData(certificado.concluidoEm) }}</td>
            <td data-rotulo="Estado">
              <span class="tabela__empilhado">
                <Etiqueta v-if="certificado.revogado" estado="rejeitado" texto="Revogado" />
                <Etiqueta v-else estado="confirmado" texto="Válido" />
                <span
                  v-if="certificado.revogado && certificado.motivoRevogacao"
                  class="texto-terciario texto-pequeno tabela__quebra"
                >
                  {{ certificado.motivoRevogacao }}
                </span>
              </span>
            </td>
            <td class="tabela__acoes">
              <Botao
                v-if="!certificado.revogado"
                variante="terciario"
                @click="pedirRevogacao(certificado)"
              >
                Revogar<span class="so-leitor-ecra">{{ ` ${certificado.codigo}` }}</span>
              </Botao>
            </td>
          </tr>
        </tbody>
      </table>

      <nav
        v-if="paginacao && paginacao.totalPaginas > 1"
        class="certificados__paginas"
        aria-label="Páginas"
      >
        <Botao variante="secundario" :desativado="pagina <= 1" @click="mudarPagina(pagina - 1)">
          Anterior
        </Botao>
        <span class="texto-pequeno">Página {{ pagina }} de {{ paginacao.totalPaginas }}</span>
        <Botao
          variante="secundario"
          :desativado="pagina >= paginacao.totalPaginas"
          @click="mudarPagina(pagina + 1)"
        >
          Seguinte
        </Botao>
      </nav>
    </template>

    <Dialogo
      :aberto="Boolean(aRevogar)"
      :titulo="`Revogar o certificado ${aRevogar?.codigo ?? ''}?`"
      texto-confirmar="Revogar certificado"
      texto-cancelar="Voltar"
      perigo
      :a-carregar="aEnviar"
      @confirmar="revogar"
      @cancelar="fecharDialogo"
      @update:aberto="(aberto) => !aberto && fecharDialogo()"
    >
      <p class="certificados__dialogo-texto">
        O certificado de <strong>{{ aRevogar?.nomeAluno }}</strong> em «{{ aRevogar?.tituloCurso }}»
        passa a aparecer como revogado na página de verificação e o PDF deixa de se poder
        descarregar. Isto não pode ser desfeito.
      </p>
      <Campo
        v-model="motivo"
        nome="motivo-revogacao"
        rotulo="Motivo"
        multilinha
        :linhas="3"
        :maxlength="300"
        placeholder="Ex.: Emitido por engano (acesso concedido sem pagamento)."
        :erro="erroMotivo"
      />
    </Dialogo>
  </div>
</template>

<style src="./tabela.css"></style>

<style scoped>
.certificados {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
  max-width: 1180px;
}

.certificados__pesquisa {
  display: grid;
  gap: var(--esp-3);
  padding: var(--esp-6);
  border: var(--filete);
  border-radius: var(--raio-l);
  background: var(--branco);
}

.certificados__botoes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-3);
}

@media (min-width: 900px) {
  .certificados__pesquisa {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
  }
}

.certificados__resultado {
  margin: 0;
}

.certificados__esqueleto {
  display: grid;
  gap: var(--esp-3);
}

.certificados__tentar {
  margin-top: var(--esp-2);
}

.tabela__codigo {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
  font-weight: 600;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.tabela__externo {
  flex: none;
}

.tabela__nome {
  color: var(--tinta-900);
  font-weight: 600;
}

.tabela__empilhado {
  display: inline-grid;
  justify-items: start;
  gap: 2px;
  min-width: 0;
}

.tabela__quebra {
  overflow-wrap: anywhere;
}

.certificados__paginas {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--esp-4);
  margin-top: var(--esp-6);
}

.certificados__dialogo-texto {
  margin: 0 0 var(--esp-4);
}
</style>
