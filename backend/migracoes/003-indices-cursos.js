/**
 * Índices dos cursos (DATABASE.md 5): Q4 (catálogo e destaques) e Q5 (slug único).
 * @param {import('mongodb').Db} bd
 */
export async function aplicar(bd) {
  await bd
    .collection('cursos')
    .createIndexes([
      { key: { estado: 1, destaque: -1, ordem: 1 } },
      { key: { slug: 1 }, unique: true },
    ]);
}
