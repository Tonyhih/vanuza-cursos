import mongoose from 'mongoose';
import { REGEX_E164 } from '../../utilitarios/telefone.js';

/** ID do documento único de configurações (DATABASE.md 4.7). */
export const ID_CONFIGURACOES = 'geral';

/** Valores por omissão (iguais aos da migração 001), usados se o documento não existir. */
export const CONFIGURACOES_PADRAO = {
  mensagemWhatsapp:
    'Olá! Fiz o pedido {referencia} ({item}, {valor}) na Vanuza Cursos. O meu nome é {nome}.',
  contactos: { telefones: [] },
  redes: {},
  sobre: { titulo: 'Sobre a formadora', texto: '' },
  certificado: {
    nomeFormadora: '',
    cargo: 'Formadora',
    texto: 'concluiu com aproveitamento o curso',
  },
};

const esquema = new mongoose.Schema(
  {
    _id: { type: String, default: ID_CONFIGURACOES },
    whatsapp: { type: String, match: REGEX_E164 },
    mensagemWhatsapp: { type: String, required: true, maxlength: 500 },
    contactos: {
      telefones: { type: [{ type: String, match: REGEX_E164 }], default: [] },
      email: { type: String, maxlength: 254 },
    },
    redes: { facebook: String, instagram: String, tiktok: String, youtube: String },
    sobre: {
      titulo: { type: String, maxlength: 120 },
      texto: { type: String, maxlength: 3000 },
      fotoUrl: { type: String, maxlength: 500 },
    },
    certificado: {
      nomeFormadora: { type: String, maxlength: 80 },
      cargo: { type: String, maxlength: 80 },
      texto: { type: String, maxlength: 300 },
    },
    atualizadoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'Utilizador' },
  },
  {
    collection: 'configuracoes',
    timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' },
    minimize: false,
  },
);

export const Configuracoes = mongoose.model('Configuracoes', esquema);

/** Só o que existe e não está vazio (objetos aninhados sem campos ficam {}). */
function limpo(objeto = {}) {
  return Object.fromEntries(
    Object.entries(objeto).filter(([, valor]) => valor !== undefined && valor !== null),
  );
}

/**
 * ConfiguracoesPublicas (API.md 5): sem certificado nem atualizadoPor.
 * @param {Record<string, any>} doc objeto lean
 */
export function configuracoesPublicas(doc) {
  return {
    whatsapp: doc.whatsapp ?? null,
    mensagemWhatsapp: doc.mensagemWhatsapp,
    contactos: {
      telefones: doc.contactos?.telefones ?? [],
      ...limpo({ email: doc.contactos?.email }),
    },
    redes: limpo(doc.redes),
    sobre: limpo(doc.sobre),
  };
}

/**
 * Documento completo para a administração, com a versão para a edição concorrente.
 * @param {Record<string, any>} doc objeto lean
 */
export function configuracoesAdmin(doc) {
  return {
    ...configuracoesPublicas(doc),
    certificado: limpo(doc.certificado),
    versao: doc.__v ?? 0,
    atualizadoEm: doc.atualizadoEm,
  };
}
