import { Router } from 'express';
import { z } from 'zod';
import { limites } from '../../middleware/limites.js';
import { validar } from '../../middleware/validar.js';
import { camposPaginacao } from '../../utilitarios/paginacao.js';
import * as servico from './servico.js';

// O formato do código verifica-se no serviço (aceita minúsculas e espaços): 400 se impossível.
const esquemaCodigo = z.strictObject({ codigo: z.string().max(40) });
const esquemaPesquisa = z.strictObject({ ...camposPaginacao, q: z.string().max(80).optional() });
const esquemaRevogar = z.strictObject({ motivo: z.string().trim().min(3).max(300) });

/** /api/eu/certificados (API.md 6): os do aluno e o PDF. Montado depois da autenticação. */
export function criarRotasCertificadosAluno(config) {
  const rotas = Router();

  rotas.get('/', async (req, res) => {
    res.json({ dados: await servico.listarCertificadosAluno(req.utilizador.id) });
  });

  rotas.get('/:codigo/pdf', validar({ params: esquemaCodigo }), async (req, res) => {
    const { pdf, nomeFicheiro } = await servico.pdfCertificado(
      req.utilizador,
      req.params.codigo,
      config,
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${nomeFicheiro}"`);
    res.setHeader('Content-Length', String(pdf.length));
    res.end(pdf);
  });

  return rotas;
}

/**
 * GET /api/publico/certificados/:codigo (API.md 5), com limite de taxa próprio contra a
 * adivinhação de códigos. Sem cache: uma revogação vê-se logo.
 */
export function criarRotasCertificadosPublicas() {
  const rotas = Router();
  rotas.get(
    '/:codigo',
    limites.certificados(),
    validar({ params: esquemaCodigo }),
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ dados: await servico.verificarCertificado(req.params.codigo) });
    },
  );
  return rotas;
}

/** /api/admin/certificados (API.md 7): pesquisar e revogar. */
export function criarRotasCertificadosAdmin() {
  const rotas = Router();

  rotas.get('/', validar({ query: esquemaPesquisa }), async (req, res) => {
    res.json(await servico.pesquisarCertificados(req.query));
  });

  rotas.post(
    '/:codigo/revogar',
    validar({ params: esquemaCodigo, body: esquemaRevogar }),
    async (req, res) => {
      res.json({
        dados: await servico.revogarCertificado(req.params.codigo, req.body, req.utilizador.id),
      });
    },
  );

  return rotas;
}
