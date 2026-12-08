// Preparação da produção no deploy (T14.1): o Render não tem consola no plano gratuito e a
// base do Atlas só aceita ligações da API. Por isso a administradora e o WhatsApp inicial
// são criados no build, a partir de variáveis de ambiente que se apagam a seguir.
import mongoose from 'mongoose';
import { esquemaEmail, esquemaTelefone } from '../utilizadores/esquemas.js';
import { Utilizador } from '../utilizadores/modelo.js';
import { criarAdministradora } from '../utilizadores/servico.js';
import { Configuracoes, ID_CONFIGURACOES } from '../configuracoes/modelo.js';
import { obterConfiguracoes } from '../configuracoes/servico.js';
import { ErroApp } from '../../utilitarios/erros.js';

const CAMPOS_ADMIN = ['ADMIN_NOME', 'ADMIN_EMAIL', 'ADMIN_TELEFONE', 'ADMIN_PALAVRA_PASSE'];

/**
 * Cria a administradora se ADMIN_EMAIL estiver definido e a conta ainda não existir.
 * Uma conta que já existe nunca é alterada (nem a palavra-passe).
 * @param {Record<string, string | undefined>} ambiente
 * @returns {Promise<'sem-dados' | 'existente' | 'criada'>}
 */
export async function garantirAdministradora(ambiente) {
  if (!ambiente.ADMIN_EMAIL?.trim()) return 'sem-dados';
  const email = esquemaEmail.parse(ambiente.ADMIN_EMAIL);
  if (await Utilizador.exists({ email })) return 'existente';
  const emFalta = CAMPOS_ADMIN.filter((campo) => !ambiente[campo]?.trim());
  if (emFalta.length) {
    throw new ErroApp(
      422,
      'REGRA_NEGOCIO',
      `Para criar a administradora faltam: ${emFalta.join(', ')}.`,
    );
  }
  await criarAdministradora({
    nome: ambiente.ADMIN_NOME,
    email,
    telefone: ambiente.ADMIN_TELEFONE,
    palavraPasse: ambiente.ADMIN_PALAVRA_PASSE,
  });
  return 'criada';
}

/**
 * Grava o WhatsApp de WHATSAPP_INICIAL se as configurações ainda não tiverem nenhum.
 * Depois de definido, quem manda é Admin › Configurações: o deploy não o volta a mudar.
 * @param {Record<string, string | undefined>} ambiente
 * @returns {Promise<'sem-dados' | 'existente' | 'definido'>}
 */
export async function garantirWhatsapp(ambiente) {
  if (!ambiente.WHATSAPP_INICIAL?.trim()) return 'sem-dados';
  const whatsapp = esquemaTelefone.parse(ambiente.WHATSAPP_INICIAL);
  const atuais = await obterConfiguracoes();
  if (atuais.whatsapp) return 'existente';
  await Configuracoes.updateOne(
    { _id: ID_CONFIGURACOES, whatsapp: mongoose.trusted({ $exists: false }) },
    { $set: { whatsapp }, $inc: { __v: 1 } },
  );
  return 'definido';
}
