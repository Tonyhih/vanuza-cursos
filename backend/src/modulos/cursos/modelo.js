import mongoose from 'mongoose';
import { REGEX_SLUG } from '../../utilitarios/slug.js';
import { REGEX_ID_YOUTUBE } from '../../servicos/youtube.js';

export const ESTADOS_CURSO = ['rascunho', 'publicado', 'arquivado'];

/** Aula (DATABASE.md 4.2): o _id é estável; o progresso dos alunos depende dele. */
const esquemaAula = new mongoose.Schema({
  titulo: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  descricao: { type: String, maxlength: 5000 },
  idVideo: { type: String, required: true, match: REGEX_ID_YOUTUBE },
  duracaoMin: { type: Number, required: true, min: 1, max: 600, validate: Number.isInteger },
  gratuita: { type: Boolean, required: true, default: false },
});

const esquemaModulo = new mongoose.Schema({
  titulo: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  aulas: {
    type: [esquemaAula],
    default: [],
    validate: [(aulas) => aulas.length <= 60, 'Um módulo tem no máximo 60 aulas.'],
  },
});

const esquema = new mongoose.Schema(
  {
    slug: { type: String, required: true, minlength: 3, maxlength: 80, match: REGEX_SLUG },
    titulo: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    resumo: { type: String, required: true, trim: true, minlength: 10, maxlength: 200 },
    descricao: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
    aprendizagens: {
      type: [{ type: String, trim: true, minlength: 3, maxlength: 160 }],
      default: [],
      validate: [(lista) => lista.length <= 12, 'No máximo 12 aprendizagens.'],
    },
    publicoAlvo: { type: String, trim: true, maxlength: 200 },
    imagemCapaUrl: { type: String, maxlength: 500, match: /^https:\/\// },
    idVideoApresentacao: { type: String, match: REGEX_ID_YOUTUBE },
    precoKz: {
      type: Number,
      required: true,
      min: 1,
      max: 10_000_000,
      validate: Number.isInteger,
    },
    estado: { type: String, required: true, enum: ESTADOS_CURSO, default: 'rascunho' },
    destaque: { type: Boolean, required: true, default: false },
    ordem: { type: Number, required: true, default: 0, validate: Number.isInteger },
    publicadoEm: Date,
    modulos: {
      type: [esquemaModulo],
      default: [],
      validate: [(modulos) => modulos.length <= 30, 'No máximo 30 módulos.'],
    },
    totalAulas: { type: Number, required: true, default: 0 },
    duracaoTotalMin: { type: Number, required: true, default: 0 },
  },
  {
    collection: 'cursos',
    timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' },
    // Edição concorrente pela administração (DATABASE.md 7): a segunda gravação falha.
    optimisticConcurrency: true,
  },
);

// Derivados: nunca vêm do cliente (DATABASE.md 4.2).
esquema.pre('validate', function calcularDerivados() {
  const aulas = this.modulos.flatMap((modulo) => modulo.aulas);
  this.totalAulas = aulas.length;
  this.duracaoTotalMin = aulas.reduce((soma, aula) => soma + (aula.duracaoMin ?? 0), 0);
});

// Regra de publicação, também garantida na gravação (o serviço devolve 422 antes).
esquema.path('estado').validate(function publicavel(estado) {
  return estado !== 'publicado' || this.totalAulas > 0;
}, 'Um curso publicado tem de ter pelo menos uma aula.');

// Q4 e Q5 (DATABASE.md 5), criados pela migração 003 em produção.
esquema.index({ estado: 1, destaque: -1, ordem: 1 });
esquema.index({ slug: 1 }, { unique: true });

export const Curso = mongoose.model('Curso', esquema);

/**
 * CursoAdmin (API.md 7): documento completo, com a versão e o idVideo de todas as aulas.
 * @param {Record<string, any>} curso documento ou objeto lean
 */
export function cursoAdmin(curso) {
  return {
    id: String(curso._id),
    slug: curso.slug,
    titulo: curso.titulo,
    resumo: curso.resumo,
    descricao: curso.descricao,
    aprendizagens: [...(curso.aprendizagens ?? [])],
    publicoAlvo: curso.publicoAlvo ?? null,
    imagemCapaUrl: curso.imagemCapaUrl ?? null,
    idVideoApresentacao: curso.idVideoApresentacao ?? null,
    precoKz: curso.precoKz,
    estado: curso.estado,
    destaque: curso.destaque,
    ordem: curso.ordem,
    publicadoEm: curso.publicadoEm ?? null,
    modulos: (curso.modulos ?? []).map((modulo) => ({
      id: String(modulo._id),
      titulo: modulo.titulo,
      aulas: (modulo.aulas ?? []).map((aula) => ({
        id: String(aula._id),
        titulo: aula.titulo,
        descricao: aula.descricao ?? null,
        idVideo: aula.idVideo,
        duracaoMin: aula.duracaoMin,
        gratuita: aula.gratuita,
      })),
    })),
    totalAulas: curso.totalAulas,
    duracaoTotalMin: curso.duracaoTotalMin,
    versao: curso.__v ?? 0,
    criadoEm: curso.criadoEm,
    atualizadoEm: curso.atualizadoEm,
  };
}

/**
 * Linha da lista da administração.
 * @param {Record<string, any>} curso objeto lean
 * @param {number} inscricoesAtivas
 */
export function cursoResumoAdmin(curso, inscricoesAtivas = 0) {
  return {
    id: String(curso._id),
    slug: curso.slug,
    titulo: curso.titulo,
    estado: curso.estado,
    precoKz: curso.precoKz,
    destaque: curso.destaque,
    ordem: curso.ordem,
    imagemCapaUrl: curso.imagemCapaUrl ?? null,
    idVideoApresentacao: curso.idVideoApresentacao ?? null,
    totalAulas: curso.totalAulas,
    duracaoTotalMin: curso.duracaoTotalMin,
    publicadoEm: curso.publicadoEm ?? null,
    atualizadoEm: curso.atualizadoEm,
    inscricoesAtivas,
  };
}

/**
 * CursoCartao (API.md 5): o que o catálogo mostra. Lista fechada de campos.
 * @param {Record<string, any>} curso objeto lean
 */
export function cursoCartao(curso) {
  return {
    id: String(curso._id),
    slug: curso.slug,
    titulo: curso.titulo,
    resumo: curso.resumo,
    publicoAlvo: curso.publicoAlvo ?? null,
    imagemCapaUrl: curso.imagemCapaUrl ?? null,
    idVideoApresentacao: curso.idVideoApresentacao ?? null,
    precoKz: curso.precoKz,
    destaque: curso.destaque,
    totalAulas: curso.totalAulas,
    duracaoTotalMin: curso.duracaoTotalMin,
  };
}

/**
 * CursoDetalhe (API.md 5). O idVideo só sai nas aulas gratuitas: é o que impede ver
 * aulas pagas sem inscrição. A descrição das aulas nunca sai.
 * @param {Record<string, any>} curso objeto lean
 */
export function cursoDetalhe(curso) {
  return {
    ...cursoCartao(curso),
    descricao: curso.descricao,
    aprendizagens: [...(curso.aprendizagens ?? [])],
    modulos: (curso.modulos ?? []).map((modulo) => ({
      id: String(modulo._id),
      titulo: modulo.titulo,
      aulas: (modulo.aulas ?? []).map((aula) => ({
        id: String(aula._id),
        titulo: aula.titulo,
        duracaoMin: aula.duracaoMin,
        gratuita: aula.gratuita === true,
        ...(aula.gratuita === true ? { idVideo: aula.idVideo } : {}),
      })),
    })),
  };
}

/**
 * Curso no leitor (API.md 6): o detalhe com o vídeo e a descrição de todas as aulas.
 * Só para quem tem inscrição ativa (ou para a administração).
 * @param {Record<string, any>} curso objeto lean
 */
export function cursoLeitor(curso) {
  const detalhe = cursoDetalhe(curso);
  const aulas = new Map(
    (curso.modulos ?? []).flatMap((modulo) => modulo.aulas ?? []).map((a) => [String(a._id), a]),
  );
  return {
    ...detalhe,
    estado: curso.estado,
    modulos: detalhe.modulos.map((modulo) => ({
      ...modulo,
      aulas: modulo.aulas.map((aula) => ({
        ...aula,
        descricao: aulas.get(aula.id).descricao ?? null,
        idVideo: aulas.get(aula.id).idVideo,
      })),
    })),
  };
}
