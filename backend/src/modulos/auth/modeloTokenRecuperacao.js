import mongoose from 'mongoose';

/** Tokens de recuperação (DATABASE.md 4.8). Índices Q18 criados pela migração 002. */
const esquema = new mongoose.Schema(
  {
    utilizadorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Utilizador', required: true },
    hashToken: { type: String, required: true },
    expiraEm: { type: Date, required: true },
    usadoEm: Date,
  },
  {
    collection: 'tokensRecuperacao',
    timestamps: { createdAt: 'criadoEm', updatedAt: false },
    versionKey: false,
  },
);

esquema.index({ hashToken: 1 }, { unique: true });
esquema.index({ expiraEm: 1 }, { expireAfterSeconds: 0 });
esquema.index({ utilizadorId: 1 });

export const TokenRecuperacao = mongoose.model('TokenRecuperacao', esquema);
