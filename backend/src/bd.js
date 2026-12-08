import mongoose from 'mongoose';

// Filtros vindos do cliente nunca são tratados como operadores ($gt, $ne…).
mongoose.set('sanitizeFilter', true);
mongoose.set('strictQuery', true);

/**
 * Liga ao MongoDB (DATABASE.md 1 e 11.1).
 * @param {string} uri
 * @param {{ ambiente: 'development' | 'test' | 'production' }} opcoes
 */
export async function ligarBd(uri, { ambiente }) {
  await mongoose.connect(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10_000,
    // Em produção, os índices são criados pelas migrações, não no arranque.
    autoIndex: ambiente !== 'production',
  });
  return mongoose.connection;
}

export async function desligarBd() {
  await mongoose.disconnect();
}

/**
 * Ping à base de dados (usado por /api/saude; mantém o cluster M0 ativo).
 * @param {number} [tempoLimiteMs]
 * @returns {Promise<boolean>}
 */
export async function bdResponde(tempoLimiteMs = 3_000) {
  if (mongoose.connection.readyState !== 1) return false;
  let temporizador;
  try {
    await Promise.race([
      mongoose.connection.db.admin().ping(),
      new Promise((_, rejeitar) => {
        temporizador = setTimeout(() => rejeitar(new Error('ping sem resposta')), tempoLimiteMs);
      }),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(temporizador);
  }
}
