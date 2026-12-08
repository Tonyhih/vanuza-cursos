<script setup>
// Resumo de erros no topo do formulário (DESIGN.md 7.4): links para cada campo; recebe o foco.
import { ref } from 'vue';
import { CircleAlert } from 'lucide-vue-next';

defineProps({
  erros: { type: Array, required: true }, // [{ campo, rotulo, mensagem }]
});

const caixa = ref(null);

function irPara(campo) {
  document.getElementById(`campo-${campo}`)?.focus();
}

defineExpose({ focar: () => caixa.value?.focus() });
</script>

<template>
  <div
    v-if="erros.length"
    ref="caixa"
    class="resumo"
    role="alert"
    tabindex="-1"
    aria-labelledby="resumo-erros-titulo"
  >
    <p id="resumo-erros-titulo" class="resumo__titulo">
      <CircleAlert :size="20" aria-hidden="true" />
      {{ erros.length === 1 ? 'Corrija o campo assinalado:' : 'Corrija os campos assinalados:' }}
    </p>
    <ul class="resumo__lista">
      <li v-for="erro in erros" :key="erro.campo">
        <a :href="`#campo-${erro.campo}`" @click.prevent="irPara(erro.campo)">
          {{ erro.rotulo }}: {{ erro.mensagem }}
        </a>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.resumo {
  display: grid;
  gap: var(--esp-2);
  padding: var(--esp-4);
  border: 1px solid var(--erro);
  border-left-width: 4px;
  border-radius: var(--raio-s);
  background: var(--branco);
}

.resumo:focus {
  outline: 2px solid var(--ouro-700);
  outline-offset: 2px;
}

.resumo__titulo {
  display: flex;
  align-items: center;
  gap: var(--esp-2);
  font-weight: 600;
  color: var(--erro);
}

.resumo__lista {
  display: grid;
  gap: var(--esp-1);
  padding-left: var(--esp-6);
  font-size: var(--tamanho-pequeno);
}

.resumo__lista a {
  color: var(--tinta-900);
}
</style>
