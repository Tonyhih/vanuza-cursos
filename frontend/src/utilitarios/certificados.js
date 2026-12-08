/** Certificados no site: códigos, endereços de verificação e descarga do PDF. */

/** "VC-XXXX-XXXX" em Crockford base32 (sem I, L, O, U), como na API. */
export const REGEX_CODIGO = /^VC-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/;

/**
 * Normaliza o que a pessoa escreveu (minúsculas, espaços, sem hífenes, "O" por "0"…).
 * @returns {string | null} o código, ou null se não puder ser um
 */
export function normalizarCodigo(texto) {
  const limpo = String(texto ?? '')
    .toUpperCase()
    .replace(/[\s-]/g, '');
  if (limpo.length > 20) return null;
  const corpo = (limpo.startsWith('VC') ? limpo.slice(2) : limpo)
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
  const codigo = `VC-${corpo.slice(0, 4)}-${corpo.slice(4)}`;
  return REGEX_CODIGO.test(codigo) ? codigo : null;
}

/**
 * Endereço público de verificação, para copiar ou partilhar.
 * @param {string} codigo
 * @param {import('vue-router').Router} router
 */
export function urlVerificacao(codigo, router) {
  const caminho = router.resolve({ name: 'certificado', params: { codigo } }).href;
  return new URL(caminho, window.location.origin).href;
}

/**
 * Guarda um Blob como ficheiro (download), sem sair da página.
 * @param {Blob} blob
 * @param {string} nome
 */
export function guardarFicheiro(blob, nome) {
  const url = URL.createObjectURL(blob);
  const ligacao = document.createElement('a');
  ligacao.href = url;
  ligacao.download = nome;
  ligacao.rel = 'noopener';
  document.body.append(ligacao);
  ligacao.click();
  ligacao.remove();
  // Dá tempo ao browser para começar a descarga antes de libertar o endereço.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Nome do ficheiro, igual ao da API: certificado-<slug>.pdf. */
export const nomePdf = (slug, codigo) => `certificado-${slug || String(codigo).toLowerCase()}.pdf`;
