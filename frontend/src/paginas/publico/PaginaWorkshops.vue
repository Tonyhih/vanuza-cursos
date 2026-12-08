<script setup>
// Workshops (DESIGN.md 12.5): os próximos (do catálogo, com a última versão guardada enquanto a API
// responde) e, por baixo, os que já aconteceram.
import { computed, onMounted, ref, watch } from 'vue';
import { CalendarDays } from 'lucide-vue-next';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import AvisoArranque from '../../componentes/estados/AvisoArranque.vue';
import EstadoErro from '../../componentes/estados/EstadoErro.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import ListaRedes from '../../componentes/layout/ListaRedes.vue';
import CartaoWorkshop from '../../componentes/workshops/CartaoWorkshop.vue';
import { listarWorkshops } from '../../api/publico.js';
import { useArranqueFrio } from '../../composables/useArranqueFrio.js';
import { useCatalogo } from '../../stores/catalogo.js';
import { useConfiguracoes } from '../../stores/configuracoes.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';

const catalogo = useCatalogo();
const configuracoes = useConfiguracoes();
const { estado: estadoApi, verificar } = useArranqueFrio();

const passados = ref([]);
const semDados = computed(() => !catalogo.temDados);
const mostrarErro = computed(
  () => semDados.value && catalogo.erro && estadoApi.value === 'disponivel',
);

async function carregarPassados() {
  try {
    passados.value = await listarWorkshops('passados');
  } catch {
    // Secção secundária: sem ela, a página continua útil.
    passados.value = [];
  }
}

onMounted(() => {
  if (semDados.value) verificar();
  catalogo.carregar();
  carregarPassados();
});

watch(estadoApi, (estado) => {
  if (estado === 'disponivel' && catalogo.erro && !catalogo.temDados) catalogo.carregar();
});
</script>

<template>
  <section class="secao">
    <div class="contentor">
      <h1>Workshops</h1>
      <hr class="filete-titulo" />
      <p class="texto-corpo-lg texto-secundario workshops__frase">
        Encontros presenciais para praticar com acompanhamento, em sessões para crianças e para
        adultos. Os lugares são limitados.
      </p>

      <template v-if="semDados">
        <EstadoErro
          v-if="mostrarErro"
          titulo="Não foi possível carregar os workshops"
          :mensagem="mensagemErro(catalogo.erro)"
          :id-pedido="catalogo.erro?.idPedido ?? ''"
          @tentar="catalogo.carregar()"
        />
        <template v-else>
          <AvisoArranque class="workshops__aviso" />
          <ul class="workshops__grelha" aria-busy="true" aria-label="A carregar os workshops">
            <li v-for="n in 2" :key="n"><Esqueleto forma="cartao" :linhas="2" /></li>
          </ul>
        </template>
      </template>

      <EstadoVazio
        v-else-if="!catalogo.workshops.length"
        :icone="CalendarDays"
        :nivel="2"
        titulo="Sem workshops agendados"
        texto="Siga-nos nas redes sociais para saber das próximas datas."
      >
        <ListaRedes :redes="configuracoes.redes ?? {}" />
      </EstadoVazio>

      <ul v-else class="workshops__grelha">
        <li v-for="workshop in catalogo.workshops" :key="workshop.id">
          <CartaoWorkshop :workshop="workshop" :nivel="2" />
        </li>
      </ul>
    </div>
  </section>

  <section
    v-if="passados.length"
    class="secao workshops__passados"
    aria-labelledby="titulo-passados"
  >
    <div class="contentor">
      <h2 id="titulo-passados">Workshops anteriores</h2>
      <hr class="filete-titulo" />
      <ul class="workshops__grelha workshops__grelha--passados">
        <li v-for="workshop in passados" :key="workshop.id">
          <CartaoWorkshop :workshop="workshop" />
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.workshops__frase {
  max-width: var(--largura-leitura);
  margin: var(--esp-4) 0 var(--esp-8);
}

.workshops__aviso {
  margin-bottom: var(--esp-6);
}

.workshops__grelha {
  display: grid;
  gap: var(--esp-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.workshops__grelha--passados {
  margin-top: var(--esp-8);
}

.workshops__passados {
  background: var(--creme-100);
}

@media (min-width: 600px) {
  .workshops__grelha {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 900px) {
  .workshops__grelha {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
