import { Router } from 'express';

/**
 * GET /api/saude: provisório (T1.2). Em F2 (T2.7) passa a verificar a base de dados.
 * @param {{ VERSAO_APP: string }} config
 */
export function criarRotasSaude(config) {
  const rotas = Router();
  rotas.get('/', (_req, res) => {
    res.json({ dados: { estado: 'ok', versao: config.VERSAO_APP } });
  });
  return rotas;
}
