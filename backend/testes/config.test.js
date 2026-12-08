import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerConfig } from '../src/config.js';

test('rejeita valores inválidos sem mostrar o valor', () => {
  assert.throws(
    () => lerConfig({ NODE_ENV: 'test', PORT: 'abc-segredo' }),
    (erro) => {
      assert.match(erro.message, /PORT/);
      assert.doesNotMatch(erro.message, /abc-segredo/);
      return true;
    },
  );
});

const PRODUCAO = {
  NODE_ENV: 'production',
  MONGODB_URI: 'mongodb+srv://utilizador:segredo@cluster0.exemplo.mongodb.net/base',
  JWT_SECRET: 'x'.repeat(32),
};

test('MONGODB_URI e JWT_SECRET são obrigatórias fora dos testes', () => {
  assert.throws(() => lerConfig({ NODE_ENV: 'production' }), /MONGODB_URI, JWT_SECRET/);
  assert.throws(() => lerConfig({ ...PRODUCAO, JWT_SECRET: 'curto' }), /JWT_SECRET/);
  const config = lerConfig(PRODUCAO);
  assert.equal(config.NODE_ENV, 'production');
  assert.equal(config.JWT_VALIDADE, '7d');
});

test('Brevo: chave vazia conta como ausente; com chave, o remetente é obrigatório', () => {
  assert.equal(lerConfig({ ...PRODUCAO, BREVO_API_KEY: '' }).BREVO_API_KEY, undefined);
  assert.throws(
    () => lerConfig({ ...PRODUCAO, BREVO_API_KEY: 'xkeysib-segredo' }),
    (erro) => /EMAIL_REMETENTE/.test(erro.message) && !/segredo/.test(erro.message),
  );
});

test('URL_SITE perde a barra final', () => {
  const config = lerConfig({ ...PRODUCAO, URL_SITE: 'https://tonyhih.github.io/vanuza-cursos/' });
  assert.equal(config.URL_SITE, 'https://tonyhih.github.io/vanuza-cursos');
});

test('MONGODB_URI inválida não aparece na mensagem de erro', () => {
  assert.throws(
    () => lerConfig({ NODE_ENV: 'development', MONGODB_URI: 'postgres://segredo' }),
    (erro) => {
      assert.match(erro.message, /MONGODB_URI/);
      assert.doesNotMatch(erro.message, /segredo/);
      return true;
    },
  );
});

test('CORS_ORIGENS: lista separada por vírgulas, só origens', () => {
  const config = lerConfig({
    NODE_ENV: 'test',
    CORS_ORIGENS: 'https://tonyhih.github.io, http://localhost:5173',
  });
  assert.deepEqual(config.CORS_ORIGENS, ['https://tonyhih.github.io', 'http://localhost:5173']);
  assert.throws(
    () => lerConfig({ NODE_ENV: 'test', CORS_ORIGENS: 'https://tonyhih.github.io/vanuza-cursos' }),
    /CORS_ORIGENS/,
  );
});
