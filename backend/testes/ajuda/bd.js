import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { desligarBd, ligarBd } from '../../src/bd.js';

/**
 * Base de dados em memória (replica set de 1 nó, como o Atlas permite transações).
 * Uso: before(iniciarBdMemoria); after(pararBdMemoria).
 */
let servidor;

export async function iniciarBdMemoria() {
  servidor = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  return ligarBd(servidor.getUri('vanuza_cursos_teste'), { ambiente: 'test' });
}

export async function pararBdMemoria() {
  await desligarBd();
  await servidor?.stop();
}
