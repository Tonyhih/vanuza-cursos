<script setup>
// Campo de formulário do DESIGN.md 6.2 (etiqueta visível, ajuda, erro, +244, "Mostrar").
import { computed, ref, useId } from 'vue';
import { CircleAlert } from 'lucide-vue-next';

const modelo = defineModel({ type: [String, Number], default: '' });

const props = defineProps({
  rotulo: { type: String, required: true },
  tipo: {
    type: String,
    default: 'text',
    validator: (valor) =>
      ['text', 'email', 'tel', 'password', 'number', 'url', 'date', 'time'].includes(valor),
  },
  ajuda: { type: String, default: '' },
  erro: { type: String, default: '' },
  opcional: { type: Boolean, default: false },
  autocomplete: { type: String, default: undefined },
  inputmode: { type: String, default: undefined },
  maxlength: { type: Number, default: undefined },
  desativado: { type: Boolean, default: false },
  /** Nome do campo: também é o id usado pelo resumo de erros (#campo-<nome>). */
  nome: { type: String, default: '' },
  /** Texto longo: <textarea> com contador quando há maxlength. */
  multilinha: { type: Boolean, default: false },
  linhas: { type: Number, default: 4 },
  /** Unidade à direita do valor (ex.: "Kz", "min"). */
  sufixo: { type: String, default: '' },
  placeholder: { type: String, default: undefined },
});

defineEmits(['blur']);

const idGerado = useId();
const id = computed(() => (props.nome ? `campo-${props.nome}` : idGerado));
const idAjuda = computed(() => `${id.value}-ajuda`);
const idErro = computed(() => `${id.value}-erro`);
const mostrarSegredo = ref(false);

const tipoEfetivo = computed(() =>
  props.tipo === 'password' && mostrarSegredo.value ? 'text' : props.tipo,
);

const comprimento = computed(() => String(modelo.value ?? '').length);

const descricao = computed(
  () =>
    [props.ajuda ? idAjuda.value : null, props.erro ? idErro.value : null]
      .filter(Boolean)
      .join(' ') || undefined,
);
</script>

<template>
  <div class="campo" :class="{ 'campo--erro': erro }">
    <label class="campo__rotulo" :for="id">
      {{ rotulo }}
      <span v-if="opcional" class="campo__opcional">(opcional)</span>
    </label>
    <p v-if="ajuda" :id="idAjuda" class="campo__ajuda">{{ ajuda }}</p>
    <div class="campo__caixa">
      <span v-if="tipo === 'tel'" class="campo__prefixo" aria-hidden="true">+244</span>
      <textarea
        v-if="multilinha"
        :id="id"
        v-model="modelo"
        class="campo__entrada campo__entrada--multilinha"
        :required="!opcional"
        :aria-invalid="erro ? 'true' : undefined"
        :aria-describedby="descricao"
        :autocomplete="autocomplete"
        :inputmode="inputmode"
        :maxlength="maxlength"
        :disabled="desativado"
        :name="nome || undefined"
        @blur="$emit('blur')"
        :rows="linhas"
        :placeholder="placeholder"
      />
      <input
        v-else
        :id="id"
        v-model="modelo"
        class="campo__entrada"
        :type="tipoEfetivo"
        :required="!opcional"
        :aria-invalid="erro ? 'true' : undefined"
        :aria-describedby="descricao"
        :autocomplete="autocomplete"
        :inputmode="inputmode"
        :maxlength="maxlength"
        :disabled="desativado"
        :name="nome || undefined"
        @blur="$emit('blur')"
        :placeholder="placeholder"
      />
      <span v-if="sufixo" class="campo__sufixo" aria-hidden="true">{{ sufixo }}</span>
      <button
        v-if="tipo === 'password'"
        type="button"
        class="campo__mostrar"
        :aria-pressed="mostrarSegredo ? 'true' : 'false'"
        @click="mostrarSegredo = !mostrarSegredo"
      >
        {{ mostrarSegredo ? 'Esconder' : 'Mostrar' }}
      </button>
    </div>
    <p v-if="multilinha && maxlength" class="campo__contador" aria-hidden="true">
      {{ comprimento }}/{{ maxlength }}
    </p>
    <p v-if="erro" :id="idErro" class="campo__erro">
      <CircleAlert :size="16" aria-hidden="true" />
      <span>{{ erro }}</span>
    </p>
  </div>
</template>

<style scoped>
.campo {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-1);
}

.campo__rotulo {
  font-size: var(--tamanho-pequeno);
  font-weight: 500;
  color: var(--tinta-900);
}

.campo__opcional,
.campo__ajuda {
  font-size: var(--tamanho-pequeno);
  font-weight: 400;
  color: var(--tinta-500);
}

.campo__caixa {
  display: flex;
  align-items: stretch;
  min-height: 48px;
  background: var(--branco);
  border: 1px solid var(--tinta-400);
  border-radius: var(--raio-s);
  transition: border-color var(--duracao-rapida) var(--curva-saida);
}

.campo__caixa:focus-within {
  border-color: var(--ouro-700);
  outline: 2px solid var(--ouro-700);
  outline-offset: 2px;
}

.campo--erro .campo__caixa {
  border-color: var(--erro);
}

.campo__prefixo {
  display: flex;
  align-items: center;
  padding-inline: var(--esp-3);
  border-right: 1px solid var(--creme-200);
  color: var(--tinta-700);
}

.campo__entrada {
  flex: 1;
  min-width: 0;
  padding: var(--esp-3);
  border: 0;
  background: transparent;
  font-size: 1rem; /* 16 px evita o zoom automático do iOS */
}

.campo__entrada:focus {
  outline: none;
}

.campo__entrada--multilinha {
  min-height: 96px;
  resize: vertical;
  line-height: 1.5;
  font-family: inherit;
}

.campo__sufixo {
  display: flex;
  align-items: center;
  padding-inline: var(--esp-3);
  border-left: 1px solid var(--creme-200);
  color: var(--tinta-700);
}

.campo__contador {
  justify-self: end;
  font-size: var(--tamanho-pequeno);
  color: var(--tinta-500);
}

.campo__entrada:disabled {
  color: var(--tinta-500);
  cursor: not-allowed;
}

.campo__mostrar {
  min-width: var(--alvo-minimo);
  padding-inline: var(--esp-3);
  border: 0;
  background: transparent;
  color: var(--ouro-700);
  font-size: var(--tamanho-pequeno);
  font-weight: 600;
  cursor: pointer;
}

.campo__erro {
  display: flex;
  align-items: center;
  gap: var(--esp-1);
  font-size: var(--tamanho-pequeno);
  color: var(--erro);
}
</style>
