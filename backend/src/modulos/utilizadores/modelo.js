import mongoose from 'mongoose';
import { REGEX_E164 } from '../../utilitarios/telefone.js';

/** Utilizadores (DATABASE.md 4.1). Índices Q1 e Q2 criados pela migração 002. */
const esquema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    telefone: { type: String, required: true, match: REGEX_E164 },
    hashPalavraPasse: { type: String, required: true, select: false },
    papel: { type: String, required: true, enum: ['aluno', 'admin'], default: 'aluno' },
    ativo: { type: Boolean, required: true, default: true },
    versaoToken: { type: Number, required: true, default: 0, min: 0 },
    privacidadeAceiteEm: { type: Date, required: true },
    ultimoAcessoEm: Date,
    anonimizadoEm: Date,
  },
  {
    collection: 'utilizadores',
    timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' },
    versionKey: false,
  },
);

esquema.index({ email: 1 }, { unique: true });
esquema.index({ papel: 1, criadoEm: -1 });

export const Utilizador = mongoose.model('Utilizador', esquema);

/**
 * Projeção do próprio utilizador (API.md 4): { id, nome, email, telefone, papel, criadoEm }.
 * @param {Record<string, any>} utilizador documento ou objeto lean
 */
export function utilizadorProprio(utilizador) {
  return {
    id: String(utilizador._id ?? utilizador.id),
    nome: utilizador.nome,
    email: utilizador.email,
    telefone: utilizador.telefone,
    papel: utilizador.papel,
    criadoEm: utilizador.criadoEm,
  };
}
