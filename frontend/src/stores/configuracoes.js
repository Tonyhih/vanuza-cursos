import { defineStore } from 'pinia';
import { ref } from 'vue';
import { obterConfiguracoes } from '../api/publico.js';

/** Última versão recebida, para mostrar logo ao abrir (a API pode estar a acordar). */
export const CHAVE_CONFIGURACOES = 'vanuza-cursos.configuracoes';

/** Antes de haver dados: sem contactos inventados (os componentes escondem o que falta). */
const PADRAO = {
  whatsapp: null,
  mensagemWhatsapp:
    'Olá! Fiz o pedido {referencia} ({item}, {valor}) na Vanuza Cursos. O meu nome é {nome}.',
  contactos: { telefones: [] },
  redes: {},
  sobre: { titulo: 'Sobre a formadora', texto: '' },
};

function lerGuardadas() {
  try {
    const guardadas = JSON.parse(localStorage.getItem(CHAVE_CONFIGURACOES) ?? 'null');
    return guardadas && typeof guardadas === 'object' ? guardadas : null;
  } catch {
    return null;
  }
}

/**
 * Configurações públicas do site (DATABASE.md 4.7; ARCHITECTURE 4.4): mostra de imediato a
 * última versão conhecida e atualiza-a com GET /api/publico/configuracoes
 * (stale-while-revalidate). Na primeira visita chegam também com o catalogo.json da build.
 */
export const useConfiguracoes = defineStore('configuracoes', () => {
  const inicial = { ...PADRAO, ...lerGuardadas() };
  const whatsapp = ref(inicial.whatsapp);
  const mensagemWhatsapp = ref(inicial.mensagemWhatsapp);
  const contactos = ref(inicial.contactos);
  const redes = ref(inicial.redes);
  const sobre = ref(inicial.sobre);
  /** Já chegaram dados da API nesta visita? */
  const atualizadas = ref(false);
  let pedidoEmCurso = null;

  /** Substitui pelos dados da API (públicos ou a parte pública dos da administração). */
  function aplicar(dados) {
    whatsapp.value = dados.whatsapp ?? null;
    mensagemWhatsapp.value = dados.mensagemWhatsapp ?? PADRAO.mensagemWhatsapp;
    contactos.value = dados.contactos ?? PADRAO.contactos;
    redes.value = dados.redes ?? {};
    sobre.value = dados.sobre ?? PADRAO.sobre;
    atualizadas.value = true;
    localStorage.setItem(
      CHAVE_CONFIGURACOES,
      JSON.stringify({
        whatsapp: whatsapp.value,
        mensagemWhatsapp: mensagemWhatsapp.value,
        contactos: contactos.value,
        redes: redes.value,
        sobre: sobre.value,
      }),
    );
  }

  /** Pede as configurações à API (uma vez de cada vez). Falhas mantêm o que já há. */
  function carregar() {
    pedidoEmCurso ??= obterConfiguracoes()
      .then(aplicar)
      .catch(() => {})
      .finally(() => {
        pedidoEmCurso = null;
      });
    return pedidoEmCurso;
  }

  return { whatsapp, mensagemWhatsapp, contactos, redes, sobre, atualizadas, aplicar, carregar };
});
