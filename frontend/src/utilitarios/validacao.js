/**
 * Validações dos formulários, iguais às da API (API.md 4; DATABASE.md 4.1).
 * Cada função devolve a mensagem de erro, ou "" se o valor for válido.
 */

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const obrigatorio =
  (mensagem = 'Preencha este campo.') =>
  (valor) =>
    String(valor ?? '').trim() ? '' : mensagem;

export function email(valor) {
  const texto = String(valor ?? '').trim();
  if (!texto) return 'Indique o seu e-mail.';
  return REGEX_EMAIL.test(texto) && texto.length <= 254 ? '' : 'Indique um e-mail válido.';
}

export function nome(valor) {
  const texto = String(valor ?? '').trim();
  if (!texto) return 'Indique o seu nome.';
  if (texto.length < 2) return 'O nome é demasiado curto.';
  return texto.length <= 80 ? '' : 'Use no máximo 80 caracteres.';
}

/**
 * Normaliza como a API: sem espaços, "00" → "+", sem indicativo assume +244.
 * @param {string} valor
 */
export function normalizarTelefone(valor) {
  let numero = String(valor ?? '').replace(/[\s.\-()]/g, '');
  if (!numero) return '';
  if (numero.startsWith('00')) numero = `+${numero.slice(2)}`;
  if (!numero.startsWith('+')) numero = `+244${numero}`;
  return numero;
}

export function telefone(valor) {
  if (!String(valor ?? '').trim()) return 'Indique o seu número de telefone.';
  return /^\+[1-9]\d{7,14}$/.test(normalizarTelefone(valor))
    ? ''
    : 'Indique um número válido, por exemplo 923 456 789.';
}

export function palavraPasseNova(valor) {
  const texto = String(valor ?? '');
  if (!texto) return 'Escolha uma palavra-passe.';
  if (texto.length < 8) return 'Use pelo menos 8 caracteres.';
  return new TextEncoder().encode(texto).length <= 72 ? '' : 'Use no máximo 72 caracteres.';
}
