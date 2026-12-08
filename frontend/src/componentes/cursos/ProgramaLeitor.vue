<script setup>
// Programa no leitor (DESIGN.md 6.6): módulos com as aulas; a atual em destaque, as concluídas
// com visto. Cada aula é uma ligação, para poder abrir noutro separador ou partilhar.
import { CircleCheck, Circle, CirclePlay } from 'lucide-vue-next';
import { formatarDuracao } from '../../utilitarios/formatar.js';

defineProps({
  slug: { type: String, required: true },
  modulos: { type: Array, required: true },
  aulaAtual: { type: String, default: '' },
  /** Set com os ids das aulas concluídas. */
  concluidas: { type: Set, required: true },
});

const emit = defineEmits(['escolher']);
</script>

<template>
  <nav class="programa-leitor" aria-label="Programa do curso">
    <section v-for="(modulo, i) in modulos" :key="modulo.id" class="programa-leitor__modulo">
      <h2 class="programa-leitor__titulo-modulo">
        <span class="texto-terciario">Módulo {{ i + 1 }}</span>
        {{ modulo.titulo }}
      </h2>
      <ol class="programa-leitor__aulas">
        <li v-for="aula in modulo.aulas" :key="aula.id">
          <RouterLink
            :to="{ name: 'aprender', params: { slug, aulaId: aula.id } }"
            class="programa-leitor__aula"
            :class="{ 'programa-leitor__aula--atual': aula.id === aulaAtual }"
            :aria-current="aula.id === aulaAtual ? 'page' : undefined"
            @click="emit('escolher')"
          >
            <CircleCheck
              v-if="concluidas.has(aula.id)"
              class="programa-leitor__icone programa-leitor__icone--feita"
              :size="20"
              aria-hidden="true"
            />
            <CirclePlay
              v-else-if="aula.id === aulaAtual"
              class="programa-leitor__icone"
              :size="20"
              aria-hidden="true"
            />
            <Circle v-else class="programa-leitor__icone" :size="20" aria-hidden="true" />
            <span class="programa-leitor__nome">
              {{ aula.titulo }}
              <span class="so-leitor-ecra">{{
                concluidas.has(aula.id) ? ' (concluída)' : ''
              }}</span>
            </span>
            <span class="programa-leitor__duracao texto-pequeno">
              {{ formatarDuracao(aula.duracaoMin) }}
            </span>
          </RouterLink>
        </li>
      </ol>
    </section>
  </nav>
</template>

<style scoped>
.programa-leitor {
  display: grid;
  gap: var(--esp-6);
}

.programa-leitor__titulo-modulo {
  display: grid;
  gap: 2px;
  margin: 0 0 var(--esp-2);
  font-family: var(--fonte-texto);
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: normal;
  text-transform: none;
}

.programa-leitor__titulo-modulo .texto-terciario {
  font-size: var(--tamanho-pequeno);
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.programa-leitor__aulas {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}

.programa-leitor__aula {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--esp-3);
  min-height: var(--alvo-minimo);
  padding: var(--esp-2) var(--esp-3);
  border-radius: var(--raio-m);
  color: var(--tinta-900);
  text-decoration: none;
}

.programa-leitor__aula:hover {
  background: var(--creme-100);
}

.programa-leitor__aula--atual {
  background: var(--creme-100);
  font-weight: 600;
  box-shadow: inset 3px 0 0 var(--ouro-700);
}

.programa-leitor__icone {
  color: var(--tinta-500);
}

.programa-leitor__icone--feita {
  color: var(--sucesso);
}

.programa-leitor__duracao {
  color: var(--tinta-500);
  white-space: nowrap;
}
</style>
