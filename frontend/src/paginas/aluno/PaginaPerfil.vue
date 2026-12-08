<script setup>
// Perfil (DESIGN 12.8): dados pessoais e palavra-passe, cada bloco com o seu "Guardar";
// no fim, as sessões (sair; terminar todas).
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { LogOut } from 'lucide-vue-next';
import Botao from '../../componentes/base/Botao.vue';
import Campo from '../../componentes/base/Campo.vue';
import Cartao from '../../componentes/base/Cartao.vue';
import Dialogo from '../../componentes/base/Dialogo.vue';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import ResumoErros from '../../componentes/base/ResumoErros.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
import { useFormulario } from '../../composables/useFormulario.js';
import { useSair } from '../../composables/useSair.js';
import { useSessao } from '../../stores/sessao.js';
import { useNotificacoes } from '../../stores/notificacoes.js';
import * as apiAuth from '../../api/auth.js';
import { formatarTelefone } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import * as validacao from '../../utilitarios/validacao.js';

const router = useRouter();
const sessao = useSessao();
const notificacoes = useNotificacoes();
const sair = useSair();

// --- Dados pessoais ---
const dados = useFormulario(
  {
    nome: sessao.utilizador?.nome ?? '',
    telefone: formatarTelefone(sessao.utilizador?.telefone),
  },
  { nome: validacao.nome, telefone: validacao.telefone },
  { rotulos: { nome: 'Nome', telefone: 'Telefone' } },
);

function guardarDados() {
  dados.submeter(async () => {
    const utilizador = await apiAuth.atualizarPerfil({
      nome: dados.valores.nome.trim(),
      telefone: validacao.normalizarTelefone(dados.valores.telefone),
    });
    sessao.atualizarUtilizador(utilizador);
    dados.valores.telefone = formatarTelefone(utilizador.telefone);
    notificacoes.mostrar('Dados guardados.');
  });
}

// --- Palavra-passe ---
const palavraPasse = useFormulario(
  { palavraPasseAtual: '', palavraPasseNova: '' },
  {
    palavraPasseAtual: validacao.obrigatorio('Indique a palavra-passe atual.'),
    palavraPasseNova: validacao.palavraPasseNova,
  },
  { rotulos: { palavraPasseAtual: 'Palavra-passe atual', palavraPasseNova: 'Nova palavra-passe' } },
);

function guardarPalavraPasse() {
  palavraPasse.submeter(
    async () => {
      const { token } = await apiAuth.mudarPalavraPasse({
        palavraPasseAtual: palavraPasse.valores.palavraPasseAtual,
        palavraPasseNova: palavraPasse.valores.palavraPasseNova,
      });
      sessao.substituirToken(token);
      palavraPasse.valores.palavraPasseAtual = '';
      palavraPasse.valores.palavraPasseNova = '';
      notificacoes.mostrar('Palavra-passe alterada. As outras sessões foram terminadas.');
    },
    {
      aoErro(erro) {
        if (erro?.codigo !== 'CREDENCIAIS_INVALIDAS') return false;
        palavraPasse.erros.palavraPasseAtual = 'A palavra-passe atual não está correta.';
        return true;
      },
    },
  );
}

// --- Sessões ---
const confirmarSairTodas = ref(false);
const aSairDeTodas = ref(false);
const erroSessoes = ref('');

async function sairDeTodas() {
  aSairDeTodas.value = true;
  erroSessoes.value = '';
  try {
    await apiAuth.sairDeTodas();
    confirmarSairTodas.value = false;
    sessao.limpar();
    await router.push({ name: 'entrar' });
    notificacoes.mostrar('Terminou todas as sessões.');
  } catch (erro) {
    confirmarSairTodas.value = false;
    erroSessoes.value = mensagemErro(erro);
  } finally {
    aSairDeTodas.value = false;
  }
}
</script>

