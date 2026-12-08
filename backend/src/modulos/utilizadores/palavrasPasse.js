import bcrypt from 'bcrypt';
import { readFileSync } from 'node:fs';

/** Custo do bcrypt (ARCHITECTURE 7.2). Os testes baixam-no para correrem depressa. */
let custo = 12;
let hashFicticio = null;

/** @param {{ custo: number }} opcoes */
export function configurarPalavrasPasse({ custo: valor }) {
  if (valor !== custo) hashFicticio = null;
  custo = valor;
}

const COMUNS = new Set(
  readFileSync(new URL('../../recursos/palavras-passe-comuns.txt', import.meta.url), 'utf8')
    .split('\n')
    .map((linha) => linha.trim())
    .filter((linha) => linha && !linha.startsWith('#')),
);

/** @param {string} palavraPasse */
export function eComum(palavraPasse) {
  return COMUNS.has(palavraPasse.toLowerCase());
}

/** @param {string} palavraPasse */
export function gerarHash(palavraPasse) {
  return bcrypt.hash(palavraPasse, custo);
}

/**
 * Compara sempre com um hash, mesmo quando o utilizador não existe (hash fictício),
 * para que o tempo de resposta não revele se o e-mail está registado.
 * @param {string} palavraPasse
 * @param {string | null | undefined} hash
 */
export async function verificarPalavraPasse(palavraPasse, hash) {
  if (!hash) {
    hashFicticio ??= await bcrypt.hash('hash-ficticio-sem-utilizador', custo);
    await bcrypt.compare(palavraPasse, hashFicticio);
    return false;
  }
  return bcrypt.compare(palavraPasse, hash);
}
