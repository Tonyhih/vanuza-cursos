<script setup>
// Verificação pública de um certificado (DESIGN 12.10, API.md 5): estado ("Certificado válido"
// em sucesso, "Revogado" em erro, "Não encontrado"), nome, curso, carga horária e data.
// Sem código no endereço, mostra só o formulário. O código normaliza-se antes de pedir à API.
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { SearchX, ShieldCheck, ShieldX } from 'lucide-vue-next';
import Botao from '../../componentes/base/Botao.vue';
import Campo from '../../componentes/base/Campo.vue';
import Esqueleto from '../../componentes/base/Esqueleto.vue';
import AvisoArranque from '../../componentes/estados/AvisoArranque.vue';
import EstadoErro from '../../componentes/estados/EstadoErro.vue';
import EstadoVazio from '../../componentes/estados/EstadoVazio.vue';
import { verificarCertificado } from '../../api/certificados.js';
import { useArranqueFrio } from '../../composables/useArranqueFrio.js';
import { useTitulo } from '../../composables/useTitulo.js';
import { normalizarCodigo } from '../../utilitarios/certificados.js';
import { formatarData, formatarDuracao } from '../../utilitarios/formatar.js';
import { mensagemErro } from '../../utilitarios/mensagensErro.js';

const route = useRoute();
const router = useRouter();
const { verificar } = useArranqueFrio();

/** @type {import('vue').Ref<'sem-codigo' | 'a-carregar' | 'pronto' | 'formato' | 'nao-existe' | 'erro'>} */
const estado = ref('sem-codigo');
const certificado = ref(null);
const erro = ref(null);
const textoCodigo = ref('');
const erroCodigo = ref('');

const pedido = computed(() => String(route.params.codigo ?? '').trim());
const revogado = computed(() => Boolean(certificado.value?.revogado));

useTitulo(() => {
  if (estado.value === 'pronto') {
    return revogado.value ? 'Certificado revogado' : 'Certificado válido';
  }
  if (estado.value === 'nao-existe') return 'Certificado não encontrado';
  return null;
});

async function carregar() {
  certificado.value = null;
  erro.value = null;
  if (!pedido.value) {
    estado.value = 'sem-codigo';
    return;
  }
  const codigo = normalizarCodigo(pedido.value);
  if (!codigo) {
    estado.value = 'formato';
    return;
  }
  // Endereço sempre com o código na forma canónica (ex.: escrito em minúsculas).
  if (codigo !== pedido.value) {
    router.replace({ name: 'certificado', params: { codigo } });
    return;
  }
  estado.value = 'a-carregar';
  verificar();
  try {
    certificado.value = await verificarCertificado(codigo);
    estado.value = 'pronto';
  } catch (falha) {
    erro.value = falha;
    if (falha?.estado === 404) estado.value = 'nao-existe';
    else if (falha?.estado === 400) estado.value = 'formato';
    else estado.value = 'erro';
  }
}

watch(pedido, carregar, { immediate: true });

function verificarOutro() {
  const codigo = normalizarCodigo(textoCodigo.value);
  if (!codigo) {
    erroCodigo.value = textoCodigo.value.trim()
      ? 'Use o formato VC-XXXX-XXXX (8 letras e números).'
      : 'Escreva o código do certificado.';
    return;
  }
  erroCodigo.value = '';
  textoCodigo.value = '';
  if (codigo === pedido.value) carregar();
  else router.push({ name: 'certificado', params: { codigo } });
}
</script>

