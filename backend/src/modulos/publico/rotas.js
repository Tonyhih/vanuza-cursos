import { Router } from 'express';
import { configuracoesPublicas } from '../configuracoes/modelo.js';
import { obterConfiguracoes } from '../configuracoes/servico.js';
import { cursoCartao } from '../cursos/modelo.js';
import { listarCursosPublicos } from '../cursos/servico.js';
import { workshopCartao } from '../workshops/modelo.js';
import { listarWorkshopsFuturos } from '../workshops/servico.js';

/**
 * GET /api/publico/catalogo (API.md 5): tudo o que a landing e a build estática precisam,
 * numa só chamada. Workshops: publicados a partir de hoje, por data.
 */
export function criarRotasCatalogo() {
  const rotas = Router();
  rotas.get('/', async (_req, res) => {
    const [cursos, workshops, configuracoes] = await Promise.all([
      listarCursosPublicos(),
      listarWorkshopsFuturos(),
      obterConfiguracoes(),
    ]);
    res.json({
      dados: {
        cursos: cursos.map(cursoCartao),
        workshops: workshops.map(workshopCartao),
        configuracoes: configuracoesPublicas(configuracoes),
        geradoEm: new Date().toISOString(),
      },
    });
  });
  return rotas;
}
