import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { ErroApp, MENSAGENS } from '../utilitarios/erros.js';
import { registar } from '../utilitarios/registo.js';

/** Índices únicos com código de erro próprio (API.md 1.4). */
const DUPLICADOS = {
  email: { codigo: 'EMAIL_JA_REGISTADO', mensagem: 'Já existe uma conta com este e-mail.' },
  slug: { codigo: 'SLUG_EM_USO', mensagem: 'Este endereço já está a ser usado.' },
};

/** @param {ZodError} erro */
function detalhesZod(erro) {
  return erro.issues.map((problema) => ({
    campo: problema.path.join('.') || (problema.keys ? problema.keys.join(', ') : ''),
    mensagem: problema.message,
  }));
}

/**
 * Converte qualquer erro numa resposta no formato do API.md 1.3.
 * @returns {{ estado: number, codigo: string, mensagem: string, detalhes?: unknown[] }}
 */
function converter(erro) {
  if (erro instanceof ErroApp) {
    return {
      estado: erro.estado,
      codigo: erro.codigo,
      mensagem: erro.message,
      detalhes: erro.detalhes,
    };
  }
  if (erro instanceof ZodError) {
    return {
      estado: 400,
      codigo: 'VALIDACAO',
      mensagem: MENSAGENS.VALIDACAO,
      detalhes: detalhesZod(erro),
    };
  }
  // Erros do body-parser do Express.
  if (erro?.type === 'entity.parse.failed') {
    return { estado: 400, codigo: 'JSON_INVALIDO', mensagem: MENSAGENS.JSON_INVALIDO };
  }
  if (erro?.type === 'entity.too.large') {
    return {
      estado: 413,
      codigo: 'CORPO_DEMASIADO_GRANDE',
      mensagem: MENSAGENS.CORPO_DEMASIADO_GRANDE,
    };
  }
  // Identificador com formato inválido: o recurso simplesmente não existe.
  if (erro instanceof mongoose.Error.CastError) {
    return { estado: 404, codigo: 'NAO_ENCONTRADO', mensagem: MENSAGENS.NAO_ENCONTRADO };
  }
  // optimisticConcurrency: outra gravação aconteceu entre ler e gravar.
  if (erro instanceof mongoose.Error.VersionError) {
    return {
      estado: 409,
      codigo: 'VERSAO_DESATUALIZADA',
      mensagem: MENSAGENS.VERSAO_DESATUALIZADA,
    };
  }
  if (erro instanceof mongoose.Error.ValidationError) {
    return {
      estado: 400,
      codigo: 'VALIDACAO',
      mensagem: MENSAGENS.VALIDACAO,
      detalhes: Object.values(erro.errors).map((campo) => ({
        campo: campo.path,
        mensagem: 'Valor inválido.',
      })),
    };
  }
  if (erro?.code === 11000) {
    const campo = Object.keys(erro.keyPattern ?? {})[0];
    const conhecido = DUPLICADOS[campo];
    return conhecido
      ? { estado: 409, ...conhecido }
      : { estado: 409, codigo: 'CONFLITO', mensagem: MENSAGENS.CONFLITO };
  }
  if (
    erro instanceof mongoose.Error.MongooseServerSelectionError ||
    erro?.name === 'MongoServerSelectionError' ||
    erro?.name === 'MongoNotConnectedError'
  ) {
    return { estado: 503, codigo: 'INDISPONIVEL', mensagem: MENSAGENS.INDISPONIVEL };
  }
  return { estado: 500, codigo: 'ERRO_INTERNO', mensagem: MENSAGENS.ERRO_INTERNO };
}

/** Rota inexistente. */
export function naoEncontrado(_req, _res, next) {
  next(new ErroApp(404, 'NAO_ENCONTRADO', MENSAGENS.NAO_ENCONTRADO));
}

/**
 * Middleware central de erros (ARCHITECTURE 11.1). Nunca devolve stack traces,
 * nomes de coleções nem mensagens internas.
 */
// O Express reconhece um tratador de erros pelos 4 argumentos.
export function tratarErros(erro, req, res, next) {
  if (res.headersSent) return next(erro);

  const { estado, codigo, mensagem, detalhes } = converter(erro);

  if (estado >= 500) {
    registar('erro', 'erro no pedido', {
      idPedido: req.idPedido,
      codigo,
      tipo: erro?.name,
      // A pilha fica nos registos do servidor; nunca vai na resposta.
      pilha: erro?.stack,
    });
  }

  // Respostas de erro nunca ficam em cache (mesmo nas rotas públicas).
  res.setHeader('Cache-Control', 'no-store');
  const corpo = { codigo, mensagem, idPedido: req.idPedido };
  if (detalhes?.length) corpo.detalhes = detalhes;
  res.status(estado).json({ erro: corpo });
}
