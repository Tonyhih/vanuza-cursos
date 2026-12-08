<script setup>
// Admin › Configurações (DESIGN 12.11): grupos com "Guardar" próprio. A API substitui o
// documento inteiro, por isso cada grupo envia os seus campos sobre a última versão gravada.
import { computed, onMounted, ref } from 'vue';
import Botao from '../../componentes/base/Botao.vue';
import Campo from '../../componentes/base/Campo.vue';
import Cartao from '../../componentes/base/Cartao.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import ResumoErros from '../../componentes/base/ResumoErros.vue';
import CabecalhoPagina from '../../componentes/layout/CabecalhoPagina.vue';
import { useFormulario } from '../../composables/useFormulario.js';
import { useConfiguracoes } from '../../stores/configuracoes.js';
import { useNotificacoes } from '../../stores/notificacoes.js';
import { guardarConfiguracoes, obterConfiguracoesAdmin } from '../../api/admin.js';
import { formatarTelefone } from '../../utilitarios/formatar.js';
import { normalizarTelefone } from '../../utilitarios/validacao.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';
import * as regras from '../../utilitarios/validacaoAdmin.js';
import { preencherMensagem } from '../../utilitarios/whatsapp.js';

const configuracoes = useConfiguracoes();
const notificacoes = useNotificacoes();

const estado = ref('a-carregar'); // a-carregar | pronto | erro
const erroCarregar = ref('');
const conflito = ref(false);
/** Última versão gravada (resposta da API). */
const guardado = ref(null);

const semVazio = (valor) => (String(valor ?? '').trim() ? String(valor).trim() : undefined);
const telefoneOuNada = (valor) => (semVazio(valor) ? normalizarTelefone(valor) : undefined);

/** Corpo do PUT a partir da última versão gravada. */
function corpoGuardado() {
  const { whatsapp, mensagemWhatsapp, contactos, redes, sobre, certificado } = guardado.value;
  return {
    whatsapp: whatsapp ?? undefined,
    mensagemWhatsapp,
    contactos,
    redes,
    sobre,
    certificado,
  };
}

/**
 * Um grupo do formulário: os seus campos, como se leem da API e como se gravam.
 * @param {object} definicao
 */
function grupo({
  titulo,
  descricao,
  campos,
  regras: regrasGrupo,
  rotulos,
  deApi,
  paraApi,
  campoApi,
}) {
  const formulario = useFormulario(
    Object.fromEntries(campos.map((campo) => [campo, ''])),
    regrasGrupo,
    { rotulos, campoApi },
  );

  function preencher() {
    Object.assign(formulario.valores, deApi(guardado.value));
    for (const campo of campos) formulario.erros[campo] = '';
  }

  function guardar() {
    formulario.submeter(
      async () => {
        const novo = await guardarConfiguracoes({
          ...corpoGuardado(),
          ...paraApi(formulario.valores),
          versao: guardado.value.versao,
        });
        guardado.value = novo;
        configuracoes.aplicar(novo);
        preencher();
        notificacoes.mostrar(`${titulo}: alterações guardadas.`);
      },
      {
        aoErro(erro) {
          if (erro?.codigo !== 'VERSAO_DESATUALIZADA') return false;
          conflito.value = true;
          return true;
        },
      },
    );
  }

  return { titulo, descricao, campos, rotulos, formulario, preencher, guardar };
}

const contactos = grupo({
  titulo: 'Contactos e WhatsApp',
  descricao:
    'O número de WhatsApp recebe os pedidos. Sem ele, os botões de compra ficam escondidos.',
  campos: ['whatsapp', 'mensagemWhatsapp', 'telefone1', 'telefone2', 'telefone3', 'email'],
  regras: {
    whatsapp: regras.telefoneOpcional,
    mensagemWhatsapp: regras.mensagemWhatsapp,
    telefone1: regras.telefoneOpcional,
    telefone2: regras.telefoneOpcional,
    telefone3: regras.telefoneOpcional,
    email: regras.emailOpcional,
  },
  rotulos: {
    whatsapp: 'WhatsApp',
    mensagemWhatsapp: 'Mensagem do pedido',
    telefone1: 'Telefone 1',
    telefone2: 'Telefone 2',
    telefone3: 'Telefone 3',
    email: 'E-mail',
  },
  deApi: (dados) => {
    const telefones = dados.contactos?.telefones ?? [];
    return {
      whatsapp: dados.whatsapp ? formatarTelefone(dados.whatsapp) : '',
      mensagemWhatsapp: dados.mensagemWhatsapp ?? '',
      telefone1: formatarTelefone(telefones[0] ?? ''),
      telefone2: formatarTelefone(telefones[1] ?? ''),
      telefone3: formatarTelefone(telefones[2] ?? ''),
      email: dados.contactos?.email ?? '',
    };
  },
  paraApi: (valores) => ({
    whatsapp: telefoneOuNada(valores.whatsapp),
    mensagemWhatsapp: valores.mensagemWhatsapp.trim(),
    contactos: {
      telefones: [valores.telefone1, valores.telefone2, valores.telefone3]
        .map(telefoneOuNada)
        .filter(Boolean),
      email: semVazio(valores.email),
    },
  }),
  campoApi: (campo) => {
    const telefone = /^contactos\.telefones\.(\d)$/.exec(campo);
    if (telefone) return `telefone${Number(telefone[1]) + 1}`;
    return campo === 'contactos.email' ? 'email' : campo;
  },
});

