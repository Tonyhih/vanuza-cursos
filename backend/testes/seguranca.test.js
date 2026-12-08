import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { criarLimitador } from '../src/middleware/limites.js';
import { configurarRegisto, mascararEmail } from '../src/utilitarios/registo.js';
import { configTeste } from './ajuda/config.js';

const app = criarApp(configTeste({ CORS_ORIGENS: 'https://tonyhih.github.io' }), {
  montarRotas(app) {
    app.get('/limitado', criarLimitador({ janelaMs: 60_000, maximo: 2 }), (_req, res) =>
      res.json({ dados: 'ok' }),
    );
  },
});

test('CORS: origem permitida recebe Access-Control-Allow-Origin', async () => {
  const resposta = await request(app)
    .options('/api/saude')
    .set('Origin', 'https://tonyhih.github.io')
    .set('Access-Control-Request-Method', 'GET');
  assert.equal(resposta.headers['access-control-allow-origin'], 'https://tonyhih.github.io');
});

test('CORS: origem não permitida não recebe cabeçalhos CORS', async () => {
  const resposta = await request(app).get('/api/saude').set('Origin', 'https://site-malicioso.com');
  assert.equal(resposta.headers['access-control-allow-origin'], undefined);
});

test('cabeçalhos de segurança (Helmet) e sem X-Powered-By', async () => {
  const resposta = await request(app).get('/api/saude');
  assert.equal(resposta.headers['x-content-type-options'], 'nosniff');
  assert.ok(resposta.headers['strict-transport-security']);
  assert.equal(resposta.headers['x-powered-by'], undefined);
});

test('limitador: 429 LIMITE_EXCEDIDO com Retry-After', async () => {
  await request(app).get('/limitado').expect(200);
  await request(app).get('/limitado').expect(200);
  const resposta = await request(app).get('/limitado');
  assert.equal(resposta.status, 429);
  assert.equal(resposta.body.erro.codigo, 'LIMITE_EXCEDIDO');
  assert.ok(Number(resposta.headers['retry-after']) > 0);
});

test('/api/saude não conta para o limite geral', async () => {
  for (let i = 0; i < 5; i++) {
    const resposta = await request(app).get('/api/saude');
    assert.equal(resposta.headers.ratelimit, undefined);
  }
});

test('mascararEmail', () => {
  assert.equal(mascararEmail('maria.silva@gmail.com'), 'm***@gmail.com');
  assert.equal(mascararEmail('sem-arroba'), '***');
  assert.equal(mascararEmail(undefined), '');
});

test('registo do pedido: rota completa, sem query string nem corpo', async () => {
  const linhas = [];
  configurarRegisto({ escrever: (linha) => linhas.push(linha) });
  try {
    await request(app).get('/api/saude?token=segredo');
    // O registo é escrito no evento "finish", que pode chegar depois da resposta.
    await new Promise((resolver) => setTimeout(resolver, 20));
  } finally {
    configurarRegisto({ silencioso: true });
  }
  const registo = linhas.map((linha) => JSON.parse(linha)).find((r) => r.mensagem === 'pedido');
  assert.equal(registo.rota, '/api/saude');
  assert.doesNotMatch(linhas.join(''), /segredo/);
});
