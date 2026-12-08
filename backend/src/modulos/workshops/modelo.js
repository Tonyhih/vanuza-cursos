import mongoose from 'mongoose';
import { REGEX_SLUG } from '../../utilitarios/slug.js';
import { UM_DIA_MS } from '../../utilitarios/datas.js';

export const ESTADOS_WORKSHOP = ['rascunho', 'publicado', 'encerrado', 'cancelado'];
export const MAX_SESSOES = 6;

const inteiro = { validator: Number.isInteger, message: 'Tem de ser um número inteiro.' };
const URL_HTTPS = /^https:\/\//;

const esquemaTema = new mongoose.Schema(
  {
    titulo: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    pontos: {
      type: [{ type: String, trim: true, minlength: 2, maxlength: 160 }],
      default: [],
      validate: [(pontos) => pontos.length <= 10, 'No máximo 10 pontos por tema.'],
    },
  },
  { _id: false },
);

/**
 * Sessão (DATABASE.md 4.3): o _id é estável, os pedidos apontam para ele.
 * vagasOcupadas só é alterado pelo serviço de pedidos (confirmar +1, anular −1).
 */
const esquemaSessao = new mongoose.Schema({
  publico: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
  idadeMin: { type: Number, min: 0, max: 120, validate: inteiro },
  idadeMax: { type: Number, min: 0, max: 120, validate: inteiro },
  inicio: { type: Date, required: true },
  fim: { type: Date, required: true },
  precoKz: { type: Number, required: true, min: 1, max: 10_000_000, validate: inteiro },
  vagas: { type: Number, required: true, min: 1, max: 1000, validate: inteiro },
  vagasOcupadas: { type: Number, required: true, min: 0, default: 0, validate: inteiro },
});

const esquema = new mongoose.Schema(
  {
    slug: { type: String, required: true, minlength: 3, maxlength: 80, match: REGEX_SLUG },
    titulo: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    resumo: { type: String, required: true, trim: true, minlength: 10, maxlength: 200 },
    descricao: { type: String, trim: true, maxlength: 5000 },
    temas: {
      type: [esquemaTema],
      default: [],
      validate: [(temas) => temas.length <= 4, 'No máximo 4 temas.'],
    },
    // 00:00 de Luanda do dia do evento, guardado em UTC.
    data: { type: Date, required: true },
    local: {
      type: new mongoose.Schema(
        {
          nome: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
          endereco: { type: String, trim: true, maxlength: 200 },
          cidade: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
          mapaUrl: { type: String, maxlength: 500, match: URL_HTTPS },
        },
        { _id: false },
      ),
      required: true,
    },
    imagemUrl: { type: String, maxlength: 500, match: URL_HTTPS },
    estado: { type: String, required: true, enum: ESTADOS_WORKSHOP, default: 'rascunho' },
    canceladoEm: Date,
    motivoCancelamento: { type: String, trim: true, maxlength: 300 },
    sessoes: {
      type: [esquemaSessao],
      default: [],
      validate: [(sessoes) => sessoes.length <= MAX_SESSOES, 'No máximo 6 sessões.'],
    },
  },
  {
    collection: 'workshops',
    timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' },
    // Edição concorrente pela administração (DATABASE.md 7).
    optimisticConcurrency: true,
  },
);

/**
 * Problemas das sessões que dependem de mais de um campo (DATABASE.md 4.3). Também usado pelo
 * serviço, para responder com detalhes antes de chegar à base de dados.
 * @param {{ data: Date, sessoes: Array<Record<string, any>> }} workshop
 * @returns {Array<{ campo: string, mensagem: string }>}
 */
export function problemasSessoes({ data, sessoes }) {
  const problemas = [];
  const fimDoDia = data ? data.getTime() + UM_DIA_MS : null;
  sessoes.forEach((sessao, i) => {
    const campo = (nome) => `sessoes.${i}.${nome}`;
    const temMin = Number.isInteger(sessao.idadeMin);
    const temMax = Number.isInteger(sessao.idadeMax);
    if (temMin !== temMax) {
      problemas.push({
        campo: campo(temMin ? 'idadeMax' : 'idadeMin'),
        mensagem: 'Indique a idade mínima e a máxima, ou nenhuma.',
      });
    } else if (temMin && sessao.idadeMin > sessao.idadeMax) {
      problemas.push({
        campo: campo('idadeMax'),
        mensagem: 'A idade máxima tem de ser igual ou superior à mínima.',
      });
    }
    if (sessao.inicio && sessao.fim) {
      if (sessao.inicio >= sessao.fim) {
        problemas.push({ campo: campo('fim'), mensagem: 'O fim tem de ser depois do início.' });
      } else if (
        fimDoDia !== null &&
        (sessao.inicio.getTime() < data.getTime() || sessao.fim.getTime() > fimDoDia)
      ) {
        problemas.push({
          campo: campo('inicio'),
          mensagem: 'A sessão tem de decorrer no dia do workshop.',
        });
      }
    }
    if ((sessao.vagasOcupadas ?? 0) > sessao.vagas) {
      problemas.push({
        campo: campo('vagas'),
        mensagem: `Já há ${sessao.vagasOcupadas} inscrições confirmadas nesta sessão: as vagas não podem ser menos do que isso.`,
      });
    }
  });
  return problemas;
}