const REDES = {
  facebook: 'facebook.com',
  instagram: 'instagram.com',
  tiktok: 'tiktok.com',
  youtube: 'youtube.com',
};
const redes = grupo({
  titulo: 'Redes sociais',
  descricao:
    'Endereços das páginas, a começar por https://. Uma rede sem endereço não aparece no site.',
  campos: Object.keys(REDES),
  regras: Object.fromEntries(
    Object.entries(REDES).map(([rede, dominio]) => [rede, regras.urlRede(dominio)]),
  ),
  rotulos: { facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' },
  deApi: (dados) =>
    Object.fromEntries(Object.keys(REDES).map((rede) => [rede, dados.redes?.[rede] ?? ''])),
  paraApi: (valores) => ({
    redes: Object.fromEntries(Object.keys(REDES).map((rede) => [rede, semVazio(valores[rede])])),
  }),
  campoApi: (campo) => campo.replace(/^redes\./, ''),
});

const sobre = grupo({
  titulo: 'Sobre a formadora',
  descricao: 'Texto e fotografia da secção "Sobre" da página inicial.',
  campos: ['sobreTitulo', 'sobreTexto', 'sobreFotoUrl'],
  regras: {
    sobreTitulo: regras.texto({ max: 120 }),
    sobreTexto: regras.texto({ max: 3000 }),
    sobreFotoUrl: regras.urlHttps,
  },
  rotulos: { sobreTitulo: 'Título', sobreTexto: 'Texto', sobreFotoUrl: 'Fotografia' },
  deApi: (dados) => ({
    sobreTitulo: dados.sobre?.titulo ?? '',
    sobreTexto: dados.sobre?.texto ?? '',
    sobreFotoUrl: dados.sobre?.fotoUrl ?? '',
  }),
  paraApi: (valores) => ({
    sobre: {
      titulo: semVazio(valores.sobreTitulo),
      texto: semVazio(valores.sobreTexto),
      fotoUrl: semVazio(valores.sobreFotoUrl),
    },
  }),
  campoApi: (campo) =>
    ({
      'sobre.titulo': 'sobreTitulo',
      'sobre.texto': 'sobreTexto',
      'sobre.fotoUrl': 'sobreFotoUrl',
    })[campo] ?? campo,
});

const certificado = grupo({
  titulo: 'Certificados',
  descricao: 'Aparecem no certificado em PDF que os alunos recebem ao concluir um curso.',
  campos: ['nomeFormadora', 'cargo', 'textoCertificado'],
  regras: {
    nomeFormadora: regras.texto({ max: 80 }),
    cargo: regras.texto({ max: 80 }),
    textoCertificado: regras.texto({ max: 300 }),
  },
  rotulos: { nomeFormadora: 'Nome da formadora', cargo: 'Cargo', textoCertificado: 'Texto' },
  deApi: (dados) => ({
    nomeFormadora: dados.certificado?.nomeFormadora ?? '',
    cargo: dados.certificado?.cargo ?? '',
    textoCertificado: dados.certificado?.texto ?? '',
  }),
  paraApi: (valores) => ({
    certificado: {
      nomeFormadora: semVazio(valores.nomeFormadora),
      cargo: semVazio(valores.cargo),
      texto: semVazio(valores.textoCertificado),
    },
  }),
  campoApi: (campo) =>
    ({
      'certificado.nomeFormadora': 'nomeFormadora',
      'certificado.cargo': 'cargo',
      'certificado.texto': 'textoCertificado',
    })[campo] ?? campo,
});

const grupos = [contactos, redes, sobre, certificado];

/** Exemplo da mensagem com valores fictícios. */
const exemploMensagem = computed(() =>
  preencherMensagem(contactos.formulario.valores.mensagemWhatsapp, {
    nome: 'Maria Domingos',
    item: 'Etiqueta à Mesa',
    valor: '25.000 Kz',
    referencia: 'CUR-7K3M9P',
  }),
);

async function carregar() {
  estado.value = 'a-carregar';
  conflito.value = false;
  try {
    guardado.value = await obterConfiguracoesAdmin();
    grupos.forEach((g) => g.preencher());
    estado.value = 'pronto';
  } catch (erro) {
    erroCarregar.value = mensagemErro(erro);
    estado.value = 'erro';
  }
}

onMounted(carregar);

/** Campos de texto longo e o seu tamanho máximo. */
const MULTILINHA = { mensagemWhatsapp: 500, sobreTexto: 3000, textoCertificado: 300 };
const TIPOS = {
  whatsapp: 'tel',
  telefone1: 'tel',
  telefone2: 'tel',
  telefone3: 'tel',
  email: 'email',
  facebook: 'url',
  instagram: 'url',
  tiktok: 'url',
  youtube: 'url',
  sobreFotoUrl: 'url',
};
const AJUDAS = {
  mensagemWhatsapp: 'Marcadores: {nome}, {item}, {valor} e {referencia} (obrigatório).',
  sobreFotoUrl: 'Endereço https:// de uma fotografia já publicada (ex.: no site ou nas redes).',
};
</script>

<template>
  <div class="configuracoes">
    <CabecalhoPagina
      titulo="Configurações"
      subtitulo="Contactos, redes sociais e textos que aparecem no site."
    />

    <div v-if="estado === 'a-carregar'" class="configuracoes__grupos" aria-busy="true">
      <Esqueleto v-for="n in 3" :key="n" forma="bloco" altura="220px" />
    </div>

    <AvisoEmLinha
      v-else-if="estado === 'erro'"
      tipo="erro"
      titulo="Não foi possível carregar as configurações"
    >
      <p>{{ erroCarregar }}</p>
      <Botao variante="secundario" class="configuracoes__tentar" @click="carregar"
        >Tentar de novo</Botao
      >
    </AvisoEmLinha>

    <div v-else class="configuracoes__grupos">
      <AvisoEmLinha
        v-if="conflito"
        tipo="aviso"
        titulo="As configurações foram alteradas entretanto"
      >
        <p>
          Outra janela ou outra pessoa gravou alterações. Recarregue para ver a versão mais recente
          (o que escreveu aqui e não guardou perde-se).
        </p>
        <Botao variante="secundario" class="configuracoes__tentar" @click="carregar"
          >Recarregar</Botao
        >
      </AvisoEmLinha>

      <Cartao v-for="g in grupos" :key="g.titulo" como="section" class="configuracoes__grupo">
        <h2 class="configuracoes__titulo">{{ g.titulo }}</h2>
        <p class="texto-secundario">{{ g.descricao }}</p>
        <form class="configuracoes__formulario" novalidate @submit.prevent="g.guardar">
          <ResumoErros
            v-if="g.formulario.mostrarResumo.value"
            :ref="(componente) => (g.formulario.resumo.value = componente)"
            :erros="g.formulario.listaErros.value"
          />
          <AvisoEmLinha v-if="g.formulario.erroGeral.value" tipo="erro">
            {{ g.formulario.erroGeral.value }}
          </AvisoEmLinha>
          <Campo
            v-for="campo in g.campos"
            :key="campo"
            v-model="g.formulario.valores[campo]"
            :nome="campo"
            :rotulo="g.rotulos[campo]"
            :tipo="TIPOS[campo] ?? 'text'"
            :multilinha="campo in MULTILINHA"
            :maxlength="MULTILINHA[campo]"
            :linhas="campo === 'sobreTexto' ? 8 : 4"
            :ajuda="AJUDAS[campo] ?? ''"
            :opcional="campo !== 'mensagemWhatsapp'"
            :erro="g.formulario.erros[campo]"
            @blur="g.formulario.aoSair(campo)"
          />
          <p v-if="g === contactos && exemploMensagem" class="configuracoes__exemplo">
            <span class="configuracoes__exemplo-rotulo">Exemplo:</span> {{ exemploMensagem }}
          </p>
          <Botao
            tipo="submit"
            class="configuracoes__botao"
            :a-carregar="g.formulario.aEnviar.value"
            texto-a-carregar="A guardar…"
          >
            Guardar
          </Botao>
        </form>
      </Cartao>
    </div>
  </div>
</template>

<style scoped>
.configuracoes {
  max-width: 760px;
}

.configuracoes__grupos {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-6);
}

.configuracoes__grupo {
  display: grid;
  gap: var(--esp-3);
  padding: var(--esp-6);
}

.configuracoes__titulo {
  font-size: 1.5rem;
}

.configuracoes__formulario {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-4);
  margin-top: var(--esp-2);
}

.configuracoes__exemplo {
  padding: var(--esp-3) var(--esp-4);
  border-radius: var(--raio-m);
  background: var(--creme-100);
  font-size: var(--tamanho-pequeno);
  color: var(--tinta-700);
}

.configuracoes__exemplo-rotulo {
  font-weight: 600;
}

.configuracoes__botao,
.configuracoes__tentar {
  justify-self: start;
  margin-top: var(--esp-2);
}
</style>
