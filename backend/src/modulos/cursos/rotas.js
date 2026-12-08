import { Router } from 'express';
import { validar } from '../../middleware/validar.js';
import {
  esquemaCriarCurso,
  esquemaEditarCurso,
  esquemaEstadoCurso,
  esquemaIdCurso,
  esquemaListaCursos,
  esquemaValidarYoutube,
} from './esquemas.js';
import { cursoAdmin, cursoResumoAdmin } from './modelo.js';
import * as servico from './servico.js';
import { extrairIdYoutube } from '../../servicos/youtube.js';
import { ErroApp, MENSAGENS } from '../../utilitarios/erros.js';

/** /api/admin/cursos (API.md 7). */
export function criarRotasCursosAdmin() {
  const rotas = Router();
  const comId = validar({ params: esquemaIdCurso });

  rotas.get('/', validar({ query: esquemaListaCursos }), async (req, res) => {
    const linhas = await servico.listarCursos(req.query);
    res.json({
      dados: linhas.map(({ curso, inscricoesAtivas }) => cursoResumoAdmin(curso, inscricoesAtivas)),
    });
  });

  rotas.post('/', validar({ body: esquemaCriarCurso }), async (req, res) => {
    res.status(201).json({ dados: cursoAdmin(await servico.criarCurso(req.body)) });
  });

  rotas.get('/:id', comId, async (req, res) => {
    res.json({ dados: cursoAdmin(await servico.obterCursoAdmin(req.params.id)) });
  });

  rotas.put('/:id', comId, validar({ body: esquemaEditarCurso }), async (req, res) => {
    res.json({ dados: cursoAdmin(await servico.editarCurso(req.params.id, req.body)) });
  });

  rotas.patch('/:id/estado', comId, validar({ body: esquemaEstadoCurso }), async (req, res) => {
    res.json({ dados: cursoAdmin(await servico.mudarEstadoCurso(req.params.id, req.body)) });
  });

  rotas.delete('/:id', comId, async (req, res) => {
    await servico.apagarCurso(req.params.id);
    res.status(204).end();
  });

  return rotas;
}

/**
 * POST /api/admin/youtube/validar (API.md 7).
 * @param {{ validar: (id: string) => Promise<object> }} servicoYoutube
 */
export function criarRotasYoutube(servicoYoutube) {
  const rotas = Router();
  rotas.post('/validar', validar({ body: esquemaValidarYoutube }), async (req, res) => {
    const id = extrairIdYoutube(req.body.url);
    if (!id) {
      throw new ErroApp(400, 'VALIDACAO', MENSAGENS.VALIDACAO, [
        { campo: 'url', mensagem: 'Indique um link válido do YouTube.' },
      ]);
    }
    res.json({ dados: await servicoYoutube.validar(id) });
  });
  return rotas;
}
