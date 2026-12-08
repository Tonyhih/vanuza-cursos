<script setup>
// Cartão de compra (DESIGN.md 12.3): preço e o botão conforme o estado. Sem sessão leva a entrar
// (com regresso a esta página); com sessão cria o pedido, ou mostra o pedido pendente ou o acesso.
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { CirclePlay, Clock, Hourglass, ShieldCheck } from 'lucide-vue-next';
import Botao from '../base/Botao.vue';
import IconeRede from '../marca/IconeRede.vue';
import { useConfiguracoes } from '../../stores/configuracoes.js';
import { useSessao } from '../../stores/sessao.js';
import { formatarDuracao, formatarKz } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import { gerarLinkWhatsapp } from '../../utilitarios/whatsapp.js';

const props = defineProps({
  curso: { type: Object, required: true },
  /** { temAcesso, pedidoPendente } de useInscricaoCurso (null sem sessão ou a carregar). */
  estado: { type: Object, default: null },
  aInscrever: { type: Boolean, default: false },
  erro: { type: Object, default: null },
  /** Versão compacta para a barra fixa no fundo do telemóvel. */
  compacto: { type: Boolean, default: false },
});
const emit = defineEmits(['inscrever']);

const route = useRoute();
const sessao = useSessao();
const configuracoes = useConfiguracoes();

const entrar = computed(() => ({ name: 'entrar', query: { regresso: route.fullPath } }));
const registar = computed(() => ({ name: 'registar', query: { regresso: route.fullPath } }));
const pendente = computed(() => props.estado?.pedidoPendente ?? null);
const whatsappPendente = computed(() =>
  pendente.value
    ? gerarLinkWhatsapp(configuracoes, {
        nome: sessao.utilizador?.nome ?? '',
        item: props.curso.titulo,
        valor: formatarKz(pendente.value.valorKz),
        referencia: pendente.value.referencia,
      })
    : null,
);
const pedidoPendente = computed(() =>
  pendente.value
    ? {
        name: 'pedido-criado',
        params: { slug: props.curso.slug },
        query: { referencia: pendente.value.referencia },
      }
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
      v-else-if="estado?.temAcesso"
      :para="{ name: 'aprender', params: { slug: curso.slug } }"
      :largura-total="!compacto"
    >
      Continuar curso
    </Botao>

    <div v-else-if="pendente" class="compra__pendente">
      <p class="compra__aviso">
        <Hourglass :size="18" aria-hidden="true" />
        <span>
          <strong>Pagamento em confirmação</strong>
          <span v-if="!compacto" class="texto-pequeno"> Referência {{ pendente.referencia }} </span>
        </span>
      </p>
      <Botao
        v-if="whatsappPendente"
        variante="whatsapp"
        :href="whatsappPendente"
        nova-janela
        :largura-total="!compacto"
      >
        <template #icone><IconeRede rede="whatsapp" /></template>
        {{ compacto ? 'WhatsApp' : 'Combinar no WhatsApp' }}
      </Botao>
      <RouterLink v-if="!compacto" :to="pedidoPendente" class="texto-pequeno compra__ver">
        Ver o pedido
      </RouterLink>
    </div>

    <Botao
      v-else
      :a-carregar="aInscrever"
      texto-a-carregar="A registar…"
      :largura-total="!compacto"
      @click="emit('inscrever')"
    >
      Inscrever-me
    </Botao>

    <p v-if="erro" class="texto-pequeno compra__erro" role="alert">{{ mensagemErro(erro) }}</p>

    <ul v-if="!compacto" class="compra__factos texto-pequeno">
      <li><CirclePlay :size="18" aria-hidden="true" /> {{ aulas }} em vídeo</li>
      <li v-if="curso.duracaoTotalMin">
        <Clock :size="18" aria-hidden="true" /> {{ formatarDuracao(curso.duracaoTotalMin) }} no
        total
      </li>
      <li>
        <ShieldCheck :size="18" aria-hidden="true" /> Pagamento combinado no WhatsApp; o acesso abre
        quando for confirmado.
      </li>
    </ul>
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

.compra__nota,
.compra__ver {
  margin: 0;
  text-align: center;
}

.compra__pendente {
  display: grid;
  gap: var(--esp-3);
}

.compra__aviso {
  display: flex;
  gap: var(--esp-2);
  align-items: flex-start;
  margin: 0;
  padding: var(--esp-3) var(--esp-4);
  border-radius: var(--raio-m);
  background: var(--aviso-fundo);
  color: var(--tinta-900);
}

.compra__aviso svg {
  flex: none;
  margin-top: 2px;
  color: var(--aviso);
}

.compra__aviso > span {
  display: grid;
}

.compra__erro {
  margin: 0;
  color: var(--erro);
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

.compra--compacto .compra__pendente {
  grid-template-columns: auto auto;
  align-items: center;
}

.compra--compacto .compra__aviso {
  padding: var(--esp-2) var(--esp-3);
  font-size: var(--tamanho-pequeno);
}

.compra--compacto .compra__erro {
  grid-column: 1 / -1;
}
</style>
