<script>
// Fora do <script setup>: o validador de defineProps é içado para o módulo.
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-vue-next';

const ICONES = { info: Info, sucesso: CircleCheck, aviso: TriangleAlert, erro: CircleAlert };
</script>

<script setup>
// Aviso em linha (DESIGN.md 6.7): mensagem que fica no ecrã.
import { computed } from 'vue';

const props = defineProps({
  tipo: {
    type: String,
    default: 'info',
    validator: (valor) => Object.hasOwn(ICONES, valor),
  },
  titulo: { type: String, default: '' },
});

const icone = computed(() => ICONES[props.tipo]);
// Erros interrompem o leitor de ecrã; os restantes são anunciados com calma.
const papel = computed(() => (props.tipo === 'erro' ? 'alert' : 'status'));
</script>

<template>
  <div class="aviso" :class="`aviso--${tipo}`" :role="papel">
    <component :is="icone" class="aviso__icone" :size="20" aria-hidden="true" />
    <div class="aviso__conteudo">
      <p v-if="titulo" class="aviso__titulo">{{ titulo }}</p>
      <div><slot /></div>
    </div>
  </div>
</template>

<style scoped>
.aviso {
  display: flex;
  gap: var(--esp-3);
  padding: var(--esp-4);
  border-radius: var(--raio-m);
  font-size: var(--tamanho-pequeno);
}

.aviso__icone {
  flex-shrink: 0;
  margin-top: 2px;
}

.aviso__conteudo {
  display: grid;
  gap: var(--esp-1);
  color: var(--tinta-900);
}

.aviso__titulo {
  font-weight: 600;
}

.aviso--info {
  background: var(--creme-100);
  color: var(--tinta-700);
}

.aviso--sucesso {
  background: var(--sucesso-fundo);
  color: var(--sucesso);
}

.aviso--aviso {
  background: var(--aviso-fundo);
  color: var(--aviso);
}

.aviso--erro {
  background: var(--erro-fundo);
  color: var(--erro);
}
</style>
