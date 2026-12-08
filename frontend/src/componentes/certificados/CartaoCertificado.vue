<script setup>
// Cartão de conclusão (DESIGN 12.10 e 9: momento especial único): brilho dourado curto ao
// aparecer (≤ 600 ms, nada com movimento reduzido), descarga do PDF e link de verificação.
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { Award, ExternalLink } from 'lucide-vue-next';
import BotaoCopiar from '../base/BotaoCopiar.vue';
import BotaoCertificado from './BotaoCertificado.vue';
import { urlVerificacao } from '../../utilitarios/certificados.js';

const props = defineProps({
  codigo: { type: String, required: true },
  tituloCurso: { type: String, required: true },
  slug: { type: String, default: '' },
  /** Acabou de concluir: mostra o brilho (uma vez, ao montar). */
  brilho: { type: Boolean, default: false },
  nivel: { type: Number, default: 2 },
});

const router = useRouter();
const url = computed(() => urlVerificacao(props.codigo, router));
</script>

<template>
  <section
    class="certificado"
    :class="{ 'certificado--brilho': brilho }"
    :aria-labelledby="`certificado-${codigo}`"
  >
    <div class="certificado__selo" aria-hidden="true">
      <Award :size="28" :stroke-width="1.5" />
    </div>
    <div class="certificado__corpo">
      <p class="texto-etiqueta certificado__tipo">Certificado de conclusão</p>
      <component :is="`h${nivel}`" :id="`certificado-${codigo}`" class="certificado__titulo">
        {{ tituloCurso }}
      </component>
      <p class="certificado__codigo texto-pequeno">
        Código <strong>{{ codigo }}</strong>
      </p>
      <div class="certificado__acoes">
        <BotaoCertificado :codigo="codigo" :slug="slug" :contexto="tituloCurso" />
        <RouterLink
          :to="{ name: 'certificado', params: { codigo } }"
          target="_blank"
          class="certificado__verificar"
        >
          Página de verificação<ExternalLink :size="14" aria-hidden="true" />
          <span class="so-leitor-ecra"> (abre noutra janela)</span>
        </RouterLink>
      </div>
      <div class="certificado__partilha texto-pequeno">
        <span>Partilhe o link para quem quiser confirmar o certificado:</span>
        <span class="certificado__url">{{ url }}</span>
        <BotaoCopiar :texto="url" descricao="o link de verificação" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.certificado {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
  padding: var(--esp-6);
  overflow: hidden;
  border: var(--filete-ouro);
  border-radius: var(--raio-l);
  background: var(--branco);
  box-shadow: var(--sombra-1);
}

.certificado--brilho::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 30%, rgb(226 194 126 / 55%) 50%, transparent 70%);
  transform: translateX(-100%);
  animation: brilho 600ms ease-out 150ms 1 forwards;
  pointer-events: none;
}

@keyframes brilho {
  to {
    transform: translateX(100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .certificado--brilho::after {
    display: none;
  }
}

.certificado__selo {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--gradiente-ouro);
  color: var(--ouro-900);
}

.certificado__corpo {
  display: grid;
  gap: var(--esp-2);
  min-width: 0;
}

.certificado__tipo,
.certificado__titulo,
.certificado__codigo {
  margin: 0;
}

.certificado__tipo {
  color: var(--ouro-700);
}

.certificado__titulo {
  font-size: var(--tamanho-h3);
  overflow-wrap: anywhere;
}

.certificado__codigo strong {
  letter-spacing: 0.06em;
}

.certificado__acoes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--esp-3) var(--esp-4);
  margin-top: var(--esp-2);
}

.certificado__verificar {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
  min-height: var(--alvo-minimo);
  font-weight: 600;
}

.certificado__partilha {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--esp-1) var(--esp-2);
  margin-top: var(--esp-2);
  padding-top: var(--esp-3);
  border-top: var(--filete);
  color: var(--tinta-700);
}

.certificado__url {
  overflow-wrap: anywhere;
  font-weight: 600;
  color: var(--tinta-900);
}

@media (min-width: 560px) {
  .certificado {
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
  }
}
</style>
