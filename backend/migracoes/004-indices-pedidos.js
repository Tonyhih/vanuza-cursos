/**
 * Índices dos pedidos e das inscrições (DATABASE.md 5): Q8–Q12, Q14 e Q15.
 * @param {import('mongodb').Db} bd
 */
export async function aplicar(bd) {
  await bd.collection('pedidos').createIndexes([
    { key: { referencia: 1 }, unique: true },
    { key: { alunoId: 1, tipo: 1, criadoEm: -1 } },
    { key: { estado: 1, criadoEm: 1 } },
    { key: { estado: 1, decididoEm: 1 } },
    {
      key: { alunoId: 1, cursoId: 1 },
      unique: true,
      partialFilterExpression: { estado: 'pendente', tipo: 'curso' },
    },
  ]);
  await bd
    .collection('inscricoes')
    .createIndexes([
      { key: { alunoId: 1, cursoId: 1 }, unique: true },
      { key: { cursoId: 1, ativa: 1 } },
    ]);
}
