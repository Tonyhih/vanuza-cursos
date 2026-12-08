<script setup>
// Temas do workshop (DESIGN.md 9): empilhados com filete horizontal no telemóvel; 2 colunas com
// filete vertical dourado a partir do tablet (como "Etiqueta Social" / "Etiqueta à Mesa").
defineProps({
  temas: { type: Array, required: true },
  /** Nível dos títulos dos temas. */
  nivel: { type: Number, default: 3 },
});
</script>

<template>
  <div class="temas">
    <section v-for="(tema, i) in temas" :key="i" class="temas__tema">
      <component :is="`h${nivel}`" class="temas__titulo">{{ tema.titulo }}</component>
      <ul v-if="tema.pontos.length" class="temas__pontos">
        <li v-for="ponto in tema.pontos" :key="ponto">{{ ponto }}</li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.temas {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.temas__tema {
  padding-block: var(--esp-6);
}

.temas__tema + .temas__tema {
  border-top: var(--filete-ouro);
}

.temas__titulo {
  margin: 0 0 var(--esp-3);
  font-family: var(--fonte-titulos);
  font-size: var(--tamanho-h3);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--ouro-900);
}

.temas__pontos {
  display: grid;
  gap: var(--esp-2);
  margin: 0;
  padding-left: var(--esp-6);
  line-height: 1.6;
}

.temas__pontos li::marker {
  color: var(--ouro-600);
}

@media (min-width: 640px) {
  .temas {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .temas__tema {
    padding: var(--esp-2) var(--esp-8);
  }

  .temas__tema:nth-child(odd) {
    padding-left: 0;
  }

  .temas__tema + .temas__tema {
    border-top: 0;
  }

  .temas__tema:nth-child(even) {
    border-left: var(--filete-ouro);
  }

  .temas__tema:nth-child(n + 3) {
    margin-top: var(--esp-6);
  }
}
</style>
