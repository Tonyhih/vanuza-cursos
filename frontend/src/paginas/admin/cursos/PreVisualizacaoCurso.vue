<script setup>
// Separador "Pré-visualizar": o curso como o aluno o vai ver (a página pública chega em F6).
import { computed } from 'vue';
import { BookOpen, Clock, PlayCircle } from 'lucide-vue-next';
import Acordeao from '../../../componentes/base/Acordeao.vue';
import Etiqueta from '../../../componentes/base/Etiqueta.vue';
import AvisoEmLinha from '../../../componentes/base/AvisoEmLinha.vue';
import { formatarDuracao, formatarKz } from '../../../utilitarios/formatar.js';
import { paraInteiro } from '../../../utilitarios/validacaoAdmin.js';
import {
  esconderImagem,
  extrairIdYoutube,
  miniaturaYoutube,
} from '../../../utilitarios/youtube.js';

const props = defineProps({
  curso: { type: Object, required: true },
});

const preco = computed(() => {
  const valor = paraInteiro(props.curso.precoKz);
  return valor && valor > 0 ? formatarKz(valor) : 'Preço por definir';
});

const capa = computed(() => {
  if (props.curso.imagemCapaUrl?.startsWith('https://')) return props.curso.imagemCapaUrl;
  const id = extrairIdYoutube(props.curso.idVideoApresentacao);
  return id ? miniaturaYoutube(id) : null;
});

const aulas = computed(() => props.curso.modulos.flatMap((modulo) => modulo.aulas));
const duracaoTotal = computed(() =>
  aulas.value.reduce((soma, aula) => soma + (paraInteiro(aula.duracaoMin) ?? 0), 0),
);
const aprendizagens = computed(() => props.curso.aprendizagens.filter((item) => item.trim()));
const paragrafos = computed(() =>
  props.curso.descricao
    .split(/\n\s*\n/)
    .map((paragrafo) => paragrafo.trim())
    .filter(Boolean),
);
</script>

<template>
  <div class="previa">
    <AvisoEmLinha tipo="info">
      Pré-visualização com os dados escritos (mesmo os ainda não guardados).
    </AvisoEmLinha>

    <article class="previa__curso">
      <div class="previa__capa">
        <img v-if="capa" :src="capa" alt="" @error="esconderImagem" />
        <BookOpen v-else :size="48" :stroke-width="1.25" aria-hidden="true" />
      </div>
      <div class="previa__cabecalho">
        <p class="texto-etiqueta previa__sobretitulo">Curso online</p>
        <h2 class="previa__titulo">{{ curso.titulo || 'Título do curso' }}</h2>
        <p class="texto-secundario">{{ curso.resumo || 'Resumo do curso.' }}</p>
        <p class="previa__factos">
          <span
            ><PlayCircle :size="18" aria-hidden="true" /> {{ aulas.length }}
            {{ aulas.length === 1 ? 'aula' : 'aulas' }}</span
          >
          <span><Clock :size="18" aria-hidden="true" /> {{ formatarDuracao(duracaoTotal) }}</span>
        </p>
        <p class="texto-preco">{{ preco }}</p>
      </div>

      <section v-if="aprendizagens.length" class="previa__bloco">
        <h3>O que vai aprender</h3>
        <ul class="previa__lista">
          <li v-for="item in aprendizagens" :key="item">{{ item }}</li>
        </ul>
      </section>

      <section v-if="paragrafos.length" class="previa__bloco">
        <h3>Sobre o curso</h3>
        <p v-for="(paragrafo, i) in paragrafos" :key="i" class="largura-leitura">{{ paragrafo }}</p>
        <p v-if="curso.publicoAlvo" class="texto-secundario">
          <strong>Para quem é:</strong> {{ curso.publicoAlvo }}
        </p>
      </section>

      <section class="previa__bloco">
        <h3>Programa</h3>
        <p v-if="!curso.modulos.length" class="texto-terciario">Ainda sem módulos.</p>
        <Acordeao
          v-for="(modulo, m) in curso.modulos"
          :key="modulo.chave"
          :titulo="`${m + 1}. ${modulo.titulo || 'Módulo sem título'}`"
          :aberto="m === 0"
        >
          <ol class="previa__aulas">
            <li v-for="aula in modulo.aulas" :key="aula.chave" class="previa__aula">
              <span>{{ aula.titulo || 'Aula sem título' }}</span>
              <Etiqueta v-if="aula.gratuita" estado="amostra" />
              <span class="texto-terciario previa__duracao">
                {{
                  paraInteiro(aula.duracaoMin) ? formatarDuracao(paraInteiro(aula.duracaoMin)) : ''
                }}
              </span>
            </li>
          </ol>
        </Acordeao>
      </section>
    </article>
  </div>
</template>

<style scoped>
.previa {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-6);
}

.previa__curso {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--esp-6);
  padding: var(--esp-6);
  background: var(--branco);
  border: var(--filete);
  border-radius: var(--raio-l);
}

.previa__capa {
  display: grid;
  place-items: center;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: var(--raio-m);
  background: var(--creme-100);
  color: var(--ouro-600);
}

.previa__capa img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.previa__cabecalho {
  display: grid;
  gap: var(--esp-2);
}

.previa__sobretitulo {
  color: var(--ouro-700);
}

.previa__titulo {
  font-size: var(--tamanho-h1);
}

.previa__factos {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-4);
  color: var(--tinta-700);
}

.previa__factos span {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-1);
}

.previa__bloco {
  display: grid;
  gap: var(--esp-3);
}

.previa__lista {
  display: grid;
  gap: var(--esp-2);
  padding-left: var(--esp-6);
}

.previa__aulas {
  display: grid;
  gap: var(--esp-2);
  padding-left: var(--esp-6);
}

.previa__aula {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--esp-2);
}

.previa__duracao {
  margin-left: auto;
  font-size: var(--tamanho-pequeno);
}

@media (min-width: 900px) {
  .previa__curso {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }

  .previa__bloco {
    grid-column: 1 / -1;
  }
}
</style>
