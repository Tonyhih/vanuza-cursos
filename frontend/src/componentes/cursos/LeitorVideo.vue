<script setup>
// Leitor do YouTube (ARCHITECTURE 4.6; DESIGN 6.6). Mostra primeiro a miniatura com um botão de
// reproduzir; o iframe (youtube-nocookie) só é criado quando a pessoa carrega no botão.
import { ref, watch } from 'vue';
import { Play } from 'lucide-vue-next';
import { incorporarYoutube, miniaturaYoutube } from '../../utilitarios/youtube.js';

const props = defineProps({
  idVideo: { type: String, required: true },
  /** Título acessível do iframe e do botão ("Vídeo da aula: …"). */
  titulo: { type: String, required: true },
  /** Começa logo a reproduzir (ex.: a pessoa escolheu a aula de amostra). */
  iniciar: { type: Boolean, default: false },
});

const ativo = ref(props.iniciar);
const miniaturaFalhou = ref(false);

// Outro vídeo no mesmo leitor: volta à miniatura, a não ser que tenha sido pedido para reproduzir.
watch(
  () => [props.idVideo, props.iniciar],
  () => {
    ativo.value = props.iniciar;
    miniaturaFalhou.value = false;
  },
);
</script>

<template>
  <div class="leitor">
    <iframe
      v-if="ativo"
      :key="idVideo"
      class="leitor__iframe"
      :src="incorporarYoutube(idVideo, { autoplay: true })"
      :title="titulo"
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowfullscreen
      referrerpolicy="strict-origin-when-cross-origin"
    />
    <button v-else type="button" class="leitor__fachada" @click="ativo = true">
      <img
        v-if="!miniaturaFalhou"
        :src="miniaturaYoutube(idVideo)"
        alt=""
        width="480"
        height="360"
        @error="miniaturaFalhou = true"
      />
      <span class="leitor__botao" aria-hidden="true">
        <Play :size="32" fill="currentColor" />
      </span>
      <span class="so-leitor-ecra">Reproduzir: {{ titulo }}</span>
    </button>
  </div>
</template>

<style scoped>
.leitor {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: var(--raio-l);
  background: var(--cafe-900);
}

.leitor__iframe,
.leitor__fachada {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
}

.leitor__fachada {
  display: grid;
  place-items: center;
  padding: 0;
  background: var(--cafe-900);
  cursor: pointer;
}

.leitor__fachada img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.85;
}

.leitor__botao {
  position: relative;
  display: grid;
  place-items: center;
  width: 72px;
  height: 72px;
  padding-left: 4px;
  border-radius: 50%;
  background: var(--gradiente-botao);
  color: var(--branco);
  box-shadow: var(--sombra-2);
  transition: transform var(--duracao-rapida) var(--curva-saida);
}

.leitor__fachada:hover .leitor__botao,
.leitor__fachada:focus-visible .leitor__botao {
  transform: scale(1.06);
}

.leitor__fachada:focus-visible {
  outline: 3px solid var(--ouro-300);
  outline-offset: -6px;
}

@media (max-width: 599px) {
  .leitor {
    border-radius: var(--raio-m);
  }
}
</style>
