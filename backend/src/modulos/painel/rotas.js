import { Router } from 'express';
import { obterPainel } from './servico.js';

/** GET /api/admin/painel (API.md 7). Montado em /api/admin/painel. */
export function criarRotasPainel() {
  const rotas = Router();
  rotas.get('/', async (req, res) => {
    res.json({ dados: await obterPainel() });
  });
  return rotas;
}
