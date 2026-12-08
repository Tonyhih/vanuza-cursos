import { Router } from 'express';
import { validar } from '../../middleware/validar.js';
import { limites } from '../../middleware/limites.js';
import { emitirToken } from '../../utilitarios/tokens.js';
import { esquemaMudarPalavraPasse, esquemaPerfil } from './esquemas.js';
import * as servico from './servico.js';

/**
 * Perfil e sessões do próprio utilizador (API.md 6). Montado em /api/eu, depois da autenticação.
 * @param {object} config
 */
export function criarRotasPerfil(config) {
  const rotas = Router();

  rotas.patch('/perfil', validar({ body: esquemaPerfil }), async (req, res) => {
    res.json({ dados: await servico.atualizarPerfil(req.utilizador.id, req.body) });
  });

  rotas.put(
    '/palavra-passe',
    limites.mudarPalavraPasse(),
    validar({ body: esquemaMudarPalavraPasse }),
    async (req, res) => {
      const sessao = await servico.mudarPalavraPasse(req.utilizador.id, req.body);
      res.json({ dados: { token: emitirToken(sessao, config) } });
    },
  );

  rotas.post('/sair-todas', async (req, res) => {
    await servico.sairDeTodas(req.utilizador.id);
    res.status(204).end();
  });

  return rotas;
}
