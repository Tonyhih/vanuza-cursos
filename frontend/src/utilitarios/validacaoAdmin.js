/**
 * Validações dos formulários da administração, iguais às da API
 * (modulos/configuracoes/esquemas.js e modulos/cursos/esquemas.js).
 * Cada função devolve a mensagem de erro, ou "" se o valor for válido.
 */
import { email, telefone } from './validacao.js';
import { extrairIdYoutube } from './youtube.js';

export const MARCADORES_WHATSAPP = ['nome', 'item', 'valor', 'referencia'];
export const REGEX_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const vazio = (valor) => !String(valor ?? '').trim();

/** Aplica a regra só quando há valor. */
export const opcional = (regra) => (valor) => (vazio(valor) ? '' : regra(valor));

export const telefoneOpcional = opcional(telefone);
export const emailOpcional = opcional(email);

/** Texto com tamanho mínimo e máximo (depois de tirar os espaços das pontas). */
export const texto =
  ({ min = 0, max, obrigatorio = min > 0, mensagem = 'Preencha este campo.' }) =>
  (valor) => {
    const limpo = String(valor ?? '').trim();
    if (!limpo) return obrigatorio ? mensagem : '';
    if (limpo.length < min) return `Use pelo menos ${min} caracteres.`;
    if (max && limpo.length > max) return `Use no máximo ${max} caracteres.`;
    return '';
  };

/** Endereço https:// (ex.: fotografias e capas). */
export function urlHttps(valor) {
  if (vazio(valor)) return '';
  try {
    const url = new URL(String(valor).trim());
    if (url.protocol !== 'https:') return 'Indique um endereço que comece por https://.';
    return String(valor).trim().length <= 500 ? '' : 'Use no máximo 500 caracteres.';
  } catch {
    return 'Indique um endereço completo, a começar por https://.';
  }
}

/** Página de uma rede social: https:// do domínio certo (www. e m. incluídos). */
export const urlRede = (dominio) => (valor) => {
  if (vazio(valor)) return '';
  const erro = urlHttps(valor);
  if (erro) return erro;
  const anfitriao = new URL(String(valor).trim()).hostname.toLowerCase();
  return anfitriao === dominio || anfitriao.endsWith(`.${dominio}`)
    ? ''
    : `Indique um endereço de ${dominio}.`;
};

/** Mensagem do WhatsApp: obrigatória, com {referencia} e só os marcadores conhecidos. */
export function mensagemWhatsapp(valor) {
  const limpo = String(valor ?? '').trim();
  if (!limpo) return 'Escreva a mensagem.';
  if (limpo.length > 500) return 'Use no máximo 500 caracteres.';
  if (!limpo.includes('{referencia}')) {
    return 'A mensagem tem de incluir {referencia}, para identificar o pedido.';
  }
  const desconhecido = [...limpo.matchAll(/\{([^{}]*)\}/g)].find(
    ([, nome]) => !MARCADORES_WHATSAPP.includes(nome),
  );
  return desconhecido
    ? `Use só os marcadores ${MARCADORES_WHATSAPP.map((m) => `{${m}}`).join(', ')}.`
    : '';
}

/** Link ou ID do YouTube. */
export const videoYoutube =
  ({ obrigatorio = true } = {}) =>
  (valor) => {
    if (vazio(valor)) return obrigatorio ? 'Cole o link do vídeo no YouTube.' : '';
    return extrairIdYoutube(valor) ? '' : 'Indique um link válido do YouTube.';
  };

/** Inteiro entre min e max (aceita "25 000" e "25.000"). */
export const inteiro =
  ({ min, max, mensagem = 'Indique um número.' }) =>
  (valor) => {
    const numero = paraInteiro(valor);
    if (numero === null) return mensagem;
    if (numero < min) return `O mínimo é ${min}.`;
    if (numero > max) return `O máximo é ${max.toLocaleString('pt-PT')}.`;
    return '';
  };

/** "25 000" → 25000; texto que não é um inteiro → null. */
export function paraInteiro(valor) {
  if (typeof valor === 'number') return Number.isInteger(valor) ? valor : null;
  const limpo = String(valor ?? '').replace(/[\s.]/g, '');
  return /^-?\d+$/.test(limpo) ? Number(limpo) : null;
}

export function slug(valor) {
  if (vazio(valor)) return '';
  const limpo = String(valor).trim();
  if (limpo.length < 3 || limpo.length > 80) return 'Use entre 3 e 80 caracteres.';
  return REGEX_SLUG.test(limpo)
    ? ''
    : 'Use só letras minúsculas, números e hífenes (ex.: etiqueta-a-mesa).';
}
