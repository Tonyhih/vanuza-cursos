import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { desligarBd, ligarBd } from '../../src/bd.js';
import { executarMigracoes } from '../../src/migracoes.js';

/**
 * Base de dados em memória (replica set de 1 nó, como o Atlas permite transações),
 * com as migrações aplicadas, como em produção.
 * Uso: before(iniciarBdMemoria); after(pararBdMemoria).
 */
let servidor;

export async function iniciarBdMemoria() {
  servidor = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const ligacao = await ligarBd(servidor.getUri('vanuza_cursos_teste'), { ambiente: 'test' });
  await executarMigracoes(ligacao.db);
  return ligacao;
}

/** Apaga os documentos de todas as coleções (mantém índices e migrações). */
export async function limparColecoes() {
  const colecoes = await mongoose.connection.db.collections();
  await Promise.all(
    colecoes
      .filter((colecao) => colecao.collectionName !== 'migracoes')
      .map((colecao) => colecao.deleteMany({})),
  );
}

export async function pararBdMemoria() {
  await desligarBd();
  await servidor?.stop();
}
