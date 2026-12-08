<script setup>
// Nova palavra-passe a partir do link do e-mail (API POST /api/auth/redefinir).
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import Botao from '../../componentes/base/Botao.vue';
import Campo from '../../componentes/base/Campo.vue';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import ResumoErros from '../../componentes/base/ResumoErros.vue';
import CartaoFocado from '../../componentes/layout/CartaoFocado.vue';
import { useFormulario } from '../../composables/useFormulario.js';
import { redefinirPalavraPasse } from '../../api/auth.js';
import { useSessao } from '../../stores/sessao.js';
import * as validacao from '../../utilitarios/validacao.js';

const route = useRoute();
const sessao = useSessao();

const token = computed(() =>
  typeof route.query.token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(route.query.token)
    ? route.query.token
    : null,
);
const linkInvalido = ref(!token.value);
const concluido = ref(false);

const formulario = useFormulario(
  { palavraPasse: '' },
  { palavraPasse: validacao.palavraPasseNova },
  { rotulos: { palavraPasse: 'Nova palavra-passe' } },
);
const { valores, erros } = formulario;

function enviar() {
  formulario.submeter(
    async () => {
      await redefinirPalavraPasse({ token: token.value, palavraPasse: valores.palavraPasse });
      // A API terminou todas as sessões, incluindo a deste dispositivo.
      sessao.limpar();
      concluido.value = true;
    },
    {
      aoErro(erro) {
        if (erro?.codigo !== 'TOKEN_INVALIDO') return false;
        linkInvalido.value = true;
        return true;
      },
    },
  );
}
</script>

<template>
  <CartaoFocado v-if="linkInvalido" titulo="Este link já não é válido">
    <p class="texto-secundario">
      Os links para redefinir a palavra-passe valem durante 1 hora e só podem ser usados uma vez.
      Peça um novo link.
    </p>
    <Botao :para="{ name: 'recuperar' }" largura-total>Pedir novo link</Botao>
  </CartaoFocado>

  <CartaoFocado v-else-if="concluido" titulo="Palavra-passe alterada">
    <AvisoEmLinha tipo="sucesso">
      Já pode entrar com a nova palavra-passe. Por segurança, terminámos as sessões abertas noutros
      dispositivos.
    </AvisoEmLinha>
    <Botao :para="{ name: 'entrar' }" largura-total>Entrar</Botao>
  </CartaoFocado>

  <CartaoFocado v-else titulo="Nova palavra-passe" subtitulo="Escolha a sua nova palavra-passe.">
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
        v-model="valores.palavraPasse"
        nome="palavraPasse"
        rotulo="Nova palavra-passe"
        tipo="password"
        autocomplete="new-password"
        ajuda="Pelo menos 8 caracteres. Evite palavras-passe óbvias."
        :erro="erros.palavraPasse"
        @blur="formulario.aoSair('palavraPasse')"
      />
      <Botao
        tipo="submit"
        largura-total
        :a-carregar="formulario.aEnviar.value"
        texto-a-carregar="A guardar…"
      >
        Guardar palavra-passe
      </Botao>
    </form>
  </CartaoFocado>
</template>

<style scoped src="./formulario.css"></style>
