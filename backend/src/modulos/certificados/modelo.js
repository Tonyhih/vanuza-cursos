import { randomInt } from 'node:crypto';
import mongoose from 'mongoose';
import { ALFABETO_CROCKFORD } from '../../utilitarios/referencias.js';

const { ObjectId } = mongoose.Schema.Types;

/** "VC-XXXX-XXXX": 8 caracteres Crockford base32 aleatórios, ~40 bits (DATABASE.md 4.6). */
export const REGEX_CODIGO = /^VC-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/;

/** Código novo, aleatório (crypto): não sequencial nem adivinhável. */
export function gerarCodigo() {
  let corpo = '';
  for (let i = 0; i < 8; i += 1) corpo += ALFABETO_CROCKFORD[randomInt(ALFABETO_CROCKFORD.length)];
  return `VC-${corpo.slice(0, 4)}-${corpo.slice(4)}`;
}

/**
 * Normaliza o que a pessoa escreveu ("vc 7k3m 9p2q", sem hífenes, "O" em vez de "0"…) e devolve
 * o código, ou null se não puder ser um.
 * @param {unknown} texto
 */
export function normalizarCodigo(texto) {
  const limpo = String(texto ?? '')
    .toUpperCase()
    .replace(/[\s-]/g, '');
  if (limpo.length > 20) return null;
  const corpo = (limpo.startsWith('VC') ? limpo.slice(2) : limpo)
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
  const codigo = `VC-${corpo.slice(0, 4)}-${corpo.slice(4)}`;
  return REGEX_CODIGO.test(codigo) ? codigo : null;
}

/** Certificado de conclusão de um curso (DATABASE.md 4.6). Um por aluno e curso. */
const esquema = new mongoose.Schema(
  {
    codigo: { type: String, required: true, match: REGEX_CODIGO },
    alunoId: { type: ObjectId, ref: 'Utilizador', required: true },
    cursoId: { type: ObjectId, ref: 'Curso', required: true },
    // Fotografias do momento da emissão: o certificado não muda se o curso ou o nome mudarem.
    nomeAluno: { type: String, required: true, trim: true, maxlength: 80 },
    tituloCurso: { type: String, required: true, trim: true, maxlength: 120 },
    cargaHorariaMin: { type: Number, required: true, min: 0, validate: Number.isInteger },
    concluidoEm: { type: Date, required: true },
    revogado: { type: Boolean, required: true, default: false },
    revogadoEm: Date,
    revogadoPor: { type: ObjectId, ref: 'Utilizador' },
    motivoRevogacao: { type: String, trim: true, maxlength: 300 },
  },
  {
    collection: 'certificados',
    timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' },
    versionKey: false,
  },
);

export const Certificado = mongoose.model('Certificado', esquema);

/** GET /api/eu/certificados (API.md 6). */
export function certificadoAluno(certificado, curso) {
  return {
    codigo: certificado.codigo,
    tituloCurso: certificado.tituloCurso,
    cargaHorariaMin: certificado.cargaHorariaMin,
    concluidoEm: certificado.concluidoEm,
    revogado: certificado.revogado,
    curso: { slug: curso?.slug ?? null },
  };
}

/** Verificação pública (API.md 5): nunca o e-mail nem o telefone. */
export function certificadoPublico(certificado) {
  return {
    codigo: certificado.codigo,
    nomeAluno: certificado.nomeAluno,
    tituloCurso: certificado.tituloCurso,
    cargaHorariaMin: certificado.cargaHorariaMin,
    concluidoEm: certificado.concluidoEm,
    revogado: certificado.revogado,
  };
}

/** Administração (API.md 7): tudo, com o aluno e o curso. */
export function certificadoAdmin(certificado, { aluno, curso } = {}) {
  return {
    id: String(certificado._id),
    ...certificadoPublico(certificado),
    aluno: aluno ? { id: String(aluno._id), nome: aluno.nome, email: aluno.email } : null,
    curso: curso
      ? { id: String(curso._id), slug: curso.slug, titulo: curso.titulo }
      : { id: String(certificado.cursoId), slug: null, titulo: certificado.tituloCurso },
    revogadoEm: certificado.revogadoEm ?? null,
    motivoRevogacao: certificado.motivoRevogacao ?? null,
    criadoEm: certificado.criadoEm,
  };
}
