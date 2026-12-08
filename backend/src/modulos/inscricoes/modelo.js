import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

/** Acesso de um aluno a um curso (DATABASE.md 4.5). Nunca se apaga: retira-se (ativa = false). */
const esquema = new mongoose.Schema(
  {
    alunoId: { type: ObjectId, ref: 'Utilizador', required: true },
    cursoId: { type: ObjectId, ref: 'Curso', required: true },
    origem: { type: String, required: true, enum: ['pedido', 'manual'] },
    pedidoId: {
      type: ObjectId,
      ref: 'Pedido',
      required: [
        function exigePedido() {
          return this.origem === 'pedido';
        },
        'Falta o pedido de origem.',
      ],
    },
    ativa: { type: Boolean, required: true, default: true },
    concedidaPor: { type: ObjectId, ref: 'Utilizador', required: true },
    concedidaEm: { type: Date, required: true },
    retiradaPor: { type: ObjectId, ref: 'Utilizador' },
    retiradaEm: Date,
    motivoRetirada: { type: String, trim: true, maxlength: 300 },
    progresso: {
      aulasConcluidas: { type: [ObjectId], default: [] },
      ultimaAulaId: ObjectId,
      percentagem: { type: Number, required: true, default: 0, min: 0, max: 100 },
      concluidoEm: Date,
    },
  },
  {
    collection: 'inscricoes',
    timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' },
    versionKey: false,
  },
);

// Q14 e Q15 (DATABASE.md 5), criados pela migração 004 em produção.
esquema.index({ alunoId: 1, cursoId: 1 }, { unique: true });
esquema.index({ cursoId: 1, ativa: 1 });

export const Inscricao = mongoose.model('Inscricao', esquema);

/** Progresso vazio de uma inscrição nova. */
export const PROGRESSO_INICIAL = { aulasConcluidas: [], percentagem: 0 };
