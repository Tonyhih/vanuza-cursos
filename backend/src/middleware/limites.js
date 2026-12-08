import { rateLimit } from 'express-rate-limit';
import { ErroApp, MENSAGENS } from '../utilitarios/erros.js';

/**
 * Fábrica de limitadores por IP (ARCHITECTURE 9: entrar 10/15 min, registo 5/hora…).
 * Em excesso, responde 429 LIMITE_EXCEDIDO com o cabeçalho Retry-After.
 * @param {{ janelaMs: number, maximo: number, ignorar?: (req) => boolean }} opcoes
 */
export function criarLimitador({ janelaMs, maximo, ignorar }) {
  return rateLimit({
    windowMs: janelaMs,
    limit: maximo,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: ignorar,
    handler: (req, res, next, opcoes) => {
      const segundos = Math.max(1, Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000));
      res.setHeader(
        'Retry-After',
        String(Number.isFinite(segundos) ? segundos : opcoes.windowMs / 1000),
      );
      next(new ErroApp(429, 'LIMITE_EXCEDIDO', MENSAGENS.LIMITE_EXCEDIDO));
    },
  });
}

/** Limite geral: 300 pedidos por 15 minutos por IP. /api/saude fica de fora (API.md 3). */
export function limitadorGeral() {
  return criarLimitador({
    janelaMs: 15 * 60 * 1000,
    maximo: 300,
    ignorar: (req) => req.path === '/api/saude',
  });
}
