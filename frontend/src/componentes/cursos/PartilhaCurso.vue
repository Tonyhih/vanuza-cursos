<script setup>
// Partilha (DESIGN.md 12.3): partilha nativa do telemóvel quando existe; senão copiar a ligação,
// WhatsApp e Facebook.
import { computed, ref } from 'vue';
import { Check, Link2, Share2 } from 'lucide-vue-next';
import IconeRede from '../marca/IconeRede.vue';

const props = defineProps({
  titulo: { type: String, required: true },
  endereco: { type: String, required: true },
});

const partilhaNativa = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
const copiado = ref(false);
const texto = computed(() => `${props.titulo} — Vanuza Cursos`);
const whatsapp = computed(
  () => `https://wa.me/?text=${encodeURIComponent(`${texto.value} ${props.endereco}`)}`,
);
const facebook = computed(
  () => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(props.endereco)}`,
);

async function partilhar() {
  try {
    await navigator.share({ title: texto.value, url: props.endereco });
  } catch {
    // Cancelado pela pessoa: nada a fazer.
  }
}

async function copiar() {
  try {
    await navigator.clipboard.writeText(props.endereco);
    copiado.value = true;
    setTimeout(() => (copiado.value = false), 2500);
  } catch {
    copiado.value = false;
  }
}
</script>

<template>
  <div class="partilha">
    <button v-if="partilhaNativa" type="button" class="partilha__botao" @click="partilhar">
      <Share2 :size="18" aria-hidden="true" /> Partilhar
    </button>
    <template v-else>
      <button type="button" class="partilha__botao" @click="copiar">
        <component :is="copiado ? Check : Link2" :size="18" aria-hidden="true" />
        {{ copiado ? 'Ligação copiada' : 'Copiar ligação' }}
      </button>
      <a class="partilha__botao" :href="whatsapp" target="_blank" rel="noopener noreferrer">
        <IconeRede rede="whatsapp" :tamanho="18" /> WhatsApp
      </a>
      <a class="partilha__botao" :href="facebook" target="_blank" rel="noopener noreferrer">
        <IconeRede rede="facebook" :tamanho="18" /> Facebook
      </a>
    </template>
    <span class="so-leitor-ecra" role="status">{{ copiado ? 'Ligação copiada.' : '' }}</span>
  </div>
</template>

<style scoped>
.partilha {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-3);
}

.partilha__botao {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-2);
  min-height: var(--alvo-minimo);
  padding: 0 var(--esp-4);
  border: var(--filete);
  border-radius: var(--raio-pilula);
  background: var(--branco);
  color: var(--tinta-900);
  font: inherit;
  font-size: var(--tamanho-pequeno);
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}

.partilha__botao:hover {
  border-color: var(--ouro-600);
}
</style>
