import { Router } from 'express';
import { limites } from '../../middleware/limites.js';
import { validar } from '../../middleware/validar.js';
import {
  esquemaCancelarAdmin,
  esquemaConfirmar,
  esquemaCriarPedido,
  esquemaListaPedidosAdmin,
  esquemaListaPedidosAluno,
  esquemaNota,
  esquemaReferencia,
  esquemaRejeitar,
  esquemaSlug,
} from './esquemas.js';
import * as servico from './servico.js';

/** Pedidos do próprio aluno (API.md 6). Montado em /api/eu/pedidos, depois da autenticação. */
export function criarRotasPedidosAluno() {
  const rotas = Router();
  const comReferencia = validar({ params: esquemaReferencia });

  rotas.post('/', limites.pedidos(), validar({ body: esquemaCriarPedido }), async (req, res) => {
    res.status(201).json({ dados: await servico.criarPedidoCurso(req.utilizador.id, req.body) });
  });

  rotas.get('/', validar({ query: esquemaListaPedidosAluno }), async (req, res) => {
    res.json(await servico.listarPedidosAluno(req.utilizador.id, req.query));
  });

  rotas.get('/:referencia', comReferencia, async (req, res) => {
    res.json({ dados: await servico.obterPedidoAluno(req.utilizador.id, req.params.referencia) });
  });

  rotas.post('/:referencia/cancelar', comReferencia, async (req, res) => {
    const dados = await servico.cancelarPedidoAluno(req.utilizador.id, req.params.referencia);
    res.json({ dados });
  });

  return rotas;
}

/** GET /api/eu/cursos/:slug/estado (API.md 6): o botão da página do curso. */
export function criarRotasEstadoCurso() {
  const rotas = Router();
  rotas.get('/:slug/estado', validar({ params: esquemaSlug }), async (req, res) => {
    const slug = req.params.slug.toLowerCase();
    res.json({ dados: await servico.estadoCursoAluno(req.utilizador.id, slug) });
  });
  return rotas;
}

/**
 * Pedidos na administração (API.md 7). Montado em /api/admin/pedidos.
 * @param {{ servicoEmail: { enviar: Function }, config: { URL_SITE: string } }} dependencias
 */
export function criarRotasPedidosAdmin({ servicoEmail, config }) {
  const rotas = Router();
  const comReferencia = validar({ params: esquemaReferencia });

  rotas.get('/', validar({ query: esquemaListaPedidosAdmin }), async (req, res) => {
    res.json(await servico.listarPedidosAdmin(req.query));
  });

  rotas.get('/:referencia', comReferencia, async (req, res) => {
    res.json({ dados: await servico.obterPedidoAdmin(req.params.referencia) });
  });

  rotas.post(
    '/:referencia/confirmar',
    validar({ params: esquemaReferencia, body: esquemaConfirmar }),
    async (req, res) => {
      const dados = await servico.confirmarPedido(
        req.params.referencia,
        req.body,
        req.utilizador.id,
        servicoEmail,
        config,
      );
      res.json({ dados });
    },
  );

  rotas.post(
    '/:referencia/rejeitar',
    validar({ params: esquemaReferencia, body: esquemaRejeitar }),
    async (req, res) => {
      const dados = await servico.rejeitarPedido(
        req.params.referencia,
        req.body,
        req.utilizador.id,
      );
      res.json({ dados });
    },
  );

  rotas.post(
    '/:referencia/cancelar',
    validar({ params: esquemaReferencia, body: esquemaCancelarAdmin }),
    async (req, res) => {
      const dados = await servico.cancelarPedidoAdmin(
        req.params.referencia,
        req.body,
        req.utilizador.id,
      );
      res.json({ dados });
    },
  );

  rotas.patch(
    '/:referencia/nota',
    validar({ params: esquemaReferencia, body: esquemaNota }),
    async (req, res) => {
      res.json({ dados: await servico.guardarNota(req.params.referencia, req.body) });
    },
  );

  return rotas;
}
