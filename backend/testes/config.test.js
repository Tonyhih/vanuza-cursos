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

test('MONGODB_URI é obrigatória fora dos testes', () => {
  assert.throws(() => lerConfig({ NODE_ENV: 'production' }), /MONGODB_URI/);
  const config = lerConfig({
    NODE_ENV: 'production',
    MONGODB_URI: 'mongodb+srv://utilizador:segredo@cluster0.exemplo.mongodb.net/base',
  });
  assert.equal(config.NODE_ENV, 'production');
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
