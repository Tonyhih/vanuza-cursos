/**
 * Manutenção e privacidade (DATABASE.md 9.2 e 9.3), chamadas pelos scripts de backend/scripts.
 * Toda a lógica está aqui para ser testada; os scripts só ligam à base e mostram o resultado.
 */
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { ErroApp } from '../../utilitarios/erros.js';
import { UM_DIA_MS } from '../../utilitarios/datas.js';
import { TokenRecuperacao } from '../auth/modeloTokenRecuperacao.js';
import { Certificado } from '../certificados/modelo.js';
import { Inscricao } from '../inscricoes/modelo.js';
import { Pedido } from '../pedidos/modelo.js';
import { Utilizador } from '../utilizadores/modelo.js';
import { gerarHash } from '../utilizadores/palavrasPasse.js';
import { Workshop } from '../workshops/modelo.js';

/** Prazos da DECISÃO B5. */
export const MESES_PARTICIPANTES = 12;
export const DIAS_PENDENTES = 30;
export const MOTIVO_CONTA_ELIMINADA = 'Conta eliminada';

const confiar = (filtro) => mongoose.trusted(filtro);

/**
 * Corte dos participantes: o mesmo dia e hora, 12 meses antes.
 * @param {Date} agora
 */
export function corteParticipantes(agora) {
  const corte = new Date(agora);
  corte.setUTCMonth(corte.getUTCMonth() - MESES_PARTICIPANTES);
  return corte;
}

/**
 * npm run limpar-participantes (DATABASE.md 9.2):
 * - apaga o nome e a idade dos participantes dos workshops que foram há mais de 12 meses;
 * - cancela os pedidos pendentes com mais de 30 dias (canceladoPor: sistema). Um pedido
 *   pendente não ocupa vaga, por isso não há vagas a libertar.
 * Idempotente: correr de novo não altera nada.
 * @param {{ agora?: Date }} [opcoes]
 * @returns {Promise<{ participantesApagados: number, pendentesCancelados: number }>}
 */
export async function limparParticipantes({ agora = new Date() } = {}) {
  const workshopsAntigos = await Workshop.find({
    data: confiar({ $lt: corteParticipantes(agora) }),
  })
    .select('_id')
    .lean();
  const ids = workshopsAntigos.map((w) => w._id);

  // Direto na coleção: o esquema exige "participante" nos pedidos de workshop.
  const participantes = ids.length
    ? await Pedido.collection.updateMany(
        { tipo: 'workshop', workshopId: { $in: ids }, participante: { $exists: true } },
        { $unset: { participante: '' }, $set: { atualizadoEm: agora } },
      )
    : { modifiedCount: 0 };

  const pendentes = await Pedido.updateMany(
    {
      estado: 'pendente',
      criadoEm: confiar({ $lt: new Date(agora.getTime() - DIAS_PENDENTES * UM_DIA_MS) }),
    },
    { $set: { estado: 'cancelado', canceladoPor: 'sistema', decididoEm: agora } },
  );

  return {
    participantesApagados: participantes.modifiedCount,
    pendentesCancelados: pendentes.modifiedCount,
  };
}

/**
 * npm run eliminar-conta -- <email> (DATABASE.md 9.3), numa transação: anonimiza o utilizador,
 * apaga os participantes dos seus pedidos (o histórico financeiro fica), revoga os
 * certificados, retira os acessos e apaga os tokens de recuperação.
 * Só contas de aluno: uma administradora não se elimina por aqui.
 * @param {string} email
 * @param {{ agora?: Date }} [opcoes]
 */
export async function eliminarConta(email, { agora = new Date() } = {}) {
  const emailNormalizado = String(email ?? '')
    .trim()
    .toLowerCase();
  const utilizador = emailNormalizado
    ? await Utilizador.findOne({ email: emailNormalizado }).select('papel anonimizadoEm').lean()
    : null;
  if (!utilizador) {
    throw new ErroApp(404, 'NAO_ENCONTRADO', 'Não existe nenhuma conta com este e-mail.');
  }
  if (utilizador.papel !== 'aluno') {
    throw new ErroApp(
      422,
      'REGRA_NEGOCIO',
      'Esta conta é de administração: não pode ser eliminada por este comando.',
    );
  }
  if (utilizador.anonimizadoEm) {
    throw new ErroApp(409, 'ESTADO_INVALIDO', 'Esta conta já foi eliminada.');
  }

  const id = utilizador._id;
  // Uma palavra-passe aleatória que ninguém conhece: o hash fica válido mas inutilizável.
  const hashInutilizavel = await gerarHash(randomBytes(32).toString('hex'));
  const resultado = {};
  const sessao = await mongoose.startSession();
  try {
    await sessao.withTransaction(async () => {
      // Direto nas coleções: o esquema exige o telefone e o participante.
      await Utilizador.collection.updateOne(
        { _id: id },
        {
          $set: {
            nome: 'Conta eliminada',
            email: `eliminado-${id}@invalido.local`,
            hashPalavraPasse: hashInutilizavel,
            ativo: false,
            anonimizadoEm: agora,
            atualizadoEm: agora,
          },
          $unset: { telefone: '', ultimoAcessoEm: '' },
          $inc: { versaoToken: 1 },
        },
        { session: sessao },
      );
      resultado.pedidos = (
        await Pedido.collection.updateMany(
          { alunoId: id, participante: { $exists: true } },
          { $unset: { participante: '' }, $set: { atualizadoEm: agora } },
          { session: sessao },
        )
      ).modifiedCount;
      resultado.certificados = (
        await Certificado.updateMany(
          { alunoId: id, revogado: false },
          {
            $set: {
              revogado: true,
              revogadoEm: agora,
              motivoRevogacao: MOTIVO_CONTA_ELIMINADA,
            },
          },
          { session: sessao },
        )
      ).modifiedCount;
      // O nome também sai dos que já estavam revogados.
      await Certificado.updateMany(
        { alunoId: id },
        { $set: { nomeAluno: '—' } },
        { session: sessao },
      );
      resultado.inscricoes = (
        await Inscricao.updateMany(
          { alunoId: id, ativa: true },
          {
            $set: { ativa: false, retiradaEm: agora, motivoRetirada: MOTIVO_CONTA_ELIMINADA },
          },
          { session: sessao },
        )
      ).modifiedCount;
      resultado.tokens = (
        await TokenRecuperacao.deleteMany({ utilizadorId: id }, { session: sessao })
      ).deletedCount;
    });
  } finally {
    await sessao.endSession();
  }
  return { id: String(id), ...resultado };
}
