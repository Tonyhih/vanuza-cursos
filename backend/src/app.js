import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { idPedido } from './middleware/idPedido.js';
import { limites } from './middleware/limites.js';
import { naoEncontrado, tratarErros } from './middleware/erros.js';
import { criarAutenticacao, exigirAdmin } from './middleware/autenticacao.js';
import { configurarRegisto } from './utilitarios/registo.js';
import { configurarPalavrasPasse } from './modulos/utilizadores/palavrasPasse.js';
import { criarServicoEmail } from './servicos/email.js';
import { criarRotasSaude } from './modulos/saude/rotas.js';
import { criarRotasAuth } from './modulos/auth/rotas.js';
import { criarRotasPerfil } from './modulos/utilizadores/rotas.js';

/**
 * Cria a aplicação Express sem a pôr a escutar (usado pelo servidor e pelos testes).
 * @param {ReturnType<import('./config.js').lerConfig>} config
 * @param {{
 *   servicoEmail?: { enviar: Function },
 *   montarRotas?: (app: import('express').Express, extras: { autenticacao: Function }) => void,
 * }} [opcoes]
 *   servicoEmail: substitui o envio real (testes).
 *   montarRotas: só para testes, rotas extra antes do 404 e do tratamento de erros.
 */
export function criarApp(config, { servicoEmail = criarServicoEmail(config), montarRotas } = {}) {
  const emTeste = config.NODE_ENV === 'test';
  configurarRegisto({ silencioso: emTeste });
  // bcrypt com custo 12 em produção; nos testes, custo mínimo para correrem depressa.
  configurarPalavrasPasse({ custo: emTeste ? 4 : 12 });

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
  app.use(limites.geral());
  app.use(express.json({ limit: '100kb' }));

  const autenticacao = criarAutenticacao(config);

  app.use('/api/saude', criarRotasSaude(config));
  app.use('/api/auth', criarRotasAuth(config, { autenticacao, servicoEmail }));
  app.use('/api/eu', autenticacao, criarRotasPerfil(config));
  // As rotas da administração chegam em F5; o router já exige sessão de admin.
  app.use('/api/admin', autenticacao, exigirAdmin);
  montarRotas?.(app, { autenticacao });

  app.use(naoEncontrado);
  app.use(tratarErros);
  return app;
}
