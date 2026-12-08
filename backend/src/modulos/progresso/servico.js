import mongoose from 'mongoose';
import { ErroApp } from '../../utilitarios/erros.js';
import { REGEX_SLUG } from '../../utilitarios/slug.js';
import { Curso, cursoCartao, cursoLeitor } from '../cursos/modelo.js';
import { Inscricao } from '../inscricoes/modelo.js';
import { Certificado } from '../certificados/modelo.js';
import { emitirCertificado } from '../certificados/servico.js';

const cursoNaoEncontrado = () => new ErroApp(404, 'NAO_ENCONTRADO', 'Este curso não existe.');
const aulaNaoEncontrada = () => new ErroApp(404, 'NAO_ENCONTRADO', 'Esta aula não existe.');
const semAcesso = () =>
  new ErroApp(
    403,
    'SEM_ACESSO_AO_CURSO',
    'Ainda não tem acesso a este curso. Inscreva-se na página do curso.',
  );

/** IDs (texto) das aulas atuais do curso, pela ordem do programa. */
export function idsAulas(curso) {
  return (curso.modulos ?? []).flatMap((modulo) => (modulo.aulas ?? []).map((a) => String(a._id)));
}

/**
 * Percentagem derivada (DATABASE.md 4.5): concluídas que ainda existem no curso ÷ total.
 * Arredonda para baixo: 100 % só quando todas estão concluídas.
 */
export function calcularPercentagem(concluidas, aulasCurso) {
  if (!aulasCurso.length) return 0;
  const existentes = new Set(aulasCurso);
  const feitas = new Set(concluidas.map(String).filter((id) => existentes.has(id)));
  return Math.floor((feitas.size * 100) / aulasCurso.length);
}

/** Progresso para o leitor: só as aulas que ainda existem; percentagem recalculada. */
function progressoLeitor(inscricao, curso) {
  const aulas = idsAulas(curso);
  const existentes = new Set(aulas);
  const concluidas = (inscricao?.progresso?.aulasConcluidas ?? [])
    .map(String)
    .filter((id) => existentes.has(id));
  const ultima = inscricao?.progresso?.ultimaAulaId
    ? String(inscricao.progresso.ultimaAulaId)
    : null;
  return {
    aulasConcluidas: concluidas,
    ultimaAulaId: ultima && existentes.has(ultima) ? ultima : null,
    percentagem: calcularPercentagem(concluidas, aulas),
    concluidoEm: inscricao?.progresso?.concluidoEm ?? null,
  };
}

/**
 * Curso e inscrição de quem pede, com as regras de acesso (API.md 6):
 * inexistente, ou não publicado sem inscrição ativa → 404; sem inscrição ativa → 403.
 * A administração vê qualquer curso, mesmo em rascunho.
 * @param {{ id: string, papel: string }} utilizador
 * @param {string} textoSlug
 */
async function cursoComAcesso(utilizador, textoSlug) {
  const slug = String(textoSlug).toLowerCase();
  if (slug.length > 80 || !REGEX_SLUG.test(slug)) throw cursoNaoEncontrado();
  const curso = await Curso.findOne({ slug }).lean();
  if (!curso) throw cursoNaoEncontrado();
  const inscricao = await Inscricao.findOne({ alunoId: utilizador.id, cursoId: curso._id }).lean();
  const ativa = inscricao?.ativa === true;
  if (utilizador.papel === 'admin') return { curso, inscricao: ativa ? inscricao : null };
  if (curso.estado !== 'publicado' && !ativa) throw cursoNaoEncontrado();
  if (!ativa) throw semAcesso();
  return { curso, inscricao };
}

/** A aula tem de ser deste curso; um id impossível é uma aula que não existe. */
function aulaDoCurso(curso, aulaId) {
  if (!/^[a-f0-9]{24}$/i.test(String(aulaId)) || !idsAulas(curso).includes(String(aulaId))) {
    throw aulaNaoEncontrada();
  }
  return new mongoose.Types.ObjectId(String(aulaId));
}

