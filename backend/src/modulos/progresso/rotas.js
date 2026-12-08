import { Router } from 'express';
import { z } from 'zod';
import { validar } from '../../middleware/validar.js';
import * as servico from './servico.js';

// O slug e o id da aula são verificados no serviço: um valor impossível é um 404.
const esquemaParametros = z.strictObject({
  slug: z.string().max(100),
  aulaId: z.string().max(40).optional(),
});
const esquemaUltimaAula = z.strictObject({ aulaId: z.string().max(40) });

/**
 * Cursos do aluno e progresso (API.md 6). Montado em /api/eu/cursos, depois da autenticação.
 * GET /:slug/estado continua nas rotas dos pedidos.
 */
export function criarRotasCursosAluno() {
  const rotas = Router();
  const comParametros = validar({ params: esquemaParametros });

  rotas.get('/', async (req, res) => {
    res.json({ dados: await servico.listarCursosAluno(req.utilizador.id) });
  });

  rotas.get('/:slug', comParametros, async (req, res) => {
    res.json({ dados: await servico.obterCursoAluno(req.utilizador, req.params.slug) });
  });

  rotas.put('/:slug/aulas/:aulaId/concluida', comParametros, async (req, res) => {
    const { slug, aulaId } = req.params;
    res.json({ dados: await servico.marcarAula(req.utilizador, slug, aulaId, true) });
  });

  rotas.delete('/:slug/aulas/:aulaId/concluida', comParametros, async (req, res) => {
    const { slug, aulaId } = req.params;
    res.json({ dados: await servico.marcarAula(req.utilizador, slug, aulaId, false) });
  });

  rotas.put(
    '/:slug/ultima-aula',
    validar({ params: esquemaParametros, body: esquemaUltimaAula }),
    async (req, res) => {
      await servico.guardarUltimaAula(req.utilizador, req.params.slug, req.body.aulaId);
      res.status(204).end();
    },
  );

  return rotas;
}
