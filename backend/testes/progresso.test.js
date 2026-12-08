import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { Curso } from '../src/modulos/cursos/modelo.js';
import { Inscricao, PROGRESSO_INICIAL } from '../src/modulos/inscricoes/modelo.js';
import { calcularPercentagem } from '../src/modulos/progresso/servico.js';
import { configTeste } from './ajuda/config.js';
import { iniciarBdMemoria, limparColecoes, pararBdMemoria } from './ajuda/bd.js';
import { criarSessao } from './ajuda/sessoes.js';

const config = configTeste();
let app;
let admin;
let aluna;
let outra;
let curso;
let aulas;

const comToken = (pedido, sessao) => pedido.set('Authorization', `Bearer ${sessao.token}`);
const obter = (caminho, sessao = aluna) => comToken(request(app).get(caminho), sessao);
const marcar = (aulaId, sessao = aluna, slug = 'etiqueta-a-mesa') =>
  comToken(request(app).put(`/api/eu/cursos/${slug}/aulas/${aulaId}/concluida`), sessao);
const desmarcar = (aulaId, sessao = aluna) =>
  comToken(request(app).delete(`/api/eu/cursos/etiqueta-a-mesa/aulas/${aulaId}/concluida`), sessao);

const aula = (titulo, extra = {}) => ({ titulo, idVideo: 'dQw4w9WgXcQ', duracaoMin: 5, ...extra });

function novoCurso(dados = {}) {
  return Curso.create({
    titulo: 'Etiqueta à Mesa',
    slug: 'etiqueta-a-mesa',
    resumo: 'Regras práticas para refeições formais.',
    descricao: 'Um curso completo sobre como estar à mesa.',
    precoKz: 25000,
    estado: 'publicado',
    modulos: [
      {
        titulo: 'Começar',
        aulas: [aula('Boas-vindas', { gratuita: true }), aula('Talheres', { descricao: 'Notas.' })],
      },
      { titulo: 'À mesa', aulas: [aula('Copos', { idVideo: 'aB3_-9xYz01' })] },
    ],
    ...dados,
  });
}

function inscrever(sessao, dados = {}) {
  return Inscricao.create({
    alunoId: sessao.utilizador._id,
    cursoId: curso._id,
    origem: 'manual',
    concedidaPor: admin.utilizador._id,
    concedidaEm: new Date(),
    progresso: PROGRESSO_INICIAL,
    ...dados,
  });
}

before(iniciarBdMemoria);
after(pararBdMemoria);
beforeEach(async () => {
  await limparColecoes();
  app = criarApp(config);
  admin = await criarSessao('admin', config);
  aluna = await criarSessao('aluno', config);
  outra = await criarSessao('aluno', config);
  curso = await novoCurso();
  aulas = curso.modulos.flatMap((m) => m.aulas).map((a) => String(a._id));
});

describe('Percentagem', () => {
  test('arredonda para baixo e ignora aulas que já não existem', () => {
    assert.equal(calcularPercentagem([], []), 0);
    assert.equal(calcularPercentagem(['a'], ['a', 'b', 'c']), 33);
    assert.equal(calcularPercentagem(['a', 'b'], ['a', 'b', 'c']), 66);
    assert.equal(calcularPercentagem(['a', 'b', 'c'], ['a', 'b', 'c']), 100);
    assert.equal(calcularPercentagem(['a', 'x'], ['a', 'b']), 50);
  });
});

