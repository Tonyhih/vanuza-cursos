/** Pesquisa de texto sem distinguir maiúsculas nem acentos (DATABASE.md 5, Q3). */

const VARIANTES = {
  a: 'aàáâãä',
  e: 'eèéêë',
  i: 'iìíîï',
  o: 'oòóôõö',
  u: 'uùúûü',
  c: 'cç',
  n: 'nñ',
};

/**
 * Expressão regular que encontra o texto em qualquer posição, com ou sem acentos.
 * Os caracteres especiais são escapados: o texto da pessoa nunca é tratado como expressão.
 * @param {string} texto
 */
export function regexSemAcentos(texto) {
  const base = texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().slice(0, 80);
  let padrao = '';
  for (const caracter of base) {
    if (VARIANTES[caracter]) padrao += `[${VARIANTES[caracter]}]`;
    else padrao += caracter.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
  }
  return new RegExp(padrao, 'i');
}
