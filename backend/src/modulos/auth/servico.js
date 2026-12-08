import { createHash, randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { Utilizador } from '../utilizadores/modelo.js';
import { gerarHash, verificarPalavraPasse } from '../utilizadores/palavrasPasse.js';
import { TokenRecuperacao } from './modeloTokenRecuperacao.js';
import { emailRecuperacao } from '../../servicos/modelosEmail.js';
import { ErroApp } from '../../utilitarios/erros.js';
import { mascararEmail, registar } from '../../utilitarios/registo.js';

const VALIDADE_RECUPERACAO_MS = 60 * 60 * 1000;

const sha256 = (texto) => createHash('sha256').update(texto).digest('hex');

/** @param {{ nome, email, telefone, palavraPasse }} dados já validados */
export async function criarConta(dados) {
  const utilizador = await Utilizador.create({
    nome: dados.nome,
    email: dados.email,
    telefone: dados.telefone,
    hashPalavraPasse: await gerarHash(dados.palavraPasse),
    privacidadeAceiteEm: new Date(),
  });
  return utilizador;
}

/**
 * Entrar (API.md 4): mensagem e tempo iguais para e-mail inexistente e palavra-passe errada.
 * "Conta desativada" só é revelado depois de a palavra-passe estar certa.
 */
export async function entrar({ email, palavraPasse }) {
  const utilizador = await Utilizador.findOne({ email }).select('+hashPalavraPasse');
  const certa = await verificarPalavraPasse(palavraPasse, utilizador?.hashPalavraPasse);
  if (!utilizador || !certa) {
    throw new ErroApp(401, 'CREDENCIAIS_INVALIDAS', 'E-mail ou palavra-passe incorretos.');
  }
  if (!utilizador.ativo || utilizador.anonimizadoEm) {
    throw new ErroApp(
      403,
      'CONTA_DESATIVADA',
      'Esta conta está desativada. Fale connosco pelo WhatsApp se precisar de ajuda.',
    );
  }
  await Utilizador.updateOne({ _id: utilizador._id }, { $set: { ultimoAcessoEm: new Date() } });
  return utilizador;
}

/**
 * Recuperar (API.md 4): o resultado nunca é revelado a quem pede.
 * O e-mail é enviado sem esperar pela resposta do Brevo; uma falha fica só nos registos.
 * @param {{ email: string }} dados
 * @param {{ URL_SITE: string }} config
 * @param {{ enviar: Function }} servicoEmail
 * @returns {Promise<Promise<void> | null>} o envio em curso, ou null se não há conta ativa
 */
export async function pedirRecuperacao({ email }, config, servicoEmail) {
  const utilizador = await Utilizador.findOne({ email, ativo: true, anonimizadoEm: null })
    .select('nome email')
    .lean();
  if (!utilizador) return null;

  const token = randomBytes(32).toString('base64url');
  await TokenRecuperacao.deleteMany({ utilizadorId: utilizador._id });
  await TokenRecuperacao.create({
    utilizadorId: utilizador._id,
    hashToken: sha256(token),
    expiraEm: new Date(Date.now() + VALIDADE_RECUPERACAO_MS),
  });

  const link = `${config.URL_SITE}/redefinir?token=${token}`;
  const mensagem = emailRecuperacao({ nome: utilizador.nome, link });
  return servicoEmail
    .enviar({ para: { email: utilizador.email, nome: utilizador.nome }, ...mensagem })
    .catch((erro) => {
      registar('erro', 'falha ao enviar e-mail de recuperação', {
        para: mascararEmail(utilizador.email),
        motivo: erro?.message,
      });
    });
}

/**
 * Redefinir (API.md 4): token de uso único e válido; termina todas as sessões.
 * @param {{ token: string, palavraPasse: string }} dados
 */
export async function redefinir({ token, palavraPasse }) {
  const agora = new Date();
  // Marcar como usado de forma atómica: dois pedidos com o mesmo token não passam ambos.
  const registo = await TokenRecuperacao.findOneAndUpdate(
    // sanitizeFilter está ativo: operadores escritos aqui têm de ser marcados como confiáveis.
    { hashToken: sha256(token), usadoEm: null, expiraEm: mongoose.trusted({ $gt: agora }) },
    { $set: { usadoEm: agora } },
  ).lean();
  if (!registo) {
    throw new ErroApp(
      400,
      'TOKEN_INVALIDO',
      'Este link já não é válido. Peça um novo link para redefinir a palavra-passe.',
    );
  }
  await Utilizador.updateOne(
    { _id: registo.utilizadorId },
    { $set: { hashPalavraPasse: await gerarHash(palavraPasse) }, $inc: { versaoToken: 1 } },
  );
}
