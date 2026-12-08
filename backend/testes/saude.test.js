import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { lerConfig } from '../src/config.js';

const app = criarApp(lerConfig({ NODE_ENV: 'test', VERSAO_APP: '9.9.9' }));

test('GET /api/saude responde 200 com o estado e a versão', async () => {
  const resposta = await request(app).get('/api/saude');
  assert.equal(resposta.status, 200);
  assert.deepEqual(resposta.body, { dados: { estado: 'ok', versao: '9.9.9' } });
});

test('rota inexistente responde 404 no formato de erro da API', async () => {
  const resposta = await request(app).get('/api/nao-existe');
  assert.equal(resposta.status, 404);
  assert.equal(resposta.body.erro.codigo, 'NAO_ENCONTRADO');
  assert.equal(typeof resposta.body.erro.mensagem, 'string');
});

test('lerConfig rejeita valores inválidos sem mostrar o valor', () => {
  assert.throws(
    () => lerConfig({ PORT: 'abc-segredo' }),
    (erro) => {
      assert.match(erro.message, /PORT/);
      assert.doesNotMatch(erro.message, /abc-segredo/);
      return true;
    },
  );
});
