import { Router } from 'express';
import { validar } from '../../middleware/validar.js';
import { ErroApp } from '../../utilitarios/erros.js';
import { REGEX_SLUG } from '../../utilitarios/slug.js';
import {
  esquemaCancelarWorkshop,
  esquemaCriarWorkshop,
  esquemaEditarWorkshop,
  esquemaEstadoWorkshop,
  esquemaIdWorkshop,
  esquemaInscritos,
  esquemaListaPublica,
  esquemaListaWorkshops,
} from './esquemas.js';
import { workshopAdmin, workshopCartao, workshopDetalhe } from './modelo.js';
import * as servico from './servico.js';

/** /api/admin/workshops (API.md 7). */
export function criarRotasWorkshopsAdmin() {
  const rotas = Router();
  const comId = validar({ params: esquemaIdWorkshop });

  rotas.get('/', validar({ query: esquemaListaWorkshops }), async (req, res) => {
    const workshops = await servico.listarWorkshops(req.query);
    res.json({ dados: workshops.map(workshopAdmin) });
  });

  rotas.post('/', validar({ body: esquemaCriarWorkshop }), async (req, res) => {
    res.status(201).json({ dados: workshopAdmin(await servico.criarWorkshop(req.body)) });
  });

  rotas.get('/:id', comId, async (req, res) => {
    res.json({ dados: workshopAdmin(await servico.obterWorkshopAdmin(req.params.id)) });
  });

  rotas.put('/:id', comId, validar({ body: esquemaEditarWorkshop }), async (req, res) => {
    res.json({ dados: workshopAdmin(await servico.editarWorkshop(req.params.id, req.body)) });
  });

  rotas.patch('/:id/estado', comId, validar({ body: esquemaEstadoWorkshop }), async (req, res) => {
    res.json({ dados: workshopAdmin(await servico.mudarEstadoWorkshop(req.params.id, req.body)) });
  });

  rotas.post(
    '/:id/cancelar',
    comId,
    validar({ body: esquemaCancelarWorkshop }),
    async (req, res) => {
      const { workshop, pedidosCancelados } = await servico.cancelarWorkshop(
        req.params.id,
        req.body,
      );
      res.json({ dados: { workshop: workshopAdmin(workshop), pedidosCancelados } });
    },
  );

  rotas.get('/:id/inscritos', comId, validar({ query: esquemaInscritos }), async (req, res) => {
    res.json({ dados: await servico.listarInscritos(req.params.id, req.query) });
  });

  rotas.delete('/:id', comId, async (req, res) => {
    await servico.apagarWorkshop(req.params.id);
    res.status(204).end();
  });

  return rotas;
}

/** GET /api/publico/workshops e /workshops/:slug (API.md 5). Só projeções públicas. */
export function criarRotasWorkshopsPublicas() {
  const rotas = Router();
  rotas.get('/', validar({ query: esquemaListaPublica }), async (req, res) => {
    const workshops =
      req.query.quando === 'passados'
        ? await servico.listarWorkshopsPassados()
        : await servico.listarWorkshopsFuturos();
    res.json({ dados: workshops.map(workshopCartao) });
  });
  rotas.get('/:slug', async (req, res) => {
    // Um slug impossível não chega à base de dados: é simplesmente um workshop que não existe.
    const slug = String(req.params.slug).toLowerCase();
    if (slug.length > 80 || !REGEX_SLUG.test(slug)) {
      throw new ErroApp(404, 'NAO_ENCONTRADO', 'Este workshop não existe.');
    }
    res.json({ dados: workshopDetalhe(await servico.obterWorkshopPublico(slug)) });
  });
  return rotas;
}
