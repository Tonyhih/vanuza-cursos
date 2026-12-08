import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { criarServicoYoutube, extrairIdYoutube } from '../src/servicos/youtube.js';
import { configTeste } from './ajuda/config.js';
import { iniciarBdMemoria, limparColecoes, pararBdMemoria } from './ajuda/bd.js';
import { criarSessao } from './ajuda/sessoes.js';

const casos = JSON.parse(readFileSync(new URL('./dados/casos-youtube.json', import.meta.url)));

describe('extrairIdYoutube', () => {
  for (const [entrada, esperado] of casos.validos) {
    test(`aceita ${JSON.stringify(entrada)}`, () => {
      assert.equal(extrairIdYoutube(entrada), esperado);
    });
  }
  for (const entrada of casos.invalidos) {
    test(`recusa ${JSON.stringify(entrada)}`, () => {
      assert.equal(extrairIdYoutube(entrada), null);
    });
  }
  test('recusa valores que não são texto', () => {
    assert.equal(extrairIdYoutube(undefined), null);
    assert.equal(extrairIdYoutube(42), null);
  });
});

/** fetch simulado: devolve a resposta indicada e guarda o endereço pedido. */
function fetchFalso(resposta) {
  const chamadas = [];
  const funcao = async (url, opcoes) => {
    chamadas.push({ url, opcoes });
    if (resposta instanceof Error) throw resposta;
    return resposta;
  };
  return Object.assign(funcao, { chamadas });
}

describe('servicoYoutube.validar (oEmbed)', () => {
  test('200: verificado, com título e miniatura', async () => {
    const obter = fetchFalso(Response.json({ title: 'Boas maneiras à mesa' }));
    const dados = await criarServicoYoutube({ fetch: obter }).validar('dQw4w9WgXcQ');
    assert.deepEqual(dados, {
      idVideo: 'dQw4w9WgXcQ',
      miniaturaUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
      titulo: 'Boas maneiras à mesa',
      verificado: true,
    });
    assert.match(obter.chamadas[0].url, /^https:\/\/www\.youtube\.com\/oembed\?url=/);
    assert.ok(obter.chamadas[0].opcoes.signal instanceof AbortSignal);
  });

  for (const estado of [401, 403, 404]) {
    test(`${estado}: vídeo indisponível → 422 REGRA_NEGOCIO`, async () => {
      const obter = fetchFalso(new Response('Not Found', { status: estado }));
      await assert.rejects(criarServicoYoutube({ fetch: obter }).validar('dQw4w9WgXcQ'), {
        estado: 422,
        codigo: 'REGRA_NEGOCIO',
      });
    });
  }

  test('tempo esgotado ou erro de rede: verificado false, com aviso', async () => {
    const obter = fetchFalso(Object.assign(new Error('timeout'), { name: 'TimeoutError' }));
    const dados = await criarServicoYoutube({ fetch: obter }).validar('dQw4w9WgXcQ');
    assert.equal(dados.verificado, false);
    assert.equal(dados.aviso, 'Não foi possível confirmar o vídeo no YouTube.');
  });

  test('5xx do YouTube: verificado false', async () => {
    const obter = fetchFalso(new Response('', { status: 503 }));
    const dados = await criarServicoYoutube({ fetch: obter }).validar('dQw4w9WgXcQ');
    assert.equal(dados.verificado, false);
  });

  test('o tempo limite é aplicado (5 s por omissão)', async () => {
    const obter = (_url, { signal }) =>
      new Promise((_resolver, rejeitar) =>
        signal.addEventListener('abort', () => rejeitar(signal.reason)),
      );
    const dados = await criarServicoYoutube({ fetch: obter, tempoLimiteMs: 20 }).validar(
      'dQw4w9WgXcQ',
    );
    assert.equal(dados.verificado, false);
  });
});

describe('POST /api/admin/youtube/validar', () => {
  const config = configTeste();
  const pedidos = [];
  const servicoYoutube = {
    validar: async (id) => {
      pedidos.push(id);
      return { idVideo: id, miniaturaUrl: 'x', verificado: true };
    },
  };
  let app;
  let admin;
  let aluna;

  before(iniciarBdMemoria);
  after(pararBdMemoria);
  beforeEach(async () => {
    await limparColecoes();
    pedidos.length = 0;
    app = criarApp(config, { servicoYoutube });
    admin = await criarSessao('admin', config);
    aluna = await criarSessao('aluno', config);
  });

  const validarUrl = (token, url) =>
    request(app)
      .post('/api/admin/youtube/validar')
      .set('Authorization', `Bearer ${token}`)
      .send({ url });

  test('extrai o ID do link e consulta o serviço', async () => {
    const resposta = await validarUrl(admin.token, 'https://youtu.be/dQw4w9WgXcQ?si=x');
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.idVideo, 'dQw4w9WgXcQ');
    assert.deepEqual(pedidos, ['dQw4w9WgXcQ']);
    assert.equal(resposta.headers['cache-control'], 'private, no-store');
  });

  test('link inválido → 400 no campo url, sem consultar o YouTube', async () => {
    const resposta = await validarUrl(admin.token, 'https://vimeo.com/1');
    assert.equal(resposta.status, 400);
    assert.equal(resposta.body.erro.detalhes[0].campo, 'url');
    assert.equal(pedidos.length, 0);
  });

  test('aluna → 403; sem sessão → 401', async () => {
    assert.equal((await validarUrl(aluna.token, 'dQw4w9WgXcQ')).status, 403);
    const semSessao = await request(app).post('/api/admin/youtube/validar').send({ url: 'x' });
    assert.equal(semSessao.status, 401);
  });
});
