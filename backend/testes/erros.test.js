import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { z } from 'zod';
import { criarApp } from '../src/app.js';
import { validar } from '../src/middleware/validar.js';
import { ErroApp } from '../src/utilitarios/erros.js';
import { configTeste } from './ajuda/config.js';

const Modelo = mongoose.model(
  'TesteErros',
  new mongoose.Schema({ nome: { type: String, required: true } }),
);

const app = criarApp(configTeste(), {
  montarRotas(app) {
    app.get('/teste/app', () => {
      throw new ErroApp(409, 'PEDIDO_PENDENTE_EXISTE', 'Já tem um pedido pendente.', [
        { referencia: 'CUR-7K3M9P' },
      ]);
    });
    app.post(
      '/teste/zod',
      validar({ body: z.strictObject({ nome: z.string().min(2) }) }),
      (req, res) => res.json({ dados: req.body }),
    );
    app.get('/teste/versao', () => {
      throw new mongoose.Error.VersionError(new Modelo({ nome: 'x' }), 0, ['nome']);
    });
    app.get('/teste/cast', () => {
      throw new mongoose.Error.CastError('ObjectId', 'abc', '_id');
    });
    app.get('/teste/mongoose', async () => {
      await new Modelo({}).validate();
    });
    app.get('/teste/duplicado-email', () => {
      throw Object.assign(new Error('E11000 duplicate key utilizadores'), {
        code: 11000,
        keyPattern: { email: 1 },
      });
    });
    app.get('/teste/duplicado-outro', () => {
      throw Object.assign(new Error('E11000 duplicate key'), { code: 11000, keyPattern: { x: 1 } });
    });
    app.get('/teste/indisponivel', () => {
      throw Object.assign(new Error('getaddrinfo cluster0'), { name: 'MongoServerSelectionError' });
    });
    app.get('/teste/inesperado', async () => {
      throw new Error('detalhe interno: coleção utilizadores');
    });
  },
});

function verificarFormato(resposta, estado, codigo) {
  assert.equal(resposta.status, estado);
  assert.equal(resposta.body.erro.codigo, codigo);
  assert.equal(typeof resposta.body.erro.mensagem, 'string');
  assert.match(resposta.headers['x-id-pedido'], /^[0-9a-f-]{36}$/);
  assert.equal(resposta.body.erro.idPedido, resposta.headers['x-id-pedido']);
}

test('ErroApp: estado, código, mensagem e detalhes', async () => {
  const resposta = await request(app).get('/teste/app');
  verificarFormato(resposta, 409, 'PEDIDO_PENDENTE_EXISTE');
  assert.equal(resposta.body.erro.mensagem, 'Já tem um pedido pendente.');
  assert.deepEqual(resposta.body.erro.detalhes, [{ referencia: 'CUR-7K3M9P' }]);
});

test('Zod: 400 VALIDACAO com detalhes por campo', async () => {
  const resposta = await request(app).post('/teste/zod').send({ nome: 'A' });
  verificarFormato(resposta, 400, 'VALIDACAO');
  assert.equal(resposta.body.erro.detalhes[0].campo, 'nome');
});

test('JSON inválido: 400 JSON_INVALIDO', async () => {
  const resposta = await request(app)
    .post('/teste/zod')
    .set('Content-Type', 'application/json')
    .send('{"nome": ');
  verificarFormato(resposta, 400, 'JSON_INVALIDO');
});

test('corpo acima de 100 KB: 413 CORPO_DEMASIADO_GRANDE', async () => {
  const resposta = await request(app)
    .post('/teste/zod')
    .send({ nome: 'x'.repeat(101 * 1024) });
  verificarFormato(resposta, 413, 'CORPO_DEMASIADO_GRANDE');
});

test('CastError (ID inválido): 404 NAO_ENCONTRADO', async () => {
  verificarFormato(await request(app).get('/teste/cast'), 404, 'NAO_ENCONTRADO');
});

test('validação do Mongoose: 400 VALIDACAO', async () => {
  const resposta = await request(app).get('/teste/mongoose');
  verificarFormato(resposta, 400, 'VALIDACAO');
  assert.equal(resposta.body.erro.detalhes[0].campo, 'nome');
});

test('duplicado 11000: código próprio do campo ou CONFLITO', async () => {
  verificarFormato(await request(app).get('/teste/duplicado-email'), 409, 'EMAIL_JA_REGISTADO');
  const outro = await request(app).get('/teste/duplicado-outro');
  verificarFormato(outro, 409, 'CONFLITO');
  assert.doesNotMatch(JSON.stringify(outro.body), /E11000/);
});

test('BD inacessível: 503 INDISPONIVEL sem detalhes internos', async () => {
  const resposta = await request(app).get('/teste/indisponivel');
  verificarFormato(resposta, 503, 'INDISPONIVEL');
  assert.doesNotMatch(JSON.stringify(resposta.body), /cluster0/);
});

test('erro inesperado: 500 genérico, sem stack nem mensagem interna', async () => {
  const resposta = await request(app).get('/teste/inesperado');
  verificarFormato(resposta, 500, 'ERRO_INTERNO');
  const texto = JSON.stringify(resposta.body);
  assert.doesNotMatch(texto, /detalhe interno|utilizadores|at /);
});

test('VersionError (optimisticConcurrency) → 409 VERSAO_DESATUALIZADA', async () => {
  const resposta = await request(app).get('/teste/versao');
  assert.equal(resposta.status, 409);
  assert.equal(resposta.body.erro.codigo, 'VERSAO_DESATUALIZADA');
  assert.equal(resposta.headers['cache-control'], 'no-store');
});
