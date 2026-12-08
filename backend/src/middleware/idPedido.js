import { randomUUID } from 'node:crypto';
import { registar } from '../utilitarios/registo.js';

/**
 * Dá a cada pedido um identificador (cabeçalho X-Id-Pedido, ARCHITECTURE 11.1)
 * e regista-o no fim: método, rota (sem query string), estado e duração.
 * O identificador é sempre gerado aqui; nunca se aceita um vindo do cliente.
 */
export function idPedido(req, res, next) {
  const inicio = process.hrtime.bigint();
  req.idPedido = randomUUID();
  res.setHeader('X-Id-Pedido', req.idPedido);

  res.on('finish', () => {
    const duracaoMs = Number(process.hrtime.bigint() - inicio) / 1e6;
    registar(res.statusCode >= 500 ? 'erro' : 'info', 'pedido', {
      idPedido: req.idPedido,
      metodo: req.method,
      // originalUrl: req.path é relativo ao router quando a resposta termina.
      rota: req.originalUrl.split('?')[0],
      estado: res.statusCode,
      duracaoMs: Math.round(duracaoMs),
    });
  });

  next();
}
