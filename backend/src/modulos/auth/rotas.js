import { Router } from 'express';
import { validar } from '../../middleware/validar.js';
import { limites } from '../../middleware/limites.js';
import { semCache } from '../../middleware/cache.js';
import { criarControladorAuth } from './controlador.js';
import { esquemaEntrar, esquemaRecuperar, esquemaRedefinir, esquemaRegisto } from './esquemas.js';

/**
 * /api/auth (API.md 4).
 * @param {object} config
 * @param {{ autenticacao: Function, servicoEmail: { enviar: Function } }} dependencias
 */
export function criarRotasAuth(config, { autenticacao, servicoEmail }) {
  const controlador = criarControladorAuth(config, servicoEmail);
  const rotas = Router();

  rotas.post('/registo', limites.registo(), validar({ body: esquemaRegisto }), controlador.registo);
  rotas.post('/entrar', limites.entrar(), validar({ body: esquemaEntrar }), controlador.entrar);
  rotas.get('/eu', semCache, autenticacao, controlador.eu);
  rotas.post(
    '/recuperar',
    limites.recuperarIp(),
    limites.recuperarEmail(),
    validar({ body: esquemaRecuperar }),
    controlador.recuperar,
  );
  rotas.post(
    '/redefinir',
    limites.redefinir(),
    validar({ body: esquemaRedefinir }),
    controlador.redefinir,
  );

  return rotas;
}