describe('GET /api/eu/cursos/:slug (leitor)', () => {
  test('sem inscrição → 403 SEM_ACESSO_AO_CURSO', async () => {
    const resposta = await obter('/api/eu/cursos/etiqueta-a-mesa');
    assert.equal(resposta.status, 403);
    assert.equal(resposta.body.erro.codigo, 'SEM_ACESSO_AO_CURSO');
  });

  test('inscrição retirada → 403', async () => {
    await inscrever(aluna, { ativa: false, retiradaEm: new Date(), motivoRetirada: 'x' });
    const resposta = await obter('/api/eu/cursos/etiqueta-a-mesa');
    assert.equal(resposta.status, 403);
  });

  test('sem sessão → 401; slug impossível ou inexistente → 404', async () => {
    assert.equal((await request(app).get('/api/eu/cursos/etiqueta-a-mesa')).status, 401);
    assert.equal((await obter('/api/eu/cursos/NAO_valido!')).status, 404);
    assert.equal((await obter('/api/eu/cursos/nao-existe')).status, 404);
  });

  test('com inscrição: todas as aulas com vídeo e descrição, e o progresso', async () => {
    await inscrever(aluna);
    const resposta = await obter('/api/eu/cursos/etiqueta-a-mesa');
    assert.equal(resposta.status, 200);
    const { curso: leitor, progresso } = resposta.body.dados;
    const todas = leitor.modulos.flatMap((m) => m.aulas);
    assert.equal(todas.length, 3);
    assert.ok(todas.every((a) => /^[\w-]{11}$/.test(a.idVideo)));
    assert.equal(todas[1].descricao, 'Notas.');
    assert.equal(todas[0].descricao, null);
    assert.deepEqual(progresso, {
      aulasConcluidas: [],
      ultimaAulaId: null,
      percentagem: 0,
      concluidoEm: null,
    });
    assert.match(resposta.headers['cache-control'], /no-store/);
  });

  test('curso arquivado: quem tem inscrição continua a ver; sem inscrição → 404', async () => {
    await Curso.updateOne({ _id: curso._id }, { $set: { estado: 'arquivado' } });
    await inscrever(aluna);
    assert.equal((await obter('/api/eu/cursos/etiqueta-a-mesa')).status, 200);
    assert.equal((await obter('/api/eu/cursos/etiqueta-a-mesa', outra)).status, 404);
  });

  test('a administração vê um rascunho sem inscrição, mas não guarda progresso', async () => {
    await Curso.updateOne({ _id: curso._id }, { $set: { estado: 'rascunho' } });
    const resposta = await obter('/api/eu/cursos/etiqueta-a-mesa', admin);
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.curso.estado, 'rascunho');
    assert.equal((await marcar(aulas[0], admin)).status, 403);
  });
});

