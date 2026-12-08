import mongoose from 'mongoose';
import { Utilizador } from '../modulos/utilizadores/modelo.js';
import { verificarToken } from '../utilitarios/tokens.js';
import { ErroApp } from '../utilitarios/erros.js';

const naoAutenticado = () =>
  new ErroApp(401, 'NAO_AUTENTICADO', 'A sua sessão terminou. Entre de novo para continuar.');

/**
 * Exige um JWT válido de um utilizador ativo com a mesma versaoToken (ARCHITECTURE 7.3).
 * O papel vem sempre da base de dados, nunca do token. Define req.utilizador.
 * @param {{ JWT_SECRET: string }} config
 */
export function criarAutenticacao(config) {
  return async function autenticacao(req, _res, next) {
    const [tipo, token] = (req.get('Authorization') ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) return next(naoAutenticado());

    const conteudo = verificarToken(token, config);
    if (!conteudo || !mongoose.isValidObjectId(conteudo.sub)) return next(naoAutenticado());

    const utilizador = await Utilizador.findById(conteudo.sub)
      .select('nome email telefone papel ativo versaoToken criadoEm anonimizadoEm')
      .lean();
    if (
      !utilizador ||
      !utilizador.ativo ||
      utilizador.anonimizadoEm ||
      utilizador.versaoToken !== conteudo.v
    ) {
      return next(naoAutenticado());
    }

    req.utilizador = { ...utilizador, id: String(utilizador._id) };
    next();
  };
}

/** Só para papel = admin (aplicado a todo o router /api/admin). */
export function exigirAdmin(req, _res, next) {
  if (req.utilizador?.papel !== 'admin') {
    return next(new ErroApp(403, 'SEM_PERMISSAO', 'Não tem permissão para aceder a esta área.'));
  }
  next();
}
