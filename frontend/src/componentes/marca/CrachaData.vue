<script setup>
// Crachá de data (DESIGN.md 6.4), como o "28 NOVEM 2026" do cartaz.
import { computed } from 'vue';
import { formatarData, partesCrachaData } from '../../utilitarios/formatar.js';

const props = defineProps({
  data: { type: [String, Date], required: true },
  grande: { type: Boolean, default: false },
});

const partes = computed(() => partesCrachaData(props.data));
const legivel = computed(() => formatarData(props.data, 'longa'));
</script>

<template>
  <time class="cracha-data" :class="{ 'cracha-data--grande': grande }" :datetime="String(data)">
    <span class="so-leitor-ecra">{{ legivel }}</span>
    <span class="cracha-data__dia" aria-hidden="true">{{ partes.dia }}</span>
    <span class="cracha-data__mes" aria-hidden="true">{{ partes.mes }}</span>
    <span class="cracha-data__ano" aria-hidden="true">{{ partes.ano }}</span>
  </time>
</template>

<style scoped>
.cracha-data {
  display: inline-grid;
  justify-items: center;
  align-content: center;
  width: 64px;
  height: 64px;
  padding: var(--esp-1);
  border-radius: var(--raio-m);
  background: var(--gradiente-ouro);
  color: var(--tinta-900);
  line-height: 1;
}

.cracha-data__dia {
  font-size: 1.5rem;
  font-weight: 700;
}

.cracha-data__mes {
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.cracha-data__ano {
  margin-top: 2px;
  padding: 1px 6px;
  border-radius: var(--raio-pilula);
  background: var(--bordo-700);
  color: var(--branco);
  font-size: 0.5625rem;
  font-weight: 600;
}

.cracha-data--grande {
  width: 112px;
  height: 112px;
  border-radius: var(--raio-l);
}

.cracha-data--grande .cracha-data__dia {
  font-size: 3rem;
}

.cracha-data--grande .cracha-data__mes {
  font-size: 1rem;
}

.cracha-data--grande .cracha-data__ano {
  margin-top: var(--esp-1);
  padding: 2px 10px;
  font-size: 0.875rem;
}
</style>
