/**
 * Registo do service worker e aviso de nova versão (PRD RF-57 e RF-60; ARCHITECTURE 4.5).
 * Com registerType "prompt", a versão nova só entra quando a pessoa carrega em "Atualizar",
 * para não recarregar a página a meio de um formulário.
 */
import { ref } from 'vue';

/** Há uma versão nova à espera. */
export const novaVersao = ref(false);

let aplicarAtualizacao = null;

/** Procura uma versão nova de hora a hora (a aplicação pode ficar aberta dias). */
const INTERVALO_VERIFICACAO_MS = 60 * 60 * 1000;

/**
 * Regista o service worker (só na build). `registar` substitui o módulo virtual nos testes.
 * @param {{ registar?: (opcoes: object) => (recarregar?: boolean) => Promise<void> }} [opcoes]
 */
export async function registarServiceWorker({ registar } = {}) {
  let registarSW = registar;
  if (!registarSW) {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    ({ registerSW: registarSW } = await import('virtual:pwa-register'));
  }
  aplicarAtualizacao = registarSW({
    onNeedRefresh() {
      novaVersao.value = true;
    },
    onRegisteredSW(_url, registo) {
      if (registo) setInterval(() => registo.update().catch(() => {}), INTERVALO_VERIFICACAO_MS);
    },
  });
}

/** Ativa a versão nova e recarrega a página. */
export async function atualizar() {
  novaVersao.value = false;
  await aplicarAtualizacao?.(true);
}

/** Esconde o aviso até à próxima visita. */
export function adiarAtualizacao() {
  novaVersao.value = false;
}
