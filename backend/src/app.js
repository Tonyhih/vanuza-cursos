import express from 'express';
import { criarRotasSaude } from './modulos/saude/rotas.js';

/**
 * Cria a aplicação Express sem a pôr a escutar (usado pelo servidor e pelos testes).
 * @param {{ VERSAO_APP: string }} config
 */
export function criarApp(config) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/saude', criarRotasSaude(config));

  // Rota inexistente: mesmo formato de erro do API.md 1.3.
  // O middleware central de erros chega na tarefa T2.2.
  app.use((_req, res) => {
    res.status(404).json({
      erro: { codigo: 'NAO_ENCONTRADO', mensagem: 'O recurso pedido não existe.' },
    });
  });

  return app;
}
