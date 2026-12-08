<script setup>
// Entrar (PRD /entrar; DESIGN 12.7): depois de entrar, volta à página de onde a pessoa veio.
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Botao from '../../componentes/base/Botao.vue';
import Campo from '../../componentes/base/Campo.vue';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import ResumoErros from '../../componentes/base/ResumoErros.vue';
import CartaoFocado from '../../componentes/layout/CartaoFocado.vue';
import { useFormulario } from '../../composables/useFormulario.js';
import { useSessao } from '../../stores/sessao.js';
import { areaInicial } from '../../router/guardas.js';
import { regressoSeguro } from '../../utilitarios/regresso.js';
import * as validacao from '../../utilitarios/validacao.js';

const route = useRoute();
const router = useRouter();
const sessao = useSessao();

const regresso = computed(() => regressoSeguro(route.query.regresso));
const sessaoExpirou = computed(() => route.query.motivo === 'sessao-expirada');

const formulario = useFormulario(
  { email: '', palavraPasse: '' },
  {
    email: validacao.email,
    palavraPasse: validacao.obrigatorio('Indique a sua palavra-passe.'),
  },
  { rotulos: { email: 'E-mail', palavraPasse: 'Palavra-passe' } },
);
const { valores, erros } = formulario;

function enviar() {
  formulario.submeter(async () => {
    await sessao.entrar({ email: valores.email.trim(), palavraPasse: valores.palavraPasse });
    await router.replace(regresso.value ?? areaInicial(sessao));
  });
}
</script>

<template>
  <CartaoFocado titulo="Entrar" subtitulo="Bem-vinda de volta à Vanuza Cursos.">
    <AvisoEmLinha v-if="sessaoExpirou" tipo="aviso">
      A sua sessão terminou. Entre de novo para continuar.
    </AvisoEmLinha>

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
        v-model="valores.email"
        nome="email"
        rotulo="E-mail"
        tipo="email"
        autocomplete="email"
        inputmode="email"
        :erro="erros.email"
        @blur="formulario.aoSair('email')"
      />
      <Campo
        v-model="valores.palavraPasse"
        nome="palavraPasse"
        rotulo="Palavra-passe"
        tipo="password"
        autocomplete="current-password"
        :erro="erros.palavraPasse"
        @blur="formulario.aoSair('palavraPasse')"
      />
      <RouterLink :to="{ name: 'recuperar' }" class="formulario__ligacao">
        Esqueceu-se da palavra-passe?
      </RouterLink>

      <Botao
        tipo="submit"
        largura-total
        :a-carregar="formulario.aEnviar.value"
        texto-a-carregar="A entrar…"
      >
        Entrar
      </Botao>
    </form>

    <p class="formulario__alternativa">
      Ainda não tem conta?
      <RouterLink :to="{ name: 'registar', query: regresso ? { regresso } : {} }">
        Criar conta
      </RouterLink>
    </p>
  </CartaoFocado>
</template>

<style scoped src="./formulario.css"></style>
