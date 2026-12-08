import { readdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

/** Pasta das migrações: backend/migracoes/NNN-descricao.js (DATABASE.md 11.1). */
export const PASTA_MIGRACOES = fileURLToPath(new URL('../migracoes/', import.meta.url));

const NOME_VALIDO = /^\d{3}-[a-z0-9-]+\.js$/;

/**
 * Aplica, por ordem, as migrações que ainda não estão na coleção `migracoes`.
 * Cada ficheiro exporta `aplicar(bd)` idempotente.
 * @param {import('mongodb').Db} bd
 * @param {{ pasta?: string, aoAplicar?: (nome: string) => void }} [opcoes]
 * @returns {Promise<string[]>} nomes das migrações aplicadas agora
 */
export async function executarMigracoes(bd, { pasta = PASTA_MIGRACOES, aoAplicar } = {}) {
  const ficheiros = (await readdir(pasta)).filter((nome) => NOME_VALIDO.test(nome)).sort();
  const colecao = bd.collection('migracoes');
  const jaAplicadas = new Set(
    (await colecao.find({}, { projection: { _id: 1 } }).toArray()).map((m) => m._id),
  );

  const aplicadasAgora = [];
  for (const ficheiro of ficheiros) {
    const nome = ficheiro.replace(/\.js$/, '');
    if (jaAplicadas.has(nome)) continue;

    const modulo = await import(pathToFileURL(path.join(pasta, ficheiro)).href);
    if (typeof modulo.aplicar !== 'function') {
      throw new Error(`A migração ${nome} não exporta a função aplicar(bd).`);
    }
    await modulo.aplicar(bd);
    await colecao.updateOne(
      { _id: nome },
      { $setOnInsert: { aplicadaEm: new Date() } },
      { upsert: true },
    );
    aplicadasAgora.push(nome);
    aoAplicar?.(nome);
  }
  return aplicadasAgora;
}
