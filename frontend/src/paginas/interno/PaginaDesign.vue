<script setup>
// Página interna, só em desenvolvimento (T1.4): mostra os tokens do DESIGN.md.
import { formatarKz } from '../../utilitarios/formatar.js';

const cores = [
  'creme-50',
  'creme-100',
  'creme-200',
  'branco',
  'ouro-300',
  'ouro-500',
  'ouro-600',
  'ouro-700',
  'ouro-900',
  'tinta-900',
  'tinta-700',
  'tinta-500',
  'tinta-400',
  'cafe-900',
  'bordo-700',
  'sucesso',
  'aviso',
  'erro',
  'whatsapp',
];
</script>

<template>
  <div class="contentor secao design">
    <h1>Sistema de design</h1>

    <section aria-labelledby="titulo-cores">
      <h2 id="titulo-cores">Cores</h2>
      <ul class="design__cores">
        <li v-for="cor in cores" :key="cor" class="design__cor">
          <span class="design__amostra" :style="{ background: `var(--${cor})` }" />
          <code>--{{ cor }}</code>
        </li>
      </ul>
    </section>

    <section aria-labelledby="titulo-tipos">
      <h2 id="titulo-tipos">Tipografia</h2>
      <p class="texto-display">A arte de se apresentar</p>
      <p class="texto-h1">Título de página (h1)</p>
      <p class="texto-h2">Título de secção (h2)</p>
      <p class="texto-h3">Título de cartão (h3)</p>
      <p class="texto-corpo-lg">Texto de introdução em Poppins.</p>
      <p>Texto normal com <a href="#">uma ligação</a>.</p>
      <p class="texto-pequeno texto-terciario">Texto pequeno, metadados.</p>
      <p class="texto-etiqueta">Etiqueta</p>
      <p class="texto-preco">{{ formatarKz(20000) }}</p>
    </section>
  </div>
</template>

<style scoped>
.design {
  display: grid;
  gap: var(--esp-12);
}

.design section {
  display: grid;
  gap: var(--esp-4);
}

.design__cores {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: var(--esp-4);
  padding: 0;
  list-style: none;
}

.design__cor {
  display: grid;
  gap: var(--esp-2);
  font-size: var(--tamanho-pequeno);
}

.design__amostra {
  display: block;
  height: 64px;
  border-radius: var(--raio-m);
  border: var(--filete);
}
</style>
