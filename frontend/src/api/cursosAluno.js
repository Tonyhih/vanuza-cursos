/** Cursos do aluno e progresso (API.md 6). */
import { pedido } from './cliente.js';

const caminhoCurso = (slug) => `/api/eu/cursos/${encodeURIComponent(slug)}`;

/** [{ curso, progresso: { percentagem, aulasConcluidas, ultimaAulaId, concluidoEm }, certificado }] */
export async function listarMeusCursos() {
  return (await pedido('/api/eu/cursos')).dados;
}

/** { curso (com idVideo e descricao de todas as aulas), progresso } */
export async function obterCursoAluno(slug) {
  return (await pedido(caminhoCurso(slug))).dados;
}

/** Marca (ou desmarca) a aula como concluída. → { progresso, certificado? } */
export async function marcarAula(slug, aulaId, concluida) {
  const caminho = `${caminhoCurso(slug)}/aulas/${encodeURIComponent(aulaId)}/concluida`;
  return (await pedido(caminho, { metodo: concluida ? 'PUT' : 'DELETE' })).dados;
}

/** Guarda a aula aberta, para "Continuar onde parou". */
export async function guardarUltimaAula(slug, aulaId) {
  await pedido(`${caminhoCurso(slug)}/ultima-aula`, { metodo: 'PUT', corpo: { aulaId } });
}
