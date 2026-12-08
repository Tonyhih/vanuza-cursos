import { lerConfig } from '../../src/config.js';

/** Configuração dos testes: sem segredos reais e sem base de dados real. */
export function configTeste(extra = {}) {
  return lerConfig({
    NODE_ENV: 'test',
    VERSAO_APP: '9.9.9',
    CORS_ORIGENS: 'http://localhost:5173',
    JWT_SECRET: 'segredo-so-para-testes-com-mais-de-32-caracteres',
    URL_SITE: 'https://exemplo.github.io/vanuza-cursos',
    ...extra,
  });
}
