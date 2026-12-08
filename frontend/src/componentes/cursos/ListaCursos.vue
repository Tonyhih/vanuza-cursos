<script setup>
// Grelha de cursos do catálogo com os estados do DESIGN.md 8: esqueletos (e aviso de arranque a
// frio), erro, vazio e cartões. Usa o catálogo guardado enquanto a API responde.
import { computed, onMounted, watch } from 'vue';
import { GraduationCap } from 'lucide-vue-next';
import Botao from '../base/Botao.vue';
import Esqueleto from '../base/Esqueleto.vue';
import AvisoArranque from '../estados/AvisoArranque.vue';
import EstadoErro from '../estados/EstadoErro.vue';
import EstadoVazio from '../estados/EstadoVazio.vue';
import IconeRede from '../marca/IconeRede.vue';
import CartaoCurso from './CartaoCurso.vue';
import { useArranqueFrio } from '../../composables/useArranqueFrio.js';
import { useCatalogo } from '../../stores/catalogo.js';
import { useConfiguracoes } from '../../stores/configuracoes.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import { linkWhatsapp } from '../../utilitarios/whatsapp.js';

const props = defineProps({
  /** Máximo de cartões (a landing mostra 3); null mostra todos. */
  limite: { type: Number, default: null },
  /** Nível dos títulos dos cartões e do estado vazio. */
  nivel: { type: Number, default: 3 },
});

const catalogo = useCatalogo();
const configuracoes = useConfiguracoes();
const { estado: estadoApi, verificar } = useArranqueFrio();

const cursos = computed(() =>
  props.limite ? catalogo.cursos.slice(0, props.limite) : catalogo.cursos,
);
const semDados = computed(() => !catalogo.temDados);
// A API responde mas o catálogo falhou: erro com "Tentar de novo". Se a API não responde de
// todo, é o aviso de arranque que explica e permite tentar.
const mostrarErro = computed(
  () => semDados.value && catalogo.erro && estadoApi.value === 'disponivel',
);
const ligacaoWhatsapp = computed(() =>
  configuracoes.whatsapp
    ? linkWhatsapp(configuracoes.whatsapp, 'Olá! Gostava de saber quando há novos cursos.')
    : null,
);

onMounted(() => {
  // Sem dados guardados, o aviso de arranque só aparece se a API demorar (DESIGN 8.2).
  if (semDados.value) verificar();
  catalogo.carregar();
});

// A API acordou depois de o pedido do catálogo ter falhado: pede de novo.
watch(estadoApi, (estado) => {
  if (estado === 'disponivel' && catalogo.erro && !catalogo.temDados) catalogo.carregar();
});
</script>

<template>
  <div class="lista-cursos">
    <template v-if="semDados">
      <EstadoErro
        v-if="mostrarErro"
        titulo="Não foi possível carregar os cursos"
        :mensagem="mensagemErro(catalogo.erro)"
        :id-pedido="catalogo.erro?.idPedido ?? ''"
        @tentar="catalogo.carregar()"
      />
      <template v-else>
        <AvisoArranque class="lista-cursos__aviso" />
        <ul class="lista-cursos__grelha" aria-busy="true" aria-label="A carregar os cursos">
          <li v-for="n in limite ?? 3" :key="n">
            <Esqueleto forma="cartao" :linhas="2" />
          </li>
        </ul>
      </template>
    </template>

    <EstadoVazio
      v-else-if="!cursos.length"
      :icone="GraduationCap"
      :nivel="nivel"
      titulo="Novos cursos a caminho"
      texto="Estamos a preparar os primeiros cursos online. Fale connosco para saber as novidades."
    >
      <Botao v-if="ligacaoWhatsapp" variante="whatsapp" :href="ligacaoWhatsapp" nova-janela>
        <template #icone><IconeRede rede="whatsapp" /></template>
        Falar no WhatsApp
      </Botao>
    </EstadoVazio>

    <ul v-else class="lista-cursos__grelha">
      <li v-for="curso in cursos" :key="curso.id">
        <CartaoCurso :curso="curso" :nivel="nivel" />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.lista-cursos__aviso {
  margin-bottom: var(--esp-6);
}

.lista-cursos__grelha {
  display: grid;
  gap: var(--esp-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

@media (min-width: 600px) {
  .lista-cursos__grelha {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 900px) {
  .lista-cursos__grelha {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
