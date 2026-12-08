import { ErroApp, MENSAGENS } from '../../utilitarios/erros.js';
import { CONFIGURACOES_PADRAO, Configuracoes, ID_CONFIGURACOES } from './modelo.js';

/**
 * Lê o documento único; se ainda não existir (base nova sem migração), cria-o com os
 * valores por omissão.
 */
export async function obterConfiguracoes() {
  const existente = await Configuracoes.findById(ID_CONFIGURACOES).lean();
  if (existente) return existente;
  return Configuracoes.findOneAndUpdate(
    { _id: ID_CONFIGURACOES },
    { $setOnInsert: { ...CONFIGURACOES_PADRAO, __v: 0 } },
    { upsert: true, returnDocument: 'after', lean: true, setDefaultsOnInsert: false },
  );
}

/**
 * Substitui as configurações se a versão ainda for a lida pela administradora
 * (DATABASE.md 7: edição concorrente → 409).
 * @param {object} dados validados por esquemaConfiguracoes
 * @param {string} utilizadorId
 */
export async function substituirConfiguracoes({ versao, ...dados }, utilizadorId) {
  await obterConfiguracoes();
  const $set = { ...dados, atualizadoPor: utilizadorId };
  const $unset = dados.whatsapp ? {} : { whatsapp: 1 };
  const atualizado = await Configuracoes.findOneAndUpdate(
    { _id: ID_CONFIGURACOES, __v: versao },
    { $set, $unset, $inc: { __v: 1 } },
    { returnDocument: 'after', lean: true, runValidators: true },
  );
  if (!atualizado) {
    throw new ErroApp(409, 'VERSAO_DESATUALIZADA', MENSAGENS.VERSAO_DESATUALIZADA);
  }
  return atualizado;
}
