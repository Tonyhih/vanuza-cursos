/**
 * Índices dos workshops (DATABASE.md 5): Q6, Q7 e, nos pedidos, Q13 (inscritos de uma sessão).
 * @param {import('mongodb').Db} bd
 */
export async function aplicar(bd) {
  await bd
    .collection('workshops')
    .createIndexes([{ key: { estado: 1, data: 1 } }, { key: { slug: 1 }, unique: true }]);
  await bd.collection('pedidos').createIndexes([{ key: { sessaoId: 1, estado: 1 } }]);
}