<template>
  <section class="secao verificacao" aria-labelledby="titulo-pagina">
    <div class="contentor verificacao__contentor">
      <header class="verificacao__cabecalho">
        <p class="texto-etiqueta verificacao__tipo">Vanuza Cursos</p>
        <h1 id="titulo-pagina">Verificar certificado</h1>
        <p class="texto-secundario">
          Confirme se um certificado de conclusão foi emitido pela Vanuza Cursos e se continua
          válido.
        </p>
      </header>

      <div v-if="estado === 'a-carregar'" class="verificacao__esqueleto" aria-busy="true">
        <AvisoArranque />
        <Esqueleto forma="bloco" altura="240px" />
      </div>

      <article
        v-else-if="estado === 'pronto' && certificado"
        class="resultado"
        :class="revogado ? 'resultado--revogado' : 'resultado--valido'"
        aria-labelledby="titulo-resultado"
        aria-live="polite"
      >
        <div class="resultado__estado">
          <component
            :is="revogado ? ShieldX : ShieldCheck"
            class="resultado__icone"
            :size="32"
            :stroke-width="1.5"
            aria-hidden="true"
          />
          <div>
            <h2 id="titulo-resultado" class="resultado__titulo">
              {{ revogado ? 'Certificado revogado' : 'Certificado válido' }}
            </h2>
            <p class="resultado__explicacao">
              {{
                revogado
                  ? 'Este certificado foi revogado pela Vanuza Cursos e já não é válido.'
                  : 'Este certificado foi emitido pela Vanuza Cursos e é autêntico.'
              }}
            </p>
          </div>
        </div>
        <dl class="resultado__dados">
          <div>
            <dt>Nome</dt>
            <dd class="resultado__nome">{{ certificado.nomeAluno }}</dd>
          </div>
          <div>
            <dt>Curso</dt>
            <dd class="resultado__curso">{{ certificado.tituloCurso }}</dd>
          </div>
          <div v-if="certificado.cargaHorariaMin">
            <dt>Carga horária</dt>
            <dd>{{ formatarDuracao(certificado.cargaHorariaMin) }}</dd>
          </div>
          <div>
            <dt>Concluído em</dt>
            <dd>{{ formatarData(certificado.concluidoEm) }}</dd>
          </div>
          <div>
            <dt>Código</dt>
            <dd class="resultado__codigo">{{ certificado.codigo }}</dd>
          </div>
        </dl>
      </article>

      <EstadoVazio
        v-else-if="estado === 'nao-existe'"
        :icone="SearchX"
        :nivel="2"
        titulo="Certificado não encontrado"
        :texto="`Não existe nenhum certificado com o código ${pedido}. Confirme o código no PDF e tente de novo.`"
        class="verificacao__vazio"
      />

      <EstadoVazio
        v-else-if="estado === 'formato'"
        :icone="SearchX"
        :nivel="2"
        titulo="Código inválido"
        texto="O código do certificado tem o formato VC-XXXX-XXXX. Confirme-o no PDF e escreva-o abaixo."
        class="verificacao__vazio"
      />

      <EstadoErro
        v-else-if="estado === 'erro'"
        titulo="Não foi possível verificar o certificado"
        :mensagem="mensagemErro(erro)"
        :id-pedido="erro?.idPedido ?? ''"
        @tentar="carregar"
      />

      <form
        class="verificacao__formulario"
        novalidate
        aria-labelledby="titulo-formulario"
        @submit.prevent="verificarOutro"
      >
        <h2 id="titulo-formulario" class="verificacao__subtitulo">
          {{ estado === 'sem-codigo' ? 'Código do certificado' : 'Verificar outro código' }}
        </h2>
        <div class="verificacao__linha">
          <Campo
            v-model="textoCodigo"
            nome="codigo"
            rotulo="Código"
            placeholder="VC-XXXX-XXXX"
            ajuda="Está no canto inferior direito do PDF."
            autocomplete="off"
            :maxlength="20"
            :erro="erroCodigo"
            class="verificacao__campo"
          />
          <Botao tipo="submit">Verificar</Botao>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.verificacao__contentor {
  display: grid;
  gap: var(--esp-6);
  max-width: 44rem;
}

.verificacao__cabecalho {
  display: grid;
  gap: var(--esp-2);
}

.verificacao__cabecalho > * {
  margin: 0;
}

.verificacao__tipo {
  color: var(--ouro-700);
}

.verificacao__esqueleto {
  display: grid;
  gap: var(--esp-3);
}

.resultado {
  display: grid;
  overflow: hidden;
  border: var(--filete);
  border-radius: var(--raio-l);
  background: var(--branco);
  box-shadow: var(--sombra-1);
}

.resultado__estado {
  display: flex;
  align-items: flex-start;
  gap: var(--esp-3);
  padding: var(--esp-4) var(--esp-6);
}

.resultado--valido .resultado__estado {
  background: var(--sucesso-fundo);
}

.resultado--revogado .resultado__estado {
  background: var(--erro-fundo);
}

.resultado--valido .resultado__icone {
  color: var(--sucesso);
}

.resultado--revogado .resultado__icone {
  color: var(--erro);
}

.resultado__icone {
  flex: none;
}

.resultado__titulo {
  margin: 0;
  font-size: var(--tamanho-h3);
}

.resultado--valido .resultado__titulo {
  color: var(--sucesso);
}

.resultado--revogado .resultado__titulo {
  color: var(--erro);
}

.resultado__explicacao {
  margin: var(--esp-1) 0 0;
  color: var(--tinta-700);
}

.resultado__dados {
  display: grid;
  gap: var(--esp-4);
  margin: 0;
  padding: var(--esp-4) var(--esp-6) var(--esp-6);
}

.resultado__dados dt {
  font-size: var(--tamanho-etiqueta);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--tinta-500);
}

.resultado__dados dd {
  margin: var(--esp-1) 0 0;
  overflow-wrap: anywhere;
}

.resultado__nome {
  font-family: var(--fonte-titulos);
  font-size: var(--tamanho-h2);
  line-height: 1.15;
  color: var(--tinta-900);
}

.resultado__curso {
  font-weight: 600;
}

.resultado__codigo {
  font-weight: 600;
  letter-spacing: 0.06em;
}

.resultado--revogado .resultado__nome,
.resultado--revogado .resultado__curso {
  color: var(--tinta-500);
}

.verificacao__vazio {
  padding-block: var(--esp-4);
}

.verificacao__formulario {
  display: grid;
  gap: var(--esp-3);
  padding-top: var(--esp-6);
  border-top: var(--filete);
}

.verificacao__subtitulo {
  margin: 0;
  font-size: var(--tamanho-h3);
}

.verificacao__linha {
  display: grid;
  gap: var(--esp-3);
}

.verificacao__linha > :deep(.botao) {
  width: 100%;
}

@media (min-width: 560px) {
  .resultado__dados {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .resultado__dados > div:first-child,
  .resultado__dados > div:nth-child(2) {
    grid-column: 1 / -1;
  }

  .verificacao__linha > :deep(.botao) {
    justify-self: start;
    width: auto;
  }
}
</style>
