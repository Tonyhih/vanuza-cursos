/**
 * Página para onde voltar depois de entrar (DESIGN.md 12.7). Só caminhos internos:
 * "/conta/perfil" sim; "//site.com", "https://site.com" ou "/\\site.com" não (redirecionamento aberto).
 * @param {unknown} valor
 * @returns {string | null}
 */
export function regressoSeguro(valor) {
  if (typeof valor !== 'string') return null;
  if (!valor.startsWith('/') || valor.startsWith('//') || valor.startsWith('/\\')) return null;
  return valor;
}
