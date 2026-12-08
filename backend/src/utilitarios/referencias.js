import { randomInt } from 'node:crypto';

/** Crockford base32 sem caracteres ambíguos: sem I, L, O, U (DATABASE.md 4.4, decisão B2). */
export const ALFABETO_CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const PREFIXOS_PEDIDO = { curso: 'CUR', workshop: 'WSH' };
export const REGEX_REFERENCIA = /^(CUR|WSH)-[0-9A-HJKMNP-TV-Z]{6}$/;
const TENTATIVAS = 3;

/**
 * Referência nova, ex.: "CUR-7K3M9P". Aleatória (crypto), não sequencial: não revela volumes.
 * @param {'CUR' | 'WSH'} prefixo
 */
export function gerarReferencia(prefixo) {
  let sufixo = '';
  for (let i = 0; i < 6; i += 1) sufixo += ALFABETO_CROCKFORD[randomInt(ALFABETO_CROCKFORD.length)];
  return `${prefixo}-${sufixo}`;
}

/**
 * Normaliza o que a pessoa escreveu (minúsculas, espaços, "o" em vez de "0"…) e devolve a
 * referência, ou null se não puder ser uma.
 * @param {unknown} texto
 */
export function normalizarReferencia(texto) {
  const valor = String(texto ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/^(CUR|WSH)-?/, '$1-');
  const [prefixo, sufixo] = valor.split('-');
  if (!sufixo) return null;
  // Leituras comuns de caracteres ambíguos, como no Crockford.
  const corrigida = `${prefixo}-${sufixo.replace(/O/g, '0').replace(/[IL]/g, '1')}`;
  return REGEX_REFERENCIA.test(corrigida) ? corrigida : null;
}

/** O erro é uma colisão do índice único da referência? */
const colisaoReferencia = (erro) => erro?.code === 11000 && Boolean(erro.keyPattern?.referencia);

/**
 * Cria um documento com uma referência única: em colisão (erro 11000 na referência), gera outra,
 * até 3 vezes (DATABASE.md 7).
 * @template T
 * @param {'CUR' | 'WSH'} prefixo
 * @param {(referencia: string) => Promise<T>} criar
 * @param {() => string} [gerar] só para testes
 * @returns {Promise<T>}
 */
export async function comReferenciaUnica(prefixo, criar, gerar = () => gerarReferencia(prefixo)) {
  for (let tentativa = 1; ; tentativa += 1) {
    try {
      return await criar(gerar());
    } catch (erro) {
      if (!colisaoReferencia(erro) || tentativa >= TENTATIVAS) throw erro;
    }
  }
}
