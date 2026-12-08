<script setup>
// "Próximo workshop" (DESIGN.md 12.1, ponto 2): cartão largo inspirado no cartaz, com crachá de
// data grande, título, temas em duas colunas com filete, sessões, local e "Inscrever-me".
// O cartão do catálogo aparece logo; temas e sessões chegam com o detalhe.
import { computed, ref, watch } from 'vue';
import { CalendarDays, MapPin } from 'lucide-vue-next';
import Botao from '../../../componentes/base/Botao.vue';
import Esqueleto from '../../../componentes/base/Esqueleto.vue';
import EstadoVazio from '../../../componentes/estados/EstadoVazio.vue';
import ListaRedes from '../../../componentes/layout/ListaRedes.vue';
import CrachaData from '../../../componentes/marca/CrachaData.vue';
import CartaoSessao from '../../../componentes/workshops/CartaoSessao.vue';
import TemasWorkshop from '../../../componentes/workshops/TemasWorkshop.vue';
import { obterWorkshop } from '../../../api/publico.js';
import { useCatalogo } from '../../../stores/catalogo.js';
import { useConfiguracoes } from '../../../stores/configuracoes.js';
import { formatarData, formatarKz } from '../../../utilitarios/formatar.js';
import { temInscricoesAbertas } from '../../../utilitarios/workshops.js';

const catalogo = useCatalogo();
const configuracoes = useConfiguracoes();

const proximo = computed(() => catalogo.workshops[0] ?? null);
const outros = computed(() => Math.max(0, catalogo.workshops.length - 1));
const detalhe = ref(null);
const local = computed(() =>
  [proximo.value?.local?.nome, proximo.value?.local?.cidade].filter(Boolean).join(', '),
);

watch(
  () => proximo.value?.slug,
  async (slug) => {
    detalhe.value = null;
    if (!slug) return;
    try {
      detalhe.value = await obterWorkshop(slug);
    } catch {
      // Fica o cartão do catálogo, com o botão para a página do workshop.
    }
  },
  { immediate: true },
);
</script>

<template>
  <section id="workshops" class="workshop" aria-labelledby="titulo-workshop">
    <div class="contentor">
      <h2 id="titulo-workshop">Próximo workshop</h2>
      <hr class="filete-titulo" />

      <div v-if="!catalogo.temDados" class="workshop__conteudo" aria-busy="true">
        <Esqueleto forma="bloco" altura="220px" />
      </div>

      <EstadoVazio
        v-else-if="!proximo"
        class="workshop__conteudo"
        :icone="CalendarDays"
        :nivel="3"
        titulo="Sem workshops agendados"
        texto="Siga-nos nas redes sociais para saber das próximas datas."
      >
        <ListaRedes :redes="configuracoes.redes ?? {}" />
      </EstadoVazio>

      <article v-else class="workshop__cartao workshop__conteudo" aria-labelledby="nome-workshop">
        <div class="workshop__cabeca">
          <CrachaData :data="proximo.data" grande />
          <div class="workshop__textos">
            <p class="texto-etiqueta workshop__tipo">Workshop presencial</p>
            <h3 id="nome-workshop" class="workshop__titulo">{{ proximo.titulo }}</h3>
            <p class="texto-secundario workshop__resumo">{{ proximo.resumo }}</p>
            <ul class="workshop__factos texto-pequeno">
              <li>
                <CalendarDays :size="16" aria-hidden="true" />
                <span class="workshop__data-longa">{{ formatarData(proximo.data, 'longa') }}</span>
              </li>
              <li v-if="local">
                <MapPin :size="16" aria-hidden="true" />
                {{ local }}
              </li>
            </ul>
          </div>
        </div>

        <template v-if="detalhe">
          <TemasWorkshop v-if="detalhe.temas.length" :temas="detalhe.temas" :nivel="4" />
          <ul class="workshop__sessoes" aria-label="Sessões">
            <li v-for="sessao in detalhe.sessoes" :key="sessao.id">
              <CartaoSessao :sessao="sessao" />
            </li>
          </ul>
        </template>
        <p v-else-if="Number.isInteger(proximo.precoMinimoKz)" class="workshop__preco">
          <span class="texto-secundario">desde </span>
          <span class="texto-preco">{{ formatarKz(proximo.precoMinimoKz) }}</span>
        </p>

        <div class="workshop__acoes">
          <Botao
            v-if="!detalhe || temInscricoesAbertas(detalhe)"
            :para="{ name: 'workshop-inscrever', params: { slug: proximo.slug } }"
          >
            Inscrever-me
          </Botao>
          <Botao variante="secundario" :para="{ name: 'workshop', params: { slug: proximo.slug } }">
            Ver detalhes<span class="so-leitor-ecra">{{ ` do workshop ${proximo.titulo}` }}</span>
          </Botao>
          <RouterLink v-if="outros" :to="{ name: 'workshops' }" class="workshop__todos">
            {{ outros === 1 ? 'Mais 1 workshop agendado' : `Mais ${outros} workshops agendados` }}
          </RouterLink>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.workshop {
  padding-block: var(--esp-8) var(--espaco-secao);
  margin-top: -1px;
  background: var(--creme-100);
}

.workshop__conteudo {
  margin-top: var(--esp-8);
}

.workshop__cartao {
  display: grid;
  gap: var(--esp-8);
  padding: var(--esp-6);
  border: var(--filete-ouro);
  border-radius: var(--raio-l);
  background: var(--branco);
  box-shadow: var(--sombra-1);
}

.workshop__cabeca {
  display: grid;
  gap: var(--esp-6);
  align-items: center;
}

.workshop__textos {
  display: grid;
  gap: var(--esp-2);
}

.workshop__tipo,
.workshop__titulo,
.workshop__resumo {
  margin: 0;
}

.workshop__tipo {
  color: var(--ouro-700);
}

.workshop__titulo {
  font-family: var(--fonte-titulos);
  font-size: var(--tamanho-h1);
  line-height: 1.1;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  overflow-wrap: anywhere;
}

.workshop__factos {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-2) var(--esp-6);
  margin: var(--esp-2) 0 0;
  padding: 0;
  list-style: none;
  color: var(--tinta-700);
}

.workshop__factos li {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
}

.workshop__data-longa {
  display: inline-block;
}

.workshop__data-longa::first-letter {
  text-transform: uppercase;
}

.workshop__factos svg {
  flex: none;
  color: var(--ouro-700);
}

.workshop__sessoes {
  display: grid;
  gap: var(--esp-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.workshop__preco {
  margin: 0;
}

.workshop__acoes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--esp-3) var(--esp-4);
}

.workshop__todos {
  display: inline-flex;
  align-items: center;
  min-height: var(--alvo-minimo);
  font-weight: 600;
}

@media (min-width: 640px) {
  .workshop__cartao {
    padding: var(--esp-8);
  }

  .workshop__cabeca {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .workshop__sessoes {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
