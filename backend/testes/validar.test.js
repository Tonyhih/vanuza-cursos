import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { z } from 'zod';
import { criarApp } from '../src/app.js';
import { validar } from '../src/middleware/validar.js';
import {
  blocoPaginacao,
  camposPaginacao,
  LIMITE_POR_OMISSAO,
  saltar,
} from '../src/utilitarios/paginacao.js';
import { configTeste } from './ajuda/config.js';

const app = criarApp(configTeste(), {
  montarRotas(app) {
    app.post(
      '/teste/:id',
      validar({
        params: z.strictObject({ id: z.string().regex(/^[a-f0-9]{24}$/) }),
        body: z.strictObject({ nome: z.string(), telefone: z.string().optional() }),
      }),
      (req, res) => res.json({ dados: { params: req.params, body: req.body } }),
    );
    app.get(
      '/lista',
      validar({
        query: z.strictObject({ ...camposPaginacao, estado: z.enum(['pendente']).optional() }),
      }),
      (req, res) => res.json({ dados: req.query }),
    );
  },
});

const ID = '6650f1c2a1b2c3d4e5f60718';

test('campos desconhecidos são rejeitados (esquemas strict)', async () => {
  const resposta = await request(app).post(`/teste/${ID}`).send({ nome: 'Ana', papel: 'admin' });
  assert.equal(resposta.status, 400);
  assert.equal(resposta.body.erro.codigo, 'VALIDACAO');
  assert.match(JSON.stringify(resposta.body.erro.detalhes), /papel/);
});

test('strings vazias contam como ausentes', async () => {
  const resposta = await request(app).post(`/teste/${ID}`).send({ nome: 'Ana', telefone: '' });
  assert.equal(resposta.status, 200);
  assert.deepEqual(resposta.body.dados.body, { nome: 'Ana' });
});

test('params inválidos: 400 com o campo', async () => {
  const resposta = await request(app).post('/teste/abc').send({ nome: 'Ana' });
  assert.equal(resposta.status, 400);
  assert.equal(resposta.body.erro.detalhes[0].campo, 'id');
});

test('mensagens de validação em português', async () => {
  const resposta = await request(app).post(`/teste/${ID}`).send({});
  assert.equal(resposta.status, 400);
  assert.match(resposta.body.erro.detalhes[0].mensagem, /inválid|esperado|obrigat/i);
});

test('paginação: valores por omissão e conversão de texto', async () => {
  let resposta = await request(app).get('/lista');
  assert.deepEqual(resposta.body.dados, { pagina: 1, limite: LIMITE_POR_OMISSAO });
  resposta = await request(app).get('/lista?pagina=3&limite=50&estado=pendente');
  assert.deepEqual(resposta.body.dados, { pagina: 3, limite: 50, estado: 'pendente' });
});

test('paginação: fora dos limites → 400', async () => {
  for (const query of ['limite=51', 'limite=0', 'pagina=0', 'pagina=1.5', 'ordem=nome']) {
    const resposta = await request(app).get(`/lista?${query}`);
    assert.equal(resposta.status, 400, query);
  }
});

test('saltar e blocoPaginacao', () => {
  assert.equal(saltar({ pagina: 3, limite: 20 }), 40);
  assert.deepEqual(blocoPaginacao({ pagina: 1, limite: 20 }, 57), {
    pagina: 1,
    limite: 20,
    total: 57,
    totalPaginas: 3,
  });
  assert.equal(blocoPaginacao({ pagina: 1, limite: 20 }, 0).totalPaginas, 0);
});
