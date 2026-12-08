import mongoose from 'mongoose';
import { REGEX_REFERENCIA } from '../../utilitarios/referencias.js';

const { ObjectId } = mongoose.Schema.Types;

export const ESTADOS_PEDIDO = ['pendente', 'confirmado', 'rejeitado', 'cancelado'];
export const FORMAS_PAGAMENTO = ['transferencia', 'multicaixa_express', 'numerario', 'outro'];

function eDoTipo(tipo) {
  return function verificar() {
    return this.tipo === tipo;
  };
}

/** Pedido de um curso ou de um lugar num workshop (DATABASE.md 4.4). Nunca se apaga. */
const esquema = new mongoose.Schema(
  {
    referencia: { type: String, required: true, match: REGEX_REFERENCIA },
    tipo: { type: String, required: true, enum: ['curso', 'workshop'] },
    alunoId: { type: ObjectId, ref: 'Utilizador', required: true },
    cursoId: { type: ObjectId, ref: 'Curso', required: eDoTipo('curso') },
    workshopId: { type: ObjectId, ref: 'Workshop', required: eDoTipo('workshop') },
    sessaoId: { type: ObjectId, required: eDoTipo('workshop') },
    participante: {
      type: new mongoose.Schema(
        {
          nome: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
          idade: { type: Number, min: 0, max: 120, validate: Number.isInteger },
        },
        { _id: false },
      ),
      required: eDoTipo('workshop'),
    },
    // Fotografias do momento do pedido: o histórico não muda se o curso mudar (RF-26).
    descricaoItem: { type: String, required: true, trim: true, maxlength: 200 },
    valorKz: { type: Number, required: true, min: 0, validate: Number.isInteger },
    estado: { type: String, required: true, enum: ESTADOS_PEDIDO, default: 'pendente' },
    formaPagamento: {
      type: String,
      enum: FORMAS_PAGAMENTO,
      required: [
        function exigeForma() {
          return this.estado === 'confirmado';
        },
        'Indique a forma de pagamento.',
      ],
    },
    notaInterna: { type: String, trim: true, maxlength: 500 },
    motivo: {
      type: String,
      trim: true,
      maxlength: 300,
      required: [
        function exigeMotivo() {
          return this.estado === 'rejeitado';
        },
        'Indique o motivo.',
      ],
    },
    decididoPor: { type: ObjectId, ref: 'Utilizador' },
    decididoEm: Date,
    canceladoPor: { type: String, enum: ['aluno', 'admin', 'sistema'] },
  },
  {
    collection: 'pedidos',
    timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' },
    versionKey: false,
  },
);

// Q8–Q12 (DATABASE.md 5), criados pela migração 004 em produção.
esquema.index({ referencia: 1 }, { unique: true });
esquema.index({ alunoId: 1, tipo: 1, criadoEm: -1 });
esquema.index({ estado: 1, criadoEm: 1 });
esquema.index({ estado: 1, decididoEm: 1 });
esquema.index(
  { alunoId: 1, cursoId: 1 },
  { unique: true, partialFilterExpression: { estado: 'pendente', tipo: 'curso' } },
);
// Q13: inscritos de uma sessão de workshop (migração 005).
esquema.index({ sessaoId: 1, estado: 1 });

export const Pedido = mongoose.model('Pedido', esquema);

/**
 * PedidoAluno (API.md 6): sem notaInterna, decididoPor nem formaPagamento.
 * Workshops: o workshop e a sessão vêm com os dados atuais (null se já não existirem).
 * @param {Record<string, any>} pedido objeto lean
 * @param {{
 *   curso?: { slug: string, titulo: string } | null,
 *   workshop?: Record<string, any> | null,
 *   sessao?: Record<string, any> | null,
 * }} [relacionados]
 */
export function pedidoAluno(pedido, { curso = null, workshop = null, sessao = null } = {}) {
  return {
    referencia: pedido.referencia,
    tipo: pedido.tipo,
    descricaoItem: pedido.descricaoItem,
    valorKz: pedido.valorKz,
    estado: pedido.estado,
    motivo: pedido.motivo ?? null,
    canceladoPor: pedido.canceladoPor ?? null,
    ...(pedido.tipo === 'curso' ? { curso } : {}),
    ...(pedido.tipo === 'workshop'
      ? {
          workshop,
          sessao,
          participante: {
            nome: pedido.participante?.nome ?? null,
            idade: pedido.participante?.idade ?? null,
          },
        }
      : {}),
    criadoEm: pedido.criadoEm,
    decididoEm: pedido.decididoEm ?? null,
  };
}

/**
 * PedidoAdmin (API.md 7) = PedidoAluno + dados internos.
 * @param {Record<string, any>} pedido objeto lean
 * @param {{
 *   curso?: object | null,
 *   workshop?: object | null,
 *   sessao?: object | null,
 *   aluno?: Record<string, any> | null,
 *   decisor?: Record<string, any> | null,
 * }} [relacionados]
 */
export function pedidoAdmin(pedido, { aluno = null, decisor = null, ...relacionados } = {}) {
  return {
    id: String(pedido._id),
    ...pedidoAluno(pedido, relacionados),
    aluno: aluno
      ? { id: String(aluno._id), nome: aluno.nome, email: aluno.email, telefone: aluno.telefone }
      : null,
    formaPagamento: pedido.formaPagamento ?? null,
    notaInterna: pedido.notaInterna ?? null,
    decididoPor: decisor ? { id: String(decisor._id), nome: decisor.nome } : null,
  };
}
