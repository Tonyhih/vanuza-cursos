import { Router } from 'express';
import { validar } from '../../middleware/validar.js';
import { esquemaConfiguracoes } from './esquemas.js';
import { configuracoesAdmin, configuracoesPublicas } from './modelo.js';
import { obterConfiguracoes, substituirConfiguracoes } from './servico.js';

/** GET /api/publico/configuracoes (API.md 5). */
export function criarRotasConfiguracoesPublicas() {
  const rotas = Router();
  rotas.get('/', async (_req, res) => {
    res.json({ dados: configuracoesPublicas(await obterConfiguracoes()) });
  });
  return rotas;
}

/** GET/PUT /api/admin/configuracoes (API.md 7). */
export function criarRotasConfiguracoesAdmin() {
  const rotas = Router();
  rotas.get('/', async (_req, res) => {
    res.json({ dados: configuracoesAdmin(await obterConfiguracoes()) });
  });
  rotas.put('/', validar({ body: esquemaConfiguracoes }), async (req, res) => {
    const atualizado = await substituirConfiguracoes(req.body, req.utilizador.id);
    res.json({ dados: configuracoesAdmin(atualizado) });
  });
  return rotas;
}
