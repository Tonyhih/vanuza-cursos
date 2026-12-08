import { z } from 'zod';
import { Utilizador, utilizadorProprio } from './modelo.js';
import { gerarHash, verificarPalavraPasse } from './palavrasPasse.js';
import { esquemaEmail, esquemaNome, esquemaPalavraPasse, esquemaTelefone } from './esquemas.js';
import { ErroApp } from '../../utilitarios/erros.js';

const ERRO_CREDENCIAIS = () =>
  new ErroApp(401, 'CREDENCIAIS_INVALIDAS', 'A palavra-passe atual não está correta.');

/**
 * @param {string} id
 * @param {{ nome?: string, telefone?: string }} alteracoes
 */
export async function atualizarPerfil(id, alteracoes) {
  const utilizador = await Utilizador.findByIdAndUpdate(
    id,
    { $set: alteracoes },
    { returnDocument: 'after', runValidators: true },
  ).lean();
  if (!utilizador) throw new ErroApp(404, 'NAO_ENCONTRADO', 'O recurso pedido não existe.');
  return utilizadorProprio(utilizador);
}

/**
 * Muda a palavra-passe e termina todas as outras sessões (versaoToken + 1).
 * @returns {Promise<{ id: string, versaoToken: number }>} dados para o novo token
 */
export async function mudarPalavraPasse(id, { palavraPasseAtual, novaPalavraPasse }) {
  const utilizador = await Utilizador.findById(id).select('+hashPalavraPasse');
  if (!utilizador) throw ERRO_CREDENCIAIS();
  if (!(await verificarPalavraPasse(palavraPasseAtual, utilizador.hashPalavraPasse))) {
    throw ERRO_CREDENCIAIS();
  }
  const atualizado = await Utilizador.findByIdAndUpdate(
    id,
    { $set: { hashPalavraPasse: await gerarHash(novaPalavraPasse) }, $inc: { versaoToken: 1 } },
    { returnDocument: 'after' },
  ).lean();
  return { id: String(atualizado._id), versaoToken: atualizado.versaoToken };
}

/** Termina todas as sessões do utilizador. */
export async function sairDeTodas(id) {
  await Utilizador.updateOne({ _id: id }, { $inc: { versaoToken: 1 } });
}

const esquemaAdmin = z.strictObject({
  nome: esquemaNome,
  email: esquemaEmail,
  telefone: esquemaTelefone,
  palavraPasse: esquemaPalavraPasse,
});

/**
 * Cria uma administradora (npm run criar-admin). Recusa e-mails já registados.
 * @param {{ nome: string, email: string, telefone: string, palavraPasse: string }} dados
 */
export async function criarAdministradora(dados) {
  const { nome, email, telefone, palavraPasse } = esquemaAdmin.parse(dados);
  if (await Utilizador.exists({ email })) {
    throw new ErroApp(409, 'EMAIL_JA_REGISTADO', 'Já existe uma conta com este e-mail.');
  }
  const admin = await Utilizador.create({
    nome,
    email,
    telefone,
    hashPalavraPasse: await gerarHash(palavraPasse),
    papel: 'admin',
    privacidadeAceiteEm: new Date(),
  });
  return utilizadorProprio(admin);
}
