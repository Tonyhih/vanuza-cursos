import { Router } from 'express';
import { configuracoesPublicas } from '../configuracoes/modelo.js';
import { obterConfiguracoes } from '../configuracoes/servico.js';
import { cursoCartao } from '../cursos/modelo.js';
import { listarCursosPublicos } from '../cursos/servico.js';

/**
 * GET /api/publico/catalogo (API.md 5): tudo o que a landing e a build estática precisam,
 * numa só chamada. Os workshops chegam na F9.
 */
export function criarRotasCatalogo() {
  const rotas = Router();
  rotas.get('/', async (_req, res) => {
    const [cursos, configuracoes] = await Promise.all([
      listarCursosPublicos(),
      obterConfiguracoes(),
    ]);
    res.json({
      dados: {
        cursos: cursos.map(cursoCartao),
        workshops: [],
        configuracoes: configuracoesPublicas(configuracoes),
        geradoEm: new Date().toISOString(),
      },
    });
  });
  return rotas;
}
