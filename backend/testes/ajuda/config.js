import { lerConfig } from '../../src/config.js';

/** Configuração dos testes: sem segredos e sem base de dados real. */
export function configTeste(extra = {}) {
  return lerConfig({
    NODE_ENV: 'test',
    VERSAO_APP: '9.9.9',
    CORS_ORIGENS: 'http://localhost:5173',
    ...extra,
  });
}
