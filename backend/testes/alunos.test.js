import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { Curso } from '../src/modulos/cursos/modelo.js';
import { Inscricao } from '../src/modulos/inscricoes/modelo.js';
import { Pedido } from '../src/modulos/pedidos/modelo.js';
import { Utilizador } from '../src/modulos/utilizadores/modelo.js';
import { configTeste } from './ajuda/config.js';
import { iniciarBdMemoria, limparColecoes, pararBdMemoria } from './ajuda/bd.js';
import { criarSessao } from './ajuda/sessoes.js';

const config = configTeste();
let app;
let admin;
let aluna;
let curso;

const comToken = (pedido, sessao = admin) => pedido.set('Authorization', `Bearer ${sessao.token}`);
const idAluna = () => String(aluna.utilizador._id);
const conceder = (id = idAluna(), cursoId = String(curso._id)) =>
  comToken(request(app).post(`/api/admin/alunos/${id}/acessos`).send({ cursoId }));
const retirar = (motivo = 'Pagamento devolvido.', id = idAluna()) =>
  comToken(
    request(app).post(`/api/admin/alunos/${id}/acessos/${curso._id}/retirar`).send({ motivo }),
  );
const mudarAtivo = (ativo, id = idAluna()) =>
  comToken(request(app).patch(`/api/admin/alunos/${id}`).send({ ativo }));

before(iniciarBdMemoria);
after(pararBdMemoria);
beforeEach(async () => {
  await limparColecoes();
  app = criarApp(config);
  admin = await criarSessao('admin', config);
  aluna = await criarSessao('aluno', config);
  curso = await Curso.create({
    titulo: 'Etiqueta à Mesa',
    slug: 'etiqueta-a-mesa',
    resumo: 'Regras práticas para refeições formais.',
    descricao: 'Um curso completo sobre como estar à mesa.',
    precoKz: 25000,
    estado: 'publicado',
    modulos: [
      {
        titulo: 'Começar',
        aulas: [
          { titulo: 'Aula A', idVideo: 'dQw4w9WgXcQ', duracaoMin: 5 },
          { titulo: 'Aula B', idVideo: 'dQw4w9WgXcQ', duracaoMin: 5 },
        ],
      },
    ],
  });
});

describe('Admin › Alunos: acesso', () => {
  test('um aluno não entra (403); sem sessão 401', async () => {
    assert.equal((await comToken(request(app).get('/api/admin/alunos'), aluna)).status, 403);
    assert.equal((await request(app).get('/api/admin/alunos')).status, 401);
  });
});

describe('Lista e ficha', () => {
  test('só alunos, mais recentes primeiro, com pesquisa sem acentos e por telefone', async () => {
    await Utilizador.create({
      nome: 'João Baptista',
      email: 'joao@exemplo.ao',
      telefone: '+244912345678',
      hashPalavraPasse: 'x',
      privacidadeAceiteEm: new Date(),
    });
    let resposta = await comToken(request(app).get('/api/admin/alunos'));
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.paginacao.total, 2);
    assert.equal(resposta.body.dados[0].nome, 'João Baptista');
    assert.ok(resposta.body.dados.every((a) => !('hashPalavraPasse' in a) && !('papel' in a)));

    resposta = await comToken(request(app).get('/api/admin/alunos?q=joao'));
    assert.deepEqual(
      resposta.body.dados.map((a) => a.nome),
      ['João Baptista'],
    );
    resposta = await comToken(request(app).get('/api/admin/alunos?q=912 345'));
    assert.equal(resposta.body.dados.length, 1);
    resposta = await comToken(request(app).get('/api/admin/alunos?q=$where'));
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.length, 0);
  });

  test('ficha: inscrições com progresso e pedidos; admin ou id impossível → 404', async () => {
    await conceder();
    await Pedido.create({
      referencia: 'CUR-AAAAAA',
      tipo: 'curso',
      alunoId: aluna.utilizador._id,
      cursoId: curso._id,
      descricaoItem: 'Etiqueta à Mesa',
      valorKz: 25000,
      estado: 'rejeitado',
      motivo: 'Sem pagamento.',
    });
    const resposta = await comToken(request(app).get(`/api/admin/alunos/${idAluna()}`));
    assert.equal(resposta.status, 200);
    const ficha = resposta.body.dados;
    assert.equal(ficha.cursosAtivos, 1);
    assert.equal(ficha.inscricoes[0].curso.slug, 'etiqueta-a-mesa');
    assert.equal(ficha.inscricoes[0].origem, 'manual');
    assert.equal(ficha.inscricoes[0].progresso.percentagem, 0);
    assert.equal(ficha.pedidos[0].referencia, 'CUR-AAAAAA');
    assert.deepEqual(ficha.certificados, []);

    const urlAdmin = `/api/admin/alunos/${admin.utilizador._id}`;
    assert.equal((await comToken(request(app).get(urlAdmin))).status, 404);
    assert.equal((await comToken(request(app).get('/api/admin/alunos/xyz'))).status, 404);
  });
});

