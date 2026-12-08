import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { ErroApp, MENSAGENS } from '../utilitarios/erros.js';

const MINUTO = 60 * 1000;
const HORA = 60 * MINUTO;

/** Chaves dos limitadores. O IPv6 é agrupado por sub-rede (ipKeyGenerator). */
export const CHAVES = {
  ip: (req) => ipKeyGenerator(req.ip),
  ipEEmail: (req) =>
    `${ipKeyGenerator(req.ip)}|${String(req.body?.email ?? '')
      .trim()
      .toLowerCase()}`,
  email: (req) =>
    `email|${String(req.body?.email ?? '')
      .trim()
      .toLowerCase()}`,
  utilizador: (req) => `utilizador|${req.utilizador?.id ?? ipKeyGenerator(req.ip)}`,
};

/**
 * Fábrica de limitadores (API.md 9). Em excesso: 429 LIMITE_EXCEDIDO com Retry-After.
 * Cada chamada cria um contador próprio em memória (uma só instância no Render).
 * @param {{ janelaMs: number, maximo: number, chave?: (req) => string, ignorar?: (req) => boolean }} opcoes
 */
export function criarLimitador({ janelaMs, maximo, chave = CHAVES.ip, ignorar }) {
  return rateLimit({
    windowMs: janelaMs,
    limit: maximo,
    keyGenerator: chave,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: ignorar,
    handler: (req, res, next, opcoes) => {
      const segundos = Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000);
      res.setHeader(
        'Retry-After',
        String(Number.isFinite(segundos) && segundos > 0 ? segundos : opcoes.windowMs / 1000),
      );
      next(new ErroApp(429, 'LIMITE_EXCEDIDO', MENSAGENS.LIMITE_EXCEDIDO));
    },
  });
}

/** Limites por rota (API.md 9). Funções: cada app/teste recebe contadores novos. */
export const limites = {
  geral: () =>
    criarLimitador({
      janelaMs: 15 * MINUTO,
      maximo: 300,
      ignorar: (req) => req.path === '/api/saude',
    }),
  entrar: () => criarLimitador({ janelaMs: 15 * MINUTO, maximo: 10, chave: CHAVES.ipEEmail }),
  registo: () => criarLimitador({ janelaMs: HORA, maximo: 5 }),
  recuperarIp: () => criarLimitador({ janelaMs: HORA, maximo: 5 }),
  recuperarEmail: () => criarLimitador({ janelaMs: HORA, maximo: 3, chave: CHAVES.email }),
  redefinir: () => criarLimitador({ janelaMs: HORA, maximo: 10 }),
  mudarPalavraPasse: () => criarLimitador({ janelaMs: HORA, maximo: 10, chave: CHAVES.utilizador }),
  pedidos: () => criarLimitador({ janelaMs: HORA, maximo: 20, chave: CHAVES.utilizador }),
  certificados: () => criarLimitador({ janelaMs: 15 * MINUTO, maximo: 30 }),
};