esquema.pre('validate', function validarSessoes() {
  for (const { campo, mensagem } of problemasSessoes(this)) this.invalidate(campo, mensagem);
});

// Regra de publicação, também garantida na gravação (o serviço devolve 422 antes).
esquema.path('estado').validate(function publicavel(estado) {
  return estado !== 'publicado' || this.sessoes.length >= 1;
}, 'Um workshop publicado tem de ter pelo menos uma sessão.');

// Q6 e Q7 (DATABASE.md 5), criados pela migração 005 em produção.
esquema.index({ estado: 1, data: 1 });
esquema.index({ slug: 1 }, { unique: true });

export const Workshop = mongoose.model('Workshop', esquema);

// ---------------------------------------------------------------------------------------------
// Projeções (API.md 5 e 7). Listas fechadas de campos: a lista de inscritos nunca sai aqui.

const vagasDisponiveis = (sessao) => Math.max(0, sessao.vagas - (sessao.vagasOcupadas ?? 0));

/**
 * As inscrições numa sessão estão abertas? (DATABASE.md 4.3: publicado e ainda não começou.)
 * @param {Record<string, any>} workshop
 * @param {Record<string, any>} sessao
 * @param {Date} [agora]
 */
export function inscricoesAbertas(workshop, sessao, agora = new Date()) {
  return workshop.estado === 'publicado' && new Date(sessao.inicio) > agora;
}

/** Sessões por hora de início (a ordem em que aparecem no site e na lista de inscritos). */
export const porInicio = (a, b) => new Date(a.inicio) - new Date(b.inicio);

/**
 * WorkshopCartao (API.md 5).
 * @param {Record<string, any>} workshop objeto lean
 */
export function workshopCartao(workshop) {
  const sessoes = workshop.sessoes ?? [];
  return {
    id: String(workshop._id),
    slug: workshop.slug,
    titulo: workshop.titulo,
    resumo: workshop.resumo,
    data: workshop.data,
    local: { nome: workshop.local.nome, cidade: workshop.local.cidade },
    imagemUrl: workshop.imagemUrl ?? null,
    estado: workshop.estado,
    precoMinimoKz: sessoes.length ? Math.min(...sessoes.map((s) => s.precoKz)) : null,
    esgotado: sessoes.length > 0 && sessoes.every((s) => vagasDisponiveis(s) === 0),
  };
}

/**
 * WorkshopDetalhe (API.md 5): sem vagasOcupadas nem inscritos.
 * @param {Record<string, any>} workshop objeto lean
 * @param {Date} [agora]
 */
export function workshopDetalhe(workshop, agora = new Date()) {
  return {
    ...workshopCartao(workshop),
    descricao: workshop.descricao ?? null,
    temas: (workshop.temas ?? []).map((tema) => ({
      titulo: tema.titulo,
      pontos: [...(tema.pontos ?? [])],
    })),
    local: localCompleto(workshop.local),
    sessoes: [...(workshop.sessoes ?? [])].sort(porInicio).map((sessao) => {
      const disponiveis = vagasDisponiveis(sessao);
      return {
        id: String(sessao._id),
        publico: sessao.publico,
        idadeMin: sessao.idadeMin ?? null,
        idadeMax: sessao.idadeMax ?? null,
        inicio: sessao.inicio,
        fim: sessao.fim,
        precoKz: sessao.precoKz,
        vagas: sessao.vagas,
        vagasDisponiveis: disponiveis,
        esgotada: disponiveis === 0,
        inscricoesAbertas: inscricoesAbertas(workshop, sessao, agora),
      };
    }),
    ...(workshop.estado === 'cancelado'
      ? { motivoCancelamento: workshop.motivoCancelamento ?? null }
      : {}),
  };
}

/** @param {Record<string, any>} local */
export function localCompleto(local) {
  return {
    nome: local.nome,
    endereco: local.endereco ?? null,
    cidade: local.cidade,
    mapaUrl: local.mapaUrl ?? null,
  };
}

/**
 * WorkshopAdmin (API.md 7): documento completo, com a versão e as vagas ocupadas.
 * @param {Record<string, any>} workshop documento ou objeto lean
 */
export function workshopAdmin(workshop) {
  return {
    id: String(workshop._id),
    slug: workshop.slug,
    titulo: workshop.titulo,
    resumo: workshop.resumo,
    descricao: workshop.descricao ?? null,
    temas: (workshop.temas ?? []).map((tema) => ({
      titulo: tema.titulo,
      pontos: [...(tema.pontos ?? [])],
    })),
    data: workshop.data,
    local: localCompleto(workshop.local),
    imagemUrl: workshop.imagemUrl ?? null,
    estado: workshop.estado,
    canceladoEm: workshop.canceladoEm ?? null,
    motivoCancelamento: workshop.motivoCancelamento ?? null,
    sessoes: (workshop.sessoes ?? []).map((sessao) => ({
      id: String(sessao._id),
      publico: sessao.publico,
      idadeMin: sessao.idadeMin ?? null,
      idadeMax: sessao.idadeMax ?? null,
      inicio: sessao.inicio,
      fim: sessao.fim,
      precoKz: sessao.precoKz,
      vagas: sessao.vagas,
      vagasOcupadas: sessao.vagasOcupadas ?? 0,
    })),
    versao: workshop.__v ?? 0,
    criadoEm: workshop.criadoEm,
    atualizadoEm: workshop.atualizadoEm,
  };
}
