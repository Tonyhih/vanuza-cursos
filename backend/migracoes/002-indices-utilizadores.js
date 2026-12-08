/**
 * Índices da autenticação (DATABASE.md 5): Q1, Q2 (utilizadores) e Q18 (tokensRecuperacao).
 * createIndexes é idempotente com a mesma especificação; nunca syncIndexes.
 * Os nomes são os por omissão, iguais aos que o Mongoose cria em desenvolvimento.
 * @param {import('mongodb').Db} bd
 */
export async function aplicar(bd) {
  await bd
    .collection('utilizadores')
    .createIndexes([{ key: { email: 1 }, unique: true }, { key: { papel: 1, criadoEm: -1 } }]);
  await bd
    .collection('tokensRecuperacao')
    .createIndexes([
      { key: { hashToken: 1 }, unique: true },
      { key: { expiraEm: 1 }, expireAfterSeconds: 0 },
      { key: { utilizadorId: 1 } },
    ]);
}
