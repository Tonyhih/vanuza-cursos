<script setup>
// Cartão de compra (DESIGN.md 12.3): preço e "Inscrever-me". Sem sessão leva a entrar (com
// regresso a esta página). Com sessão, até haver pedidos (F7), a inscrição combina-se no WhatsApp.
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { CirclePlay, Clock, ShieldCheck } from 'lucide-vue-next';
import Botao from '../base/Botao.vue';
import IconeRede from '../marca/IconeRede.vue';
import { useConfiguracoes } from '../../stores/configuracoes.js';
import { useSessao } from '../../stores/sessao.js';
import { formatarDuracao, formatarKz } from '../../utilitarios/formatar.js';
import { linkWhatsapp } from '../../utilitarios/whatsapp.js';

const props = defineProps({
  curso: { type: Object, required: true },
  /** Versão compacta para a barra fixa no fundo do telemóvel. */
  compacto: { type: Boolean, default: false },
});

const route = useRoute();
const sessao = useSessao();
const configuracoes = useConfiguracoes();

const entrar = computed(() => ({ name: 'entrar', query: { regresso: route.fullPath } }));
const registar = computed(() => ({ name: 'registar', query: { regresso: route.fullPath } }));
const whatsapp = computed(() =>
  configuracoes.whatsapp
    ? linkWhatsapp(
        configuracoes.whatsapp,
        `Olá! Quero inscrever-me no curso "${props.curso.titulo}" (${formatarKz(props.curso.precoKz)}).`,
      )
    : null,
);
const aulas = computed(() =>
  props.curso.totalAulas === 1 ? '1 aula' : `${props.curso.totalAulas} aulas`,
);
</script>

<template>
  <div class="compra" :class="{ 'compra--compacto': compacto }">
    <p class="compra__preco">
      <span class="so-leitor-ecra">Preço:</span>
      <span class="texto-preco">{{ formatarKz(curso.precoKz) }}</span>
    </p>

    <template v-if="!sessao.autenticado">
      <Botao :para="entrar" :largura-total="!compacto">Inscrever-me</Botao>
      <p v-if="!compacto" class="texto-pequeno compra__nota">
        Ainda não tem conta? <RouterLink :to="registar">Criar conta</RouterLink>
      </p>
    </template>
    <Botao
      v-else-if="whatsapp"
      variante="whatsapp"
      :href="whatsapp"
      nova-janela
      :largura-total="!compacto"
    >
      <template #icone><IconeRede rede="whatsapp" /></template>
      Inscrever-me
    </Botao>
    <Botao v-else desativado :largura-total="!compacto">Inscrições em breve</Botao>

    <template v-if="!compacto">
      <ul class="compra__factos texto-pequeno">
        <li><CirclePlay :size="18" aria-hidden="true" /> {{ aulas }} em vídeo</li>
        <li v-if="curso.duracaoTotalMin">
          <Clock :size="18" aria-hidden="true" /> {{ formatarDuracao(curso.duracaoTotalMin) }} no
          total
        </li>
        <li>
          <ShieldCheck :size="18" aria-hidden="true" /> Pagamento combinado no WhatsApp; o acesso
          abre quando for confirmado.
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
.compra {
  display: grid;
  gap: var(--esp-4);
}

.compra__preco {
  margin: 0;
}

.compra__nota {
  margin: 0;
  text-align: center;
}

.compra__factos {
  display: grid;
  gap: var(--esp-3);
  margin: var(--esp-2) 0 0;
  padding: var(--esp-4) 0 0;
  border-top: var(--filete);
  list-style: none;
  color: var(--tinta-700);
}

.compra__factos li {
  display: flex;
  gap: var(--esp-2);
  align-items: flex-start;
}

.compra__factos svg {
  flex: none;
  margin-top: 2px;
  color: var(--ouro-700);
}

.compra--compacto {
  grid-template-columns: 1fr auto;
  align-items: center;
}
</style>
