<script setup>
// Botão do DESIGN.md 6.1. Com "para" é um RouterLink; com "href" é um link externo.
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { LoaderCircle } from 'lucide-vue-next';

const props = defineProps({
  variante: {
    type: String,
    default: 'principal',
    validator: (valor) =>
      ['principal', 'secundario', 'terciario', 'whatsapp', 'perigo', 'perigo-preenchido'].includes(
        valor,
      ),
  },
  tipo: {
    type: String,
    default: 'button',
    validator: (valor) => ['button', 'submit', 'reset'].includes(valor),
  },
  para: { type: [String, Object], default: null },
  href: { type: String, default: null },
  novaJanela: { type: Boolean, default: false },
  aCarregar: { type: Boolean, default: false },
  textoACarregar: { type: String, default: 'A enviar…' },
  desativado: { type: Boolean, default: false },
  larguraTotal: { type: Boolean, default: false },
});

const elemento = computed(() => {
  if (props.para) return RouterLink;
  if (props.href) return 'a';
  return 'button';
});

const atributos = computed(() => {
  if (props.para) return { to: props.para };
  if (props.href) {
    return props.novaJanela
      ? { href: props.href, target: '_blank', rel: 'noopener noreferrer' }
      : { href: props.href };
  }
  return { type: props.tipo, disabled: props.desativado || props.aCarregar };
});
</script>

<template>
  <component
    :is="elemento"
    v-bind="atributos"
    class="botao"
    :class="[
      `botao--${variante}`,
      { 'botao--largura-total': larguraTotal, 'botao--a-carregar': aCarregar },
    ]"
    :aria-busy="aCarregar ? 'true' : undefined"
  >
    <LoaderCircle v-if="aCarregar" class="botao__indicador" :size="20" aria-hidden="true" />
    <slot v-else name="icone" />
    <span>
      <template v-if="aCarregar">{{ textoACarregar }}</template>
      <slot v-else />
    </span>
  </component>
</template>

<style scoped>
.botao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--esp-2);
  min-height: var(--altura-controlo);
  padding: var(--esp-3) var(--esp-6);
  border: 1.5px solid transparent;
  border-radius: var(--raio-m);
  font-family: var(--fonte-texto);
  font-size: var(--tamanho-corpo);
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  transition:
    background-color var(--duracao-rapida) var(--curva-saida),
    color var(--duracao-rapida) var(--curva-saida),
    transform var(--duracao-rapida) var(--curva-saida),
    box-shadow var(--duracao-rapida) var(--curva-saida);
}

.botao:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.botao--largura-total {
  width: 100%;
}

@media (max-width: 599px) {
  .botao {
    min-height: 48px;
  }
}

.botao--principal {
  background: var(--gradiente-botao);
  color: var(--branco);
}

.botao--secundario {
  background: transparent;
  border-color: var(--ouro-700);
  color: var(--ouro-700);
}

.botao--terciario {
  min-height: var(--alvo-minimo);
  padding-inline: var(--esp-2);
  background: transparent;
  color: var(--ouro-700);
}

.botao--whatsapp {
  background: var(--whatsapp);
  color: var(--branco);
}

.botao--perigo {
  background: transparent;
  border-color: var(--erro);
  color: var(--erro);
}

.botao--perigo-preenchido {
  background: var(--erro);
  color: var(--branco);
}

@media (hover: hover) {
  .botao:not(:disabled):hover {
    transform: translateY(-1px);
    box-shadow: var(--sombra-2);
  }

  .botao--terciario:not(:disabled):hover {
    text-decoration: underline;
    transform: none;
    box-shadow: none;
  }
}

.botao--principal:not(:disabled):active {
  background: var(--ouro-900);
}

.botao:not(:disabled):active {
  transform: translateY(0);
  box-shadow: none;
}

.botao__indicador {
  animation: rodar 0.9s linear infinite;
}

@keyframes rodar {
  to {
    transform: rotate(360deg);
  }
}
</style>