describe('Conceder e retirar acesso', () => {
  test('conceder cria (201); de novo → 409 JA_TEM_ACESSO; curso inexistente → 404', async () => {
    let resposta = await conceder();
    assert.equal(resposta.status, 201);
    assert.equal(resposta.body.dados.ativa, true);
    resposta = await conceder();
    assert.equal(resposta.status, 409);
    assert.equal(resposta.body.erro.codigo, 'JA_TEM_ACESSO');
    assert.equal((await conceder(idAluna(), '64b000000000000000000000')).status, 404);
    assert.equal((await conceder(idAluna(), 'xyz')).status, 400);
    assert.equal((await conceder(String(admin.utilizador._id))).status, 404);
  });

  test('retirar mantém o progresso; o aluno perde o leitor; reativar devolve tudo', async () => {
    await conceder();
    const aulaA = String(curso.modulos[0].aulas[0]._id);
    await comToken(
      request(app).put(`/api/eu/cursos/etiqueta-a-mesa/aulas/${aulaA}/concluida`),
      aluna,
    );

    assert.equal((await retirar('ab')).status, 400);
    let resposta = await retirar();
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.ativa, false);
    assert.equal(resposta.body.dados.motivoRetirada, 'Pagamento devolvido.');
    // Idempotente.
    assert.equal((await retirar()).status, 200);
    const leitor = () => comToken(request(app).get('/api/eu/cursos/etiqueta-a-mesa'), aluna);
    assert.equal((await leitor()).status, 403);

    resposta = await conceder();
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.ativa, true);
    assert.equal(resposta.body.dados.motivoRetirada, null);
    assert.equal(resposta.body.dados.progresso.percentagem, 50);
    assert.deepEqual((await leitor()).body.dados.progresso.aulasConcluidas, [aulaA]);
    assert.equal(await Inscricao.countDocuments(), 1);
  });

  test('retirar sem inscrição → 404', async () => {
    assert.equal((await retirar()).status, 404);
  });
});

describe('Ativar e desativar contas', () => {
  test('desativar termina as sessões (token antigo → 401); reativar mantém o progresso', async () => {
    await conceder();
    const eu = () => comToken(request(app).get('/api/auth/eu'), aluna);
    assert.equal((await eu()).status, 200);

    let resposta = await mudarAtivo(false);
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.ativo, false);
    assert.equal((await eu()).status, 401);
    const versao = (await Utilizador.findById(aluna.utilizador._id).lean()).versaoToken;
    await mudarAtivo(false);
    assert.equal((await Utilizador.findById(aluna.utilizador._id).lean()).versaoToken, versao);

    resposta = await mudarAtivo(true);
    assert.equal(resposta.body.dados.ativo, true);
    assert.equal(resposta.body.dados.cursosAtivos, 1);
    // O token antigo continua revogado: é preciso entrar de novo.
    assert.equal((await eu()).status, 401);
  });

  test('não se desativa uma administradora (nem a própria) → 422', async () => {
    const resposta = await mudarAtivo(false, String(admin.utilizador._id));
    assert.equal(resposta.status, 422);
    assert.equal(resposta.body.erro.codigo, 'REGRA_NEGOCIO');
    assert.equal((await comToken(request(app).get('/api/auth/eu'))).status, 200);
    assert.equal((await mudarAtivo('nao')).status, 400);
  });
});
