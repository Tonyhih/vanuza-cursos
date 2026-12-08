<script setup>
// Criar conta (PRD /registar; API POST /api/auth/registo).
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Botao from '../../componentes/base/Botao.vue';
import Campo from '../../componentes/base/Campo.vue';
import CaixaSelecao from '../../componentes/base/CaixaSelecao.vue';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import ResumoErros from '../../componentes/base/ResumoErros.vue';
import CartaoFocado from '../../componentes/layout/CartaoFocado.vue';
import { useFormulario } from '../../composables/useFormulario.js';
import { useSessao } from '../../stores/sessao.js';
import { useNotificacoes } from '../../stores/notificacoes.js';
import { areaInicial } from '../../router/guardas.js';
import { regressoSeguro } from '../../utilitarios/regresso.js';
import * as validacao from '../../utilitarios/validacao.js';

const route = useRoute();
const router = useRouter();
const sessao = useSessao();
const notificacoes = useNotificacoes();

const regresso = computed(() => regressoSeguro(route.query.regresso));
const emailJaRegistado = ref(false);
const ligacaoPrivacidade = router.resolve({ name: 'privacidade' }).href;

const formulario = useFormulario(
  { nome: '', email: '', telefone: '', palavraPasse: '', aceitaPrivacidade: false },
  {
    nome: validacao.nome,
    email: validacao.email,
    telefone: validacao.telefone,
    palavraPasse: validacao.palavraPasseNova,
    aceitaPrivacidade: (valor) => (valor ? '' : 'Tem de aceitar a política de privacidade.'),
  },
  {
    rotulos: {
      nome: 'Nome',
      email: 'E-mail',
      telefone: 'Telefone',
      palavraPasse: 'Palavra-passe',
      aceitaPrivacidade: 'Política de privacidade',
    },
  },
);
const { valores, erros } = formulario;

function enviar() {
  emailJaRegistado.value = false;
  formulario.submeter(
    async () => {
      await sessao.registar({
        nome: valores.nome.trim(),
        email: valores.email.trim(),
        telefone: validacao.normalizarTelefone(valores.telefone),
        palavraPasse: valores.palavraPasse,
        aceitaPrivacidade: true,
      });
      await router.replace(regresso.value ?? areaInicial(sessao));
      notificacoes.mostrar('Conta criada. Bem-vinda à Vanuza Cursos.');
    },
    {
      aoErro(erro) {
        if (erro?.codigo !== 'EMAIL_JA_REGISTADO') return false;
        erros.email = 'Já existe uma conta com este e-mail.';
        emailJaRegistado.value = true;
        return true;
      },
    },
  );
}
</script>

<template>
  <CartaoFocado titulo="Criar conta" subtitulo="Para pedir cursos e inscrever-se em workshops.">
    <form class="formulario" novalidate @submit.prevent="enviar">
      <ResumoErros
        v-if="formulario.mostrarResumo.value"
        :ref="(componente) => (formulario.resumo.value = componente)"
        :erros="formulario.listaErros.value"
      />
      <AvisoEmLinha v-if="formulario.erroGeral.value" tipo="erro">
        {{ formulario.erroGeral.value }}
      </AvisoEmLinha>

      <Campo
        v-model="valores.nome"
        nome="nome"
        rotulo="Nome"
        autocomplete="name"
        :maxlength="80"
        :erro="erros.nome"
        @blur="formulario.aoSair('nome')"
      />
      <Campo
        v-model="valores.email"
        nome="email"
        rotulo="E-mail"
        tipo="email"
        autocomplete="email"
        inputmode="email"
        :erro="erros.email"
        @blur="formulario.aoSair('email')"
      />
      <AvisoEmLinha v-if="emailJaRegistado" tipo="info">
        Já tem conta?
        <RouterLink :to="{ name: 'entrar', query: regresso ? { regresso } : {} }">
          Entrar
        </RouterLink>
        ou
        <RouterLink :to="{ name: 'recuperar' }">recuperar a palavra-passe</RouterLink>.
      </AvisoEmLinha>
      <Campo
        v-model="valores.telefone"
        nome="telefone"
        rotulo="Telefone (WhatsApp)"
        tipo="tel"
        autocomplete="tel-national"
        inputmode="tel"
        ajuda="Para combinarmos o pagamento consigo."
        :erro="erros.telefone"
        @blur="formulario.aoSair('telefone')"
      />
      <Campo
        v-model="valores.palavraPasse"
        nome="palavraPasse"
        rotulo="Palavra-passe"
        tipo="password"
        autocomplete="new-password"
        ajuda="Pelo menos 8 caracteres. Evite palavras-passe óbvias."
        :erro="erros.palavraPasse"
        @blur="formulario.aoSair('palavraPasse')"
      />
      <CaixaSelecao
        v-model="valores.aceitaPrivacidade"
        nome="aceitaPrivacidade"
        :erro="erros.aceitaPrivacidade"
        @change="formulario.aoSair('aceitaPrivacidade')"
      >
        Li e aceito a
        <a :href="ligacaoPrivacidade" target="_blank" rel="noopener">política de privacidade</a>.
      </CaixaSelecao>

      <Botao
        tipo="submit"
        largura-total
        :a-carregar="formulario.aEnviar.value"
        texto-a-carregar="A criar conta…"
      >
        Criar conta
      </Botao>
    </form>

    <p class="formulario__alternativa">
      Já tem conta?
      <RouterLink :to="{ name: 'entrar', query: regresso ? { regresso } : {} }">Entrar</RouterLink>
    </p>
  </CartaoFocado>
</template>

<style scoped src="./formulario.css"></style>
