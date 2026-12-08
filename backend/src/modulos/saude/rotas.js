import { Router } from 'express';
import { bdResponde } from '../../bd.js';

/**
 * GET /api/saude (API.md 3): estado da API e da base de dados. Sem autenticação nem limite.
 * @param {{ VERSAO_APP: string }} config
 */
export function criarRotasSaude(config) {
  const rotas = Router();
  rotas.get('/', async (_req, res) => {
    const ligada = await bdResponde();
    res.setHeader('Cache-Control', 'no-store');
    res.status(ligada ? 200 : 503).json({
      dados: {
        estado: ligada ? 'ok' : 'degradado',
        bd: ligada ? 'ligada' : 'desligada',
        versao: config.VERSAO_APP,
      },
    });
  });
  return rotas;
}
