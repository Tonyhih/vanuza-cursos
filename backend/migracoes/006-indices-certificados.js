/**
 * Índices dos certificados (DATABASE.md 5): Q16 (verificação pública por código) e Q17
 * (um certificado por aluno e curso: a emissão simultânea não cria duplicados).
 * @param {import('mongodb').Db} bd
 */
export async function aplicar(bd) {
  await bd.collection('certificados').createIndexes([
    { key: { codigo: 1 }, unique: true },
    { key: { alunoId: 1, cursoId: 1 }, unique: true },
  ]);
}