describe('Progresso', () => {
  beforeEach(() => inscrever(aluna));

  test('marcar é idempotente; a percentagem e concluidoEm acompanham', async () => {
    let resposta = await marcar(aulas[0]);
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.progresso.percentagem, 33);
    assert.equal(resposta.body.dados.certificado, null);
    resposta = await marcar(aulas[0]);
    assert.deepEqual(resposta.body.dados.progresso.aulasConcluidas, [aulas[0]]);

    await marcar(aulas[1]);
    resposta = await marcar(aulas[2]);
    assert.equal(resposta.body.dados.progresso.percentagem, 100);
    const concluidoEm = resposta.body.dados.progresso.concluidoEm;
    assert.ok(concluidoEm);

    // Desmarcar baixa a percentagem mas não apaga a data de conclusão.
    resposta = await desmarcar(aulas[2]);
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.progresso.percentagem, 66);
    assert.equal(resposta.body.dados.progresso.concluidoEm, concluidoEm);
    resposta = await desmarcar(aulas[2]);
    assert.equal(resposta.body.dados.progresso.percentagem, 66);

    // Voltar a 100 % não muda a data.
    resposta = await marcar(aulas[2]);
    assert.equal(resposta.body.dados.progresso.concluidoEm, concluidoEm);
    const guardada = await Inscricao.findOne({ alunoId: aluna.utilizador._id }).lean();
    assert.equal(guardada.progresso.percentagem, 100);
  });

  test('toques simultâneos em aulas diferentes não se perdem', async () => {
    await Promise.all(aulas.map((id) => marcar(id)));
    const guardada = await Inscricao.findOne({ alunoId: aluna.utilizador._id }).lean();
    assert.equal(guardada.progresso.aulasConcluidas.length, 3);
    assert.equal(guardada.progresso.percentagem, 100);
    assert.ok(guardada.progresso.concluidoEm);
  });

  test('aula de outro curso, inexistente ou impossível → 404', async () => {
    const outro = await novoCurso({ slug: 'protocolo', titulo: 'Protocolo' });
    const aulaOutro = String(outro.modulos[0].aulas[0]._id);
    assert.equal((await marcar(aulaOutro)).status, 404);
    assert.equal((await marcar('64b000000000000000000000')).status, 404);
    assert.equal((await marcar('nao-e-id')).status, 404);
  });

  test('outro aluno não mexe no progresso de ninguém (403)', async () => {
    assert.equal((await marcar(aulas[0], outra)).status, 403);
    const guardada = await Inscricao.findOne({ alunoId: aluna.utilizador._id }).lean();
    assert.equal(guardada.progresso.aulasConcluidas.length, 0);
  });

  test('aulas removidas do curso deixam de contar; aulas novas baixam a percentagem', async () => {
    await marcar(aulas[0]);
    await marcar(aulas[1]);
    const doc = await Curso.findById(curso._id);
    doc.modulos[0].aulas.pull(aulas[1]);
    doc.modulos[1].aulas.push(aula('Guardanapo'));
    doc.modulos[1].aulas.push(aula('Brinde'));
    await doc.save();

    const { progresso } = (await obter('/api/eu/cursos/etiqueta-a-mesa')).body.dados;
    assert.deepEqual(progresso.aulasConcluidas, [aulas[0]]);
    assert.equal(progresso.percentagem, 25);
  });

  test('última aula: 204, aparece no leitor e na lista; aula de outro curso → 404', async () => {
    const guardar = (aulaId) =>
      comToken(
        request(app).put('/api/eu/cursos/etiqueta-a-mesa/ultima-aula').send({ aulaId }),
        aluna,
      );
    assert.equal((await guardar(aulas[1])).status, 204);
    assert.equal((await guardar('64b000000000000000000000')).status, 404);
    assert.equal((await guardar(undefined)).status, 400);
    const leitor = (await obter('/api/eu/cursos/etiqueta-a-mesa')).body.dados;
    assert.equal(leitor.progresso.ultimaAulaId, aulas[1]);
    const lista = (await obter('/api/eu/cursos')).body.dados;
    assert.equal(lista[0].progresso.ultimaAulaId, aulas[1]);
  });
});

describe('GET /api/eu/cursos', () => {
  test('só as inscrições ativas da própria pessoa, pela última atividade', async () => {
    const segundo = await novoCurso({ slug: 'protocolo', titulo: 'Protocolo' });
    const terceiro = await novoCurso({ slug: 'imagem', titulo: 'Imagem' });
    await inscrever(aluna);
    await Inscricao.create({
      alunoId: aluna.utilizador._id,
      cursoId: segundo._id,
      origem: 'manual',
      concedidaPor: admin.utilizador._id,
      concedidaEm: new Date(),
    });
    await Inscricao.create({
      alunoId: aluna.utilizador._id,
      cursoId: terceiro._id,
      origem: 'manual',
      concedidaPor: admin.utilizador._id,
      concedidaEm: new Date(),
      ativa: false,
    });
    await inscrever(outra);
    await marcar(aulas[0]);

    const resposta = await obter('/api/eu/cursos');
    assert.equal(resposta.status, 200);
    assert.deepEqual(
      resposta.body.dados.map((d) => d.curso.slug),
      ['etiqueta-a-mesa', 'protocolo'],
    );
    const [primeiro] = resposta.body.dados;
    assert.deepEqual(primeiro.progresso, {
      percentagem: 33,
      aulasConcluidas: 1,
      ultimaAulaId: null,
      concluidoEm: null,
    });
    assert.equal(primeiro.certificado, null);
    assert.equal(primeiro.curso.modulos, undefined);
    assert.deepEqual((await obter('/api/eu/cursos', admin)).body.dados, []);
  });
});