<template>
  <div class="contentor perfil">
    <CabecalhoPagina titulo="Perfil" />

    <Cartao como="section" class="perfil__bloco">
      <h2 class="perfil__titulo">Dados pessoais</h2>
      <form class="perfil__formulario" novalidate @submit.prevent="guardarDados">
        <ResumoErros
          v-if="dados.mostrarResumo.value"
          :ref="(componente) => (dados.resumo.value = componente)"
          :erros="dados.listaErros.value"
        />
        <AvisoEmLinha v-if="dados.erroGeral.value" tipo="erro">
          {{ dados.erroGeral.value }}
        </AvisoEmLinha>
        <Campo
          v-model="dados.valores.nome"
          nome="nome"
          rotulo="Nome"
          autocomplete="name"
          :maxlength="80"
          :erro="dados.erros.nome"
          @blur="dados.aoSair('nome')"
        />
        <Campo
          v-model="dados.valores.telefone"
          nome="telefone"
          rotulo="Telefone (WhatsApp)"
          tipo="tel"
          autocomplete="tel-national"
          inputmode="tel"
          :erro="dados.erros.telefone"
          @blur="dados.aoSair('telefone')"
        />
        <div class="perfil__leitura">
          <span class="perfil__rotulo">E-mail</span>
          <span>{{ sessao.utilizador?.email }}</span>
          <span class="texto-terciario perfil__nota">
            Para mudar o e-mail, fale connosco pelo WhatsApp.
          </span>
        </div>
        <Botao
          tipo="submit"
          class="perfil__botao"
          :a-carregar="dados.aEnviar.value"
          texto-a-carregar="A guardar…"
        >
          Guardar dados
        </Botao>
      </form>
    </Cartao>

    <Cartao como="section" class="perfil__bloco">
      <h2 class="perfil__titulo">Palavra-passe</h2>
      <form class="perfil__formulario" novalidate @submit.prevent="guardarPalavraPasse">
        <ResumoErros
          v-if="palavraPasse.mostrarResumo.value"
          :ref="(componente) => (palavraPasse.resumo.value = componente)"
          :erros="palavraPasse.listaErros.value"
        />
        <AvisoEmLinha v-if="palavraPasse.erroGeral.value" tipo="erro">
          {{ palavraPasse.erroGeral.value }}
        </AvisoEmLinha>
        <Campo
          v-model="palavraPasse.valores.palavraPasseAtual"
          nome="palavraPasseAtual"
          rotulo="Palavra-passe atual"
          tipo="password"
          autocomplete="current-password"
          :erro="palavraPasse.erros.palavraPasseAtual"
          @blur="palavraPasse.aoSair('palavraPasseAtual')"
        />
        <Campo
          v-model="palavraPasse.valores.palavraPasseNova"
          nome="palavraPasseNova"
          rotulo="Nova palavra-passe"
          tipo="password"
          autocomplete="new-password"
          ajuda="Pelo menos 8 caracteres. As outras sessões serão terminadas."
          :erro="palavraPasse.erros.palavraPasseNova"
          @blur="palavraPasse.aoSair('palavraPasseNova')"
        />
        <Botao
          tipo="submit"
          class="perfil__botao"
          :a-carregar="palavraPasse.aEnviar.value"
          texto-a-carregar="A guardar…"
        >
          Guardar palavra-passe
        </Botao>
      </form>
    </Cartao>

    <Cartao como="section" class="perfil__bloco">
      <h2 class="perfil__titulo">Sessões</h2>
      <p class="texto-secundario">
        Se entrou num telemóvel ou computador que não é seu, termine todas as sessões.
      </p>
      <AvisoEmLinha v-if="erroSessoes" tipo="erro">{{ erroSessoes }}</AvisoEmLinha>
      <div class="perfil__acoes">
        <Botao variante="secundario" @click="sair">
          <template #icone><LogOut :size="18" aria-hidden="true" /></template>
          Sair
        </Botao>
        <Botao variante="perigo" @click="confirmarSairTodas = true">
          Terminar todas as sessões
        </Botao>
      </div>
    </Cartao>

    <Dialogo
      v-model:aberto="confirmarSairTodas"
      titulo="Terminar todas as sessões?"
      texto-confirmar="Terminar sessões"
      perigo
      :a-carregar="aSairDeTodas"
      @confirmar="sairDeTodas"
    >
      Vai sair da conta em todos os dispositivos, incluindo este. Depois, entra de novo com o seu
      e-mail e palavra-passe.
    </Dialogo>
  </div>
</template>

<style scoped>
.perfil {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-6);
  max-width: 720px;
}

.perfil__bloco {
  display: grid;
  gap: var(--esp-4);
  padding: var(--esp-6);
}

.perfil__titulo {
  font-size: 1.5rem;
}

.perfil__formulario {
  display: grid;
  gap: var(--esp-4);
}

.perfil__leitura {
  display: grid;
  gap: var(--esp-1);
}

.perfil__rotulo {
  font-size: var(--tamanho-pequeno);
  font-weight: 500;
}

.perfil__nota {
  font-size: var(--tamanho-pequeno);
}

.perfil__botao {
  justify-self: start;
}

.perfil__acoes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-3);
}
</style>
