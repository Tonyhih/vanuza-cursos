import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { criarApp } from '../src/app.js';
import { aplicar as aplicarConfiguracoesIniciais } from '../migracoes/001-configuracoes-iniciais.js';
import { configTeste } from './ajuda/config.js';
import { iniciarBdMemoria, limparColecoes, pararBdMemoria } from './ajuda/bd.js';
import { criarSessao } from './ajuda/sessoes.js';

const config = configTeste();
let app;
let admin;
let aluna;

const VALIDO = {
  whatsapp: '923 456 789',
  mensagemWhatsapp: 'Olá, sou {nome}. Pedido {referencia}: {item} ({valor}).',
  contactos: { telefones: ['+244 912 345 678'], email: 'Geral@Vanuza.ao' },
  redes: {
    facebook: 'https://www.facebook.com/vanuzacursos',
    instagram: 'https://instagram.com/vanuzacursos',
    tiktok: 'https://www.tiktok.com/@vanuzacursos',
    youtube: 'https://www.youtube.com/@vanuzacursos',
  },
  sobre: {
    titulo: 'Sobre a Vanuza',
    texto: 'Formadora de etiqueta.',
    fotoUrl: 'https://exemplo.ao/foto.jpg',
  },
  certificado: { nomeFormadora: 'Vanuza', cargo: 'Formadora', texto: 'concluiu o curso' },
};

const obterAdmin = (token = admin.token) =>
  request(app).get('/api/admin/configuracoes').set('Authorization', `Bearer ${token}`);
const guardar = (corpo, token = admin.token) =>
  request(app).put('/api/admin/configuracoes').set('Authorization', `Bearer ${token}`).send(corpo);

before(iniciarBdMemoria);
after(pararBdMemoria);
beforeEach(async () => {
  await limparColecoes();
  await aplicarConfiguracoesIniciais(mongoose.connection.db);
  app = criarApp(config);
  admin = await criarSessao('admin', config);
  aluna = await criarSessao('aluno', config);
});

describe('GET /api/publico/configuracoes', () => {
  test('projeção pública, sem certificado nem atualizadoPor, com cache de 60 s', async () => {
    await guardar({ ...VALIDO, versao: 0 });
    const resposta = await request(app).get('/api/publico/configuracoes');
    assert.equal(resposta.status, 200);
    assert.equal(resposta.headers['cache-control'], 'public, max-age=60');
    assert.deepEqual(Object.keys(resposta.body.dados).sort(), [
      'contactos',
      'mensagemWhatsapp',
      'redes',
      'sobre',
      'whatsapp',
    ]);
    assert.equal(resposta.body.dados.whatsapp, '+244923456789');
  });

  test('sem documento (base nova), devolve os valores por omissão', async () => {
    await mongoose.connection.db.collection('configuracoes').deleteMany({});
    const resposta = await request(app).get('/api/publico/configuracoes');
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.whatsapp, null);
    assert.match(resposta.body.dados.mensagemWhatsapp, /\{referencia\}/);
  });
});

describe('/api/admin/configuracoes', () => {
  test('GET devolve o documento completo com a versão', async () => {
    const resposta = await obterAdmin();
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.versao, 0);
    assert.ok(resposta.body.dados.certificado);
    assert.equal(resposta.headers['cache-control'], 'private, no-store');
  });

  test('PUT normaliza, grava quem alterou e incrementa a versão', async () => {
    const resposta = await guardar({ ...VALIDO, versao: 0 });
    assert.equal(resposta.status, 200);
    const { dados } = resposta.body;
    assert.equal(dados.versao, 1);
    assert.deepEqual(dados.contactos, { telefones: ['+244912345678'], email: 'geral@vanuza.ao' });
    const guardado = await mongoose.connection.db
      .collection('configuracoes')
      .findOne({ _id: 'geral' });
    assert.equal(String(guardado.atualizadoPor), String(admin.utilizador._id));
  });

  test('PUT substitui: campos que deixam de vir são removidos', async () => {
    await guardar({ ...VALIDO, versao: 0 });
    const resposta = await guardar({
      mensagemWhatsapp: VALIDO.mensagemWhatsapp,
      whatsapp: '',
      versao: 1,
    });
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.whatsapp, null);
    assert.deepEqual(resposta.body.dados.redes, {});
    assert.deepEqual(resposta.body.dados.contactos, { telefones: [] });
  });

  test('versão antiga → 409 VERSAO_DESATUALIZADA', async () => {
    assert.equal((await guardar({ ...VALIDO, versao: 0 })).status, 200);
    const resposta = await guardar({ ...VALIDO, versao: 0 });
    assert.equal(resposta.status, 409);
    assert.equal(resposta.body.erro.codigo, 'VERSAO_DESATUALIZADA');
  });

  test('redes de outro domínio → 400 no campo certo', async () => {
    for (const [rede, url] of [
      ['facebook', 'https://facebook.com.mal.com/x'],
      ['instagram', 'https://www.facebook.com/x'],
      ['tiktok', 'http://www.tiktok.com/@x'],
      ['youtube', 'https://youtube.mal.com/x'],
    ]) {
      const resposta = await guardar({ ...VALIDO, redes: { [rede]: url }, versao: 0 });
      assert.equal(resposta.status, 400, rede);
      assert.equal(resposta.body.erro.detalhes[0].campo, `redes.${rede}`);
    }
  });

  test('mensagem sem {referencia} ou com marcadores desconhecidos → 400', async () => {
    for (const mensagemWhatsapp of ['Olá {nome}', 'Pedido {referencia} de {email}']) {
      const resposta = await guardar({ ...VALIDO, mensagemWhatsapp, versao: 0 });
      assert.equal(resposta.status, 400, mensagemWhatsapp);
      assert.equal(resposta.body.erro.detalhes[0].campo, 'mensagemWhatsapp');
    }
  });

  test('WhatsApp inválido, mais de 3 telefones ou campos desconhecidos → 400', async () => {
    assert.equal((await guardar({ ...VALIDO, whatsapp: '123', versao: 0 })).status, 400);
    const telefones = ['+244911111111', '+244922222222', '+244933333333', '+244944444444'];
    assert.equal((await guardar({ ...VALIDO, contactos: { telefones }, versao: 0 })).status, 400);
    assert.equal((await guardar({ ...VALIDO, atualizadoPor: 'x', versao: 0 })).status, 400);
  });

  test('aluna → 403; sem sessão → 401', async () => {
    assert.equal((await obterAdmin(aluna.token)).status, 403);
    assert.equal((await guardar({ ...VALIDO, versao: 0 }, aluna.token)).status, 403);
    assert.equal((await request(app).get('/api/admin/configuracoes')).status, 401);
  });
});
