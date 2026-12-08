/** Formato do slug (DATABASE.md 4.2): minúsculas, números e hífenes simples, 3–80. */
export const REGEX_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Gera um slug a partir de um título: "Etiqueta à Mesa (Nível 1)" → "etiqueta-a-mesa-nivel-1".
 * @param {string} titulo
 * @returns {string}
 */
export function gerarSlug(titulo) {
  return String(titulo ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
}
