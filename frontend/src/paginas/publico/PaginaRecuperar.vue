<script setup>
// Recuperar a palavra-passe (API POST /api/auth/recuperar): a resposta é sempre a mesma.
import { ref } from 'vue';
import Botao from '../../componentes/base/Botao.vue';
import Campo from '../../componentes/base/Campo.vue';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import ResumoErros from '../../componentes/base/ResumoErros.vue';
import CartaoFocado from '../../componentes/layout/CartaoFocado.vue';
import { useFormulario } from '../../composables/useFormulario.js';
import { pedirRecuperacao } from '../../api/auth.js';
import * as validacao from '../../utilitarios/validacao.js';

const mensagemEnviada = ref('');

const formulario = useFormulario(
  { email: '' },
  { email: validacao.email },
  { rotulos: { email: 'E-mail' } },
);
const { valores, erros } = formulario;

function enviar() {
  formulario.submeter(async () => {
    const dados = await pedirRecuperacao(valores.email.trim());
    mensagemEnviada.value = dados.mensagem;
  });
}
</script>

<template>
  <CartaoFocado
    titulo="Recuperar a palavra-passe"
    subtitulo="Indique o e-mail da sua conta. Enviamos um link para escolher uma nova."
  >
    <template v-if="mensagemEnviada">
      <AvisoEmLinha tipo="sucesso">{{ mensagemEnviada }}</AvisoEmLinha>
      <p class="texto-secundario">
        O link é válido durante 1 hora. Se não o encontrar, veja a pasta de spam ou peça de novo
        daqui a uns minutos.
      </p>
      <Botao variante="secundario" :para="{ name: 'entrar' }" largura-total>
        Voltar a entrar
      </Botao>
    </template>

    <form v-else class="formulario" novalidate @submit.prevent="enviar">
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
      <Botao
        tipo="submit"
        largura-total
        :a-carregar="formulario.aEnviar.value"
        texto-a-carregar="A enviar…"
      >
        Enviar link
      </Botao>
      <p class="formulario__alternativa">
        <RouterLink :to="{ name: 'entrar' }">Voltar a entrar</RouterLink>
      </p>
    </form>
  </CartaoFocado>
</template>

<style scoped src="./formulario.css"></style>
