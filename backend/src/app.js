import { criarRotasAlunosAdmin } from './modulos/alunos/rotas.js';
import { criarRotasPainel } from './modulos/painel/rotas.js';
import { criarRotasCursosAluno } from './modulos/progresso/rotas.js';
import express, { Router } from 'express';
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
import {
  criarRotasConfiguracoesAdmin,
  criarRotasConfiguracoesPublicas,
} from './modulos/configuracoes/rotas.js';
import {
  criarRotasCursosAdmin,
  criarRotasCursosPublicas,
  criarRotasYoutube,
} from './modulos/cursos/rotas.js';
import { criarServicoYoutube } from './servicos/youtube.js';
import { criarRotasCatalogo } from './modulos/publico/rotas.js';
import {
  criarRotasEstadoCurso,
  criarRotasPedidosAdmin,
  criarRotasPedidosAluno,
} from './modulos/pedidos/rotas.js';
import { cachePublica, semCache } from './middleware/cache.js';
import {
  criarRotasCertificadosAdmin,
  criarRotasCertificadosAluno,
  criarRotasCertificadosPublicas,
} from './modulos/certificados/rotas.js';
import {
  criarRotasWorkshopsAdmin,
  criarRotasWorkshopsPublicas,
} from './modulos/workshops/rotas.js';

/**
 * Cria a aplicação Express sem a pôr a escutar (usado pelo servidor e pelos testes).
 * @param {ReturnType<import('./config.js').lerConfig>} config
 * @param {{
 *   servicoEmail?: { enviar: Function },
 *   servicoYoutube?: { validar: Function },
 *   montarRotas?: (app: import('express').Express, extras: { autenticacao: Function }) => void,
 * }} [opcoes]
 *   servicoEmail, servicoYoutube: substituem os serviços externos reais (testes).
 *   montarRotas: só para testes, rotas extra antes do 404 e do tratamento de erros.
 */
export function criarApp(
  config,
  {
    servicoEmail = criarServicoEmail(config),
    servicoYoutube = criarServicoYoutube(),
    montarRotas,
  } = {},
) {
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
      exposedHeaders: ['X-Id-Pedido', 'Retry-After', 'Content-Disposition'],
      maxAge: 600,
    }),
  );
  app.use(limites.geral());
  app.use(express.json({ limit: '100kb' }));

  const autenticacao = criarAutenticacao(config);

  app.use('/api/saude', criarRotasSaude(config));
  app.use('/api/auth', criarRotasAuth(config, { autenticacao, servicoEmail }));
  const eu = Router();
  eu.use(semCache, autenticacao);
  eu.use('/pedidos', criarRotasPedidosAluno());
  eu.use('/cursos', criarRotasEstadoCurso(), criarRotasCursosAluno());
  eu.use('/certificados', criarRotasCertificadosAluno(config));
  eu.use(criarRotasPerfil(config));
  app.use('/api/eu', eu);

  const publico = Router();
  publico.use(cachePublica);
  publico.use('/catalogo', criarRotasCatalogo());
  publico.use('/cursos', criarRotasCursosPublicas());
  publico.use('/workshops', criarRotasWorkshopsPublicas());
  publico.use('/configuracoes', criarRotasConfiguracoesPublicas());
  publico.use('/certificados', criarRotasCertificadosPublicas());
  app.use('/api/publico', publico);

  // Todo o router exige sessão de administradora, antes de qualquer rota (API.md 2.2).
  const admin = Router();
  admin.use(semCache, autenticacao, exigirAdmin);
  admin.use('/painel', criarRotasPainel());
  admin.use('/configuracoes', criarRotasConfiguracoesAdmin());
  admin.use('/cursos', criarRotasCursosAdmin());
  admin.use('/workshops', criarRotasWorkshopsAdmin());
  admin.use('/youtube', criarRotasYoutube(servicoYoutube));
  admin.use('/pedidos', criarRotasPedidosAdmin({ servicoEmail, config }));
  admin.use('/alunos', criarRotasAlunosAdmin());
  admin.use('/certificados', criarRotasCertificadosAdmin());
  app.use('/api/admin', admin);
  montarRotas?.(app, { autenticacao });

  app.use(naoEncontrado);
  app.use(tratarErros);
  return app;
}
