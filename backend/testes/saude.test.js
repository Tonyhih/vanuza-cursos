import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { configTeste } from './ajuda/config.js';
import { iniciarBdMemoria, pararBdMemoria } from './ajuda/bd.js';

const app = criarApp(configTeste());

describe('GET /api/saude', () => {
  test('sem base de dados: 503 "degradado"', async () => {
    const resposta = await request(app).get('/api/saude');
    assert.equal(resposta.status, 503);
    assert.deepEqual(resposta.body, {
      dados: { estado: 'degradado', bd: 'desligada', versao: '9.9.9' },
    });
  });

  describe('com base de dados', () => {
    before(iniciarBdMemoria);
    after(pararBdMemoria);

    test('200 com a BD ligada e a versão', async () => {
      const resposta = await request(app).get('/api/saude');
      assert.equal(resposta.status, 200);
      assert.deepEqual(resposta.body, { dados: { estado: 'ok', bd: 'ligada', versao: '9.9.9' } });
      assert.equal(resposta.headers['cache-control'], 'no-store');
    });
  });
});

test('rota inexistente responde 404 no formato de erro da API', async () => {
  const resposta = await request(app).get('/api/nao-existe');
  assert.equal(resposta.status, 404);
  assert.equal(resposta.body.erro.codigo, 'NAO_ENCONTRADO');
  assert.equal(resposta.body.erro.idPedido, resposta.headers['x-id-pedido']);
});
