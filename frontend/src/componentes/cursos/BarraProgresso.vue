<script setup>
// Barra de progresso de um curso: filete dourado sobre creme, com a percentagem em texto.
defineProps({
  percentagem: { type: Number, required: true },
  /** Texto para leitores de ecrã (ex.: "3 de 7 aulas concluídas"). */
  descricao: { type: String, default: '' },
});
</script>

<template>
  <div class="barra-progresso">
    <span
      class="barra-progresso__trilho"
      role="progressbar"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="percentagem"
      :aria-valuetext="descricao ? `${percentagem} %: ${descricao}` : `${percentagem} %`"
      aria-label="Progresso"
    >
      <span class="barra-progresso__cheia" :style="{ width: `${percentagem}%` }" />
    </span>
    <span class="barra-progresso__valor texto-pequeno" aria-hidden="true">{{ percentagem }} %</span>
  </div>
</template>

<style scoped>
.barra-progresso {
  display: flex;
  align-items: center;
  gap: var(--esp-3);
}

.barra-progresso__trilho {
  flex: 1;
  height: 8px;
  overflow: hidden;
  border-radius: var(--raio-pilula);
  background: var(--creme-200);
}

.barra-progresso__cheia {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--ouro-700);
}

.barra-progresso__valor {
  min-width: 3.5ch;
  font-weight: 600;
  text-align: right;
}
</style>
