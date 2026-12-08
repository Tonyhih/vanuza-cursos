/** E.164 (DATABASE.md 4.1): "+" seguido de 8 a 15 dígitos, sem zero inicial. */
export const REGEX_E164 = /^\+[1-9]\d{7,14}$/;

/**
 * Normaliza um número para E.164. Aceita espaços, hífenes, pontos e parênteses;
 * "00" no início equivale a "+"; sem indicativo assume Angola (+244).
 * Devolve o texto normalizado (a validação com REGEX_E164 é feita à parte).
 * @param {string} texto
 */
export function normalizarTelefone(texto) {
  let numero = String(texto).replace(/[\s.\-()]/g, '');
  if (numero.startsWith('00')) numero = `+${numero.slice(2)}`;
  if (!numero.startsWith('+')) numero = `+244${numero}`;
  return numero;
}
