import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { idPedido } from './middleware/idPedido.js';
import { limitadorGeral } from './middleware/limites.js';
import { naoEncontrado, tratarErros } from './middleware/erros.js';
import { configurarRegisto } from './utilitarios/registo.js';
import { criarRotasSaude } from './modulos/saude/rotas.js';

/**
 * Cria a aplicação Express sem a pôr a escutar (usado pelo servidor e pelos testes).
 * @param {{ NODE_ENV: string, VERSAO_APP: string, CORS_ORIGENS: string[] }} config
 * @param {{ montarRotas?: (app: import('express').Express) => void }} [opcoes]
 *   montarRotas: só para testes, rotas extra antes do 404 e do tratamento de erros.
 */
export function criarApp(config, { montarRotas } = {}) {
  configurarRegisto({ silencioso: config.NODE_ENV === 'test' });

  const app = express();
  app.disable('x-powered-by');
  // O Render está à frente da API: o IP do cliente vem do primeiro proxy.
  app.set('trust proxy', 1);

  app.use(idPedido);
  app.use(helmet());
  app.use(
    cors({
      origin: config.CORS_ORIGENS,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      exposedHeaders: ['X-Id-Pedido', 'Retry-After'],
      maxAge: 600,
    }),
  );
  app.use(limitadorGeral());
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/saude', criarRotasSaude(config));
  montarRotas?.(app);

  app.use(naoEncontrado);
  app.use(tratarErros);
  return app;
}
