/**
 * Convite para instalar a aplicação (PRD RF-59): discreto, só a partir da 2.ª visita, e
 * pode ser dispensado. No Android/Chrome usa o evento "beforeinstallprompt"; no iPhone e
 * no iPad (sem esse evento) explica como adicionar ao ecrã principal.
 */
import { computed, ref } from 'vue';

export const CHAVE_VISITAS = 'vanuza-cursos.visitas';
export const CHAVE_DISPENSADO = 'vanuza-cursos.instalar-dispensado';
const CHAVE_SESSAO = 'vanuza-cursos.visita-contada';

const visitas = ref(0);
const dispensado = ref(false);
const instalada = ref(false);
const pedidoInstalacao = ref(null);
const ios = ref(false);

function ler(armazenamento, chave) {
  try {
    return armazenamento.getItem(chave);
  } catch {
    return null;
  }
}

function escrever(armazenamento, chave, valor) {
  try {
    armazenamento.setItem(chave, valor);
  } catch {
    // Navegação privada ou armazenamento cheio: o convite apenas não fica lembrado.
  }
}

const emModoApp = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

const eIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Chamar uma vez ao arrancar (main.js), antes de o browser disparar o evento. */
export function iniciarInstalacao() {
  dispensado.value = ler(localStorage, CHAVE_DISPENSADO) !== null;
  instalada.value = emModoApp();
  ios.value = eIos();

  // Uma visita por sessão do browser (recarregar a página não conta).
  let total = Number(ler(localStorage, CHAVE_VISITAS)) || 0;
  if (!ler(sessionStorage, CHAVE_SESSAO)) {
    total += 1;
    escrever(localStorage, CHAVE_VISITAS, String(total));
    escrever(sessionStorage, CHAVE_SESSAO, '1');
  }
  visitas.value = total;

  window.addEventListener('beforeinstallprompt', (evento) => {
    // Sem a barra automática do browser: o convite aparece só a partir da 2.ª visita.
    evento.preventDefault();
    pedidoInstalacao.value = evento;
  });
  window.addEventListener('appinstalled', () => {
    instalada.value = true;
    pedidoInstalacao.value = null;
  });
}

export function useInstalacao() {
  const mostrar = computed(
    () =>
      visitas.value >= 2 &&
      !dispensado.value &&
      !instalada.value &&
      (pedidoInstalacao.value !== null || ios.value),
  );
  /** "botao": o browser instala; "ios": instruções para o Safari. */
  const modo = computed(() => (pedidoInstalacao.value ? 'botao' : 'ios'));

  async function instalar() {
    const pedido = pedidoInstalacao.value;
    if (!pedido) return;
    pedidoInstalacao.value = null;
    await pedido.prompt();
    const { outcome } = await pedido.userChoice;
    if (outcome === 'dismissed') dispensar();
  }

  function dispensar() {
    dispensado.value = true;
    escrever(localStorage, CHAVE_DISPENSADO, new Date().toISOString());
  }

  return { mostrar, modo, instalar, dispensar };
}