/** GET /api/eu/cursos: cursos com inscrição ativa, pela última atividade. */
export async function listarCursosAluno(alunoId) {
  const inscricoes = await Inscricao.find({ alunoId, ativa: true })
    .sort({ atualizadoEm: -1 })
    .limit(200)
    .lean();
  if (!inscricoes.length) return [];
  const cursos = await Curso.find({
    _id: mongoose.trusted({ $in: inscricoes.map((i) => i.cursoId) }),
  }).lean();
  const porId = new Map(cursos.map((curso) => [String(curso._id), curso]));
  const certificados = new Map(
    (await Certificado.find({ alunoId }).select('cursoId codigo revogado').lean()).map((c) => [
      String(c.cursoId),
      c,
    ]),
  );
  const ativas = inscricoes.filter((inscricao) => porId.has(String(inscricao.cursoId)));
  // Concluído sem certificado (ex.: terminou antes de os certificados existirem): emite agora.
  for (const inscricao of ativas) {
    const curso = porId.get(String(inscricao.cursoId));
    if (
      progressoLeitor(inscricao, curso).percentagem === 100 &&
      !certificados.has(String(curso._id))
    ) {
      const emitido = await emitirCertificado({
        alunoId,
        curso,
        concluidoEm: inscricao.progresso?.concluidoEm,
      });
      certificados.set(String(curso._id), emitido);
    }
  }
  return ativas.map((inscricao) => {
    const curso = porId.get(String(inscricao.cursoId));
    const progresso = progressoLeitor(inscricao, curso);
    const certificado = certificados.get(String(curso._id));
    return {
      curso: cursoCartao(curso),
      progresso: {
        percentagem: progresso.percentagem,
        aulasConcluidas: progresso.aulasConcluidas.length,
        ultimaAulaId: progresso.ultimaAulaId,
        concluidoEm: progresso.concluidoEm,
      },
      certificado: certificado && !certificado.revogado ? { codigo: certificado.codigo } : null,
    };
  });
}

/** GET /api/eu/cursos/:slug: o curso completo para o leitor, com o progresso. */
export async function obterCursoAluno(utilizador, slug) {
  const { curso, inscricao } = await cursoComAcesso(utilizador, slug);
  return { curso: cursoLeitor(curso), progresso: progressoLeitor(inscricao, curso) };
}

/** Só quem tem inscrição ativa guarda progresso (a administração sem inscrição só vê). */
async function inscricaoParaProgresso(utilizador, slug) {
  const acesso = await cursoComAcesso(utilizador, slug);
  if (!acesso.inscricao) throw semAcesso();
  return acesso;
}

/**
 * PUT/DELETE .../aulas/:aulaId/concluida (idempotentes). Uma só atualização atómica
 * (pipeline): a lista, a percentagem e o concluidoEm mudam juntos, mesmo com toques rápidos.
 * @param {boolean} concluida
 */
export async function marcarAula(utilizador, slug, aulaId, concluida) {
  const { curso, inscricao } = await inscricaoParaProgresso(utilizador, slug);
  const aula = aulaDoCurso(curso, aulaId);
  const aulas = idsAulas(curso).map((id) => new mongoose.Types.ObjectId(id));
  const lista = concluida
    ? { $setUnion: [{ $ifNull: ['$progresso.aulasConcluidas', []] }, [aula]] }
    : { $setDifference: [{ $ifNull: ['$progresso.aulasConcluidas', []] }, [aula]] };
  const percentagem = {
    $floor: {
      $divide: [
        {
          $multiply: [{ $size: { $setIntersection: ['$progresso.aulasConcluidas', aulas] } }, 100],
        },
        aulas.length,
      ],
    },
  };
  const atualizada = await Inscricao.findOneAndUpdate(
    { _id: inscricao._id, ativa: true },
    [
      { $set: { 'progresso.aulasConcluidas': lista } },
      {
        $set: {
          'progresso.percentagem': percentagem,
          atualizadoEm: '$$NOW',
        },
      },
      {
        // Primeira vez a 100 %: fica a data. Desmarcar depois não a apaga (DATABASE.md 4.5).
        $set: {
          'progresso.concluidoEm': {
            $cond: [
              {
                $and: [
                  { $eq: ['$progresso.percentagem', 100] },
                  { $not: [{ $ifNull: ['$progresso.concluidoEm', false] }] },
                ],
              },
              '$$NOW',
              '$progresso.concluidoEm',
            ],
          },
        },
      },
    ],
    { returnDocument: 'after', updatePipeline: true, timestamps: false, lean: true },
  );
  if (!atualizada) throw semAcesso();
  const progresso = progressoLeitor(atualizada, curso);
  if (!concluida) return { progresso };
  // A 100 %: emite o certificado (uma só vez) e devolve-o (API.md 6).
  if (progresso.percentagem < 100) return { progresso, certificado: null };
  const certificado = await emitirCertificado({
    alunoId: atualizada.alunoId,
    curso,
    concluidoEm: atualizada.progresso?.concluidoEm,
  });
  return {
    progresso,
    certificado: certificado.revogado ? null : { codigo: certificado.codigo },
  };
}

/** PUT .../ultima-aula: guarda a aula aberta (RF-33), para "Continuar onde parou". */
export async function guardarUltimaAula(utilizador, slug, aulaId) {
  const { curso, inscricao } = await inscricaoParaProgresso(utilizador, slug);
  const aula = aulaDoCurso(curso, aulaId);
  await Inscricao.updateOne(
    { _id: inscricao._id, ativa: true },
    { $set: { 'progresso.ultimaAulaId': aula } },
  );
}
