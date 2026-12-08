import { Router } from 'express';
import { validar } from '../../middleware/validar.js';
import {
  esquemaAtivo,
  esquemaConcederAcesso,
  esquemaIdAluno,
  esquemaIdAlunoCurso,
  esquemaListaAlunos,
  esquemaRetirarAcesso,
} from './esquemas.js';
import * as servico from './servico.js';

/** Alunos e acessos (API.md 7). Montado em /api/admin/alunos. */
export function criarRotasAlunosAdmin() {
  const rotas = Router();
  const comId = validar({ params: esquemaIdAluno });

  rotas.get('/', validar({ query: esquemaListaAlunos }), async (req, res) => {
    res.json(await servico.listarAlunos(req.query));
  });

  rotas.get('/:id', comId, async (req, res) => {
    res.json({ dados: await servico.obterAluno(req.params.id) });
  });

  rotas.patch('/:id', validar({ params: esquemaIdAluno, body: esquemaAtivo }), async (req, res) => {
    res.json({ dados: await servico.mudarAtivo(req.params.id, req.body) });
  });

  rotas.post(
    '/:id/acessos',
    validar({ params: esquemaIdAluno, body: esquemaConcederAcesso }),
    async (req, res) => {
      const { criada, inscricao } = await servico.concederAcesso(
        req.params.id,
        req.body,
        req.utilizador.id,
      );
      res.status(criada ? 201 : 200).json({ dados: inscricao });
    },
  );

  rotas.post(
    '/:id/acessos/:cursoId/retirar',
    validar({ params: esquemaIdAlunoCurso, body: esquemaRetirarAcesso }),
    async (req, res) => {
      const { id, cursoId } = req.params;
      res.json({ dados: await servico.retirarAcesso(id, cursoId, req.body, req.utilizador.id) });
    },
  );

  return rotas;
}
