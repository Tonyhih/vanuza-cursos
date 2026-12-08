import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { criarApp } from '../src/app.js';
import { gerarSlug } from '../src/utilitarios/slug.js';
import { configTeste } from './ajuda/config.js';
import { iniciarBdMemoria, limparColecoes, pararBdMemoria } from './ajuda/bd.js';
import { criarSessao } from './ajuda/sessoes.js';

const config = configTeste();
let app;
let admin;
let aluna;

const AULA = { titulo: 'Os talheres', idVideo: 'dQw4w9WgXcQ', duracaoMin: 12 };
const CURSO = {
  titulo: 'Etiqueta à Mesa',
  resumo: 'Tudo o que precisa para estar à vontade num jantar formal.',
  descricao: 'Um curso prático sobre comportamento à mesa, do pequeno-almoço ao jantar de gala.',
  aprendizagens: ['Usar os talheres pela ordem certa'],
  precoKz: 25000,
  modulos: [
    {
      titulo: 'Começar',
      aulas: [
        AULA,
        {
          ...AULA,
          titulo: 'Os copos',
          idVideo: 'https://youtu.be/aB3_-9xYz01',
          duracaoMin: 8,
          gratuita: true,
        },
      ],
    },
  ],
};

const comToken = (pedido, token = admin.token) => pedido.set('Authorization', `Bearer ${token}`);
const criar = (corpo = CURSO, token) =>
  comToken(request(app).post('/api/admin/cursos').send(corpo), token);
const obter = (id) => comToken(request(app).get(`/api/admin/cursos/${id}`));
const editar = (id, corpo) => comToken(request(app).put(`/api/admin/cursos/${id}`).send(corpo));
const mudarEstado = (id, estado, versao) =>
  comToken(request(app).patch(`/api/admin/cursos/${id}/estado`).send({ estado, versao }));

/** Corpo de edição a partir do CursoAdmin devolvido pela API (como faz o editor). */
function paraEdicao(curso) {
  return {
    slug: curso.slug,
    titulo: curso.titulo,
    resumo: curso.resumo,
    descricao: curso.descricao,
    aprendizagens: curso.aprendizagens,
    precoKz: curso.precoKz,
    destaque: curso.destaque,
    ordem: curso.ordem,
    modulos: curso.modulos.map((modulo) => ({
      id: modulo.id,
      titulo: modulo.titulo,
      aulas: modulo.aulas.map(({ descricao, ...aula }) => ({
        ...aula,
        ...(descricao ? { descricao } : {}),
      })),
    })),
    versao: curso.versao,
  };
}

const colecao = (nome) => mongoose.connection.db.collection(nome);

before(iniciarBdMemoria);
after(pararBdMemoria);
beforeEach(async () => {
  await limparColecoes();
  app = criarApp(config);
  admin = await criarSessao('admin', config);
  aluna = await criarSessao('aluno', config);
});

test('gerarSlug: sem acentos, minúsculas, hífenes simples', () => {
  assert.equal(gerarSlug('Etiqueta à Mesa (Nível 1)'), 'etiqueta-a-mesa-nivel-1');
  assert.equal(gerarSlug('  --Olá,   Mundo!--  '), 'ola-mundo');
  assert.equal(gerarSlug('ç'.repeat(3)), 'ccc');
  assert.equal(gerarSlug('a'.repeat(100)).length, 80);
});

describe('POST /api/admin/cursos', () => {
  test('201 em rascunho, slug gerado, derivados calculados, IDs do YouTube extraídos', async () => {
    const resposta = await criar();
    assert.equal(resposta.status, 201);
    const curso = resposta.body.dados;
    assert.equal(curso.slug, 'etiqueta-a-mesa');
    assert.equal(curso.estado, 'rascunho');
    assert.equal(curso.totalAulas, 2);
    assert.equal(curso.duracaoTotalMin, 20);
    assert.equal(curso.versao, 0);
    assert.equal(curso.modulos[0].aulas[1].idVideo, 'aB3_-9xYz01');
    assert.equal(curso.modulos[0].aulas[1].gratuita, true);
    assert.match(curso.modulos[0].aulas[0].id, /^[a-f0-9]{24}$/);
  });

  test('título repetido gera um slug livre; slug explícito repetido → 409 SLUG_EM_USO', async () => {
    await criar();
    assert.equal((await criar()).body.dados.slug, 'etiqueta-a-mesa-2');
    const repetido = await criar({ ...CURSO, slug: 'etiqueta-a-mesa' });
    assert.equal(repetido.status, 409);
    assert.equal(repetido.body.erro.codigo, 'SLUG_EM_USO');
  });

  test('derivados e estado nunca vêm do cliente → 400', async () => {
    for (const extra of [{ totalAulas: 99 }, { duracaoTotalMin: 1 }, { estado: 'publicado' }]) {
      const resposta = await criar({ ...CURSO, ...extra });
      assert.equal(resposta.status, 400, JSON.stringify(extra));
    }
  });

  test('validação: preço, vídeo, tamanhos → 400 com o campo', async () => {
    const casos = [
      [{ precoKz: 0 }, 'precoKz'],
      [{ precoKz: 10.5 }, 'precoKz'],
      [{ resumo: 'curto' }, 'resumo'],
      [{ slug: 'Com Espaços' }, 'slug'],
      [{ imagemCapaUrl: 'http://exemplo.ao/capa.jpg' }, 'imagemCapaUrl'],
      [{ modulos: [{ titulo: 'M', aulas: [] }] }, 'modulos.0.titulo'],
      [
        { modulos: [{ titulo: 'Mod', aulas: [{ ...AULA, idVideo: 'https://vimeo.com/1' }] }] },
        'modulos.0.aulas.0.idVideo',
      ],
      [
        { modulos: [{ titulo: 'Mod', aulas: [{ ...AULA, duracaoMin: 0 }] }] },
        'modulos.0.aulas.0.duracaoMin',
      ],
    ];
    for (const [extra, campo] of casos) {
      const resposta = await criar({ ...CURSO, ...extra });
      assert.equal(resposta.status, 400, JSON.stringify(extra));
      assert.ok(
        resposta.body.erro.detalhes.some((detalhe) => detalhe.campo === campo),
        `${campo}: ${JSON.stringify(resposta.body.erro.detalhes)}`,
      );
    }
  });

  test('aluna → 403 em todas as rotas de cursos', async () => {
    const { body } = await criar();
    const id = body.dados.id;
    const pedidos = [
      request(app).get('/api/admin/cursos'),
      request(app).post('/api/admin/cursos').send(CURSO),
      request(app).get(`/api/admin/cursos/${id}`),
      request(app).put(`/api/admin/cursos/${id}`).send(CURSO),
      request(app).patch(`/api/admin/cursos/${id}/estado`).send({ estado: 'publicado', versao: 0 }),
      request(app).delete(`/api/admin/cursos/${id}`),
    ];
    for (const pedido of pedidos) {
      assert.equal((await comToken(pedido, aluna.token)).status, 403);
    }
  });
});

describe('GET /api/admin/cursos', () => {
  test('lista por ordem, sem módulos, com inscrições ativas e filtro por estado', async () => {
    const a = (await criar({ ...CURSO, titulo: 'Curso A', ordem: 2 })).body.dados;
    const b = (await criar({ ...CURSO, titulo: 'Curso B', ordem: 1 })).body.dados;
    await mudarEstado(a.id, 'publicado', 0);
    await colecao('inscricoes').insertMany([
      {
        alunoId: new mongoose.Types.ObjectId(),
        cursoId: new mongoose.Types.ObjectId(a.id),
        ativa: true,
      },
      {
        alunoId: new mongoose.Types.ObjectId(),
        cursoId: new mongoose.Types.ObjectId(a.id),
        ativa: false,
      },
    ]);

    const lista = (await comToken(request(app).get('/api/admin/cursos'))).body.dados;
    assert.deepEqual(
      lista.map((curso) => curso.titulo),
      ['Curso B', 'Curso A'],
    );
    assert.equal(lista[1].inscricoesAtivas, 1);
    assert.equal(lista[0].modulos, undefined);

    const publicados = await comToken(request(app).get('/api/admin/cursos?estado=publicado'));
    assert.deepEqual(
      publicados.body.dados.map((curso) => curso.id),
      [a.id],
    );
    assert.ok(b.id);
    assert.equal((await comToken(request(app).get('/api/admin/cursos?estado=outro'))).status, 400);
  });

  test('id inexistente ou inválido → 404', async () => {
    assert.equal((await obter(new mongoose.Types.ObjectId())).status, 404);
    assert.equal((await obter('nao-e-um-id')).status, 404);
  });
});

describe('PUT /api/admin/cursos/:id', () => {
  test('mantém os IDs das aulas ao reordenar e mover entre módulos; aulas novas recebem ID', async () => {
    const curso = (await criar()).body.dados;
    const [aula1, aula2] = curso.modulos[0].aulas;
    const corpo = paraEdicao(curso);
    corpo.modulos = [
      { ...corpo.modulos[0], aulas: [corpo.modulos[0].aulas[1]] },
      { titulo: 'Segundo módulo', aulas: [corpo.modulos[0].aulas[0], { ...AULA, titulo: 'Nova' }] },
    ];

    const resposta = await editar(curso.id, corpo);
    assert.equal(resposta.status, 200);
    const editado = resposta.body.dados;
    assert.equal(editado.modulos[0].id, curso.modulos[0].id);
    assert.equal(editado.modulos[0].aulas[0].id, aula2.id);
    assert.equal(editado.modulos[1].aulas[0].id, aula1.id);
    assert.match(editado.modulos[1].aulas[1].id, /^[a-f0-9]{24}$/);
    assert.equal(editado.totalAulas, 3);
    assert.equal(editado.duracaoTotalMin, 32);
    assert.equal(editado.versao, 1);
  });

  test('versão antiga → 409 VERSAO_DESATUALIZADA', async () => {
    const curso = (await criar()).body.dados;
    const primeira = await editar(curso.id, { ...paraEdicao(curso), precoKz: 30000 });
    assert.equal(primeira.body.dados.versao, 1);
    // A segunda janela ainda tem a versão 0.
    const resposta = await editar(curso.id, { ...paraEdicao(curso), titulo: 'Outro título' });
    assert.equal(resposta.status, 409);
    assert.equal(resposta.body.erro.codigo, 'VERSAO_DESATUALIZADA');
  });

  test('IDs de aulas de outro curso ou repetidos → 400', async () => {
    const curso = (await criar()).body.dados;
    const outro = (await criar({ ...CURSO, titulo: 'Outro curso' })).body.dados;
    const estranho = paraEdicao(curso);
    estranho.modulos[0].aulas[0].id = outro.modulos[0].aulas[0].id;
    let resposta = await editar(curso.id, estranho);
    assert.equal(resposta.status, 400);
    assert.equal(resposta.body.erro.detalhes[0].campo, 'modulos.0.aulas.0.id');

    const repetido = paraEdicao(curso);
    repetido.modulos[0].aulas[1].id = repetido.modulos[0].aulas[0].id;
    resposta = await editar(curso.id, repetido);
    assert.equal(resposta.status, 400);
  });

  test('remover uma aula com progresso → 409 TEM_DEPENDENCIAS; sem progresso, pode', async () => {
    const curso = (await criar()).body.dados;
    const [aula1, aula2] = curso.modulos[0].aulas;
    await colecao('inscricoes').insertOne({
      cursoId: new mongoose.Types.ObjectId(curso.id),
      ativa: true,
      progresso: { aulasConcluidas: [new mongoose.Types.ObjectId(aula1.id)] },
    });

    const semAula1 = paraEdicao(curso);
    semAula1.modulos[0].aulas = semAula1.modulos[0].aulas.filter((aula) => aula.id !== aula1.id);
    const recusado = await editar(curso.id, semAula1);
    assert.equal(recusado.status, 409);
    assert.equal(recusado.body.erro.codigo, 'TEM_DEPENDENCIAS');

    const semAula2 = paraEdicao(curso);
    semAula2.modulos[0].aulas = semAula2.modulos[0].aulas.filter((aula) => aula.id !== aula2.id);
    assert.equal((await editar(curso.id, semAula2)).status, 200);
  });

  test('o slug só muda em rascunho', async () => {
    const curso = (await criar()).body.dados;
    const renomeado = await editar(curso.id, { ...paraEdicao(curso), slug: 'mesa-elegante' });
    assert.equal(renomeado.body.dados.slug, 'mesa-elegante');

    const publicado = (await mudarEstado(curso.id, 'publicado', 1)).body.dados;
    const resposta = await editar(curso.id, { ...paraEdicao(publicado), slug: 'outro-endereco' });
    assert.equal(resposta.status, 422);
    assert.equal(resposta.body.erro.codigo, 'REGRA_NEGOCIO');
  });
});

describe('PATCH /api/admin/cursos/:id/estado', () => {
  test('publicar sem aulas → 422 REGRA_NEGOCIO; com aulas → publicado com data', async () => {
    const vazio = (await criar({ ...CURSO, titulo: 'Sem aulas', modulos: [] })).body.dados;
    const recusado = await mudarEstado(vazio.id, 'publicado', 0);
    assert.equal(recusado.status, 422);
    assert.equal(recusado.body.erro.codigo, 'REGRA_NEGOCIO');
    assert.equal(recusado.body.erro.detalhes[0].campo, 'modulos');

    const curso = (await criar()).body.dados;
    const resposta = await mudarEstado(curso.id, 'publicado', 0);
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.estado, 'publicado');
    assert.ok(resposta.body.dados.publicadoEm);
  });

  test('um curso publicado não pode ficar sem aulas', async () => {
    const curso = (await mudarEstado((await criar()).body.dados.id, 'publicado', 0)).body.dados;
    const resposta = await editar(curso.id, { ...paraEdicao(curso), modulos: [] });
    assert.equal(resposta.status, 422);
  });

  test('voltar a rascunho com inscrições → 409; arquivar pode sempre', async () => {
    const curso = (await mudarEstado((await criar()).body.dados.id, 'publicado', 0)).body.dados;
    await colecao('inscricoes').insertOne({
      cursoId: new mongoose.Types.ObjectId(curso.id),
      ativa: true,
    });
    const recusado = await mudarEstado(curso.id, 'rascunho', curso.versao);
    assert.equal(recusado.status, 409);
    assert.equal(recusado.body.erro.codigo, 'TEM_DEPENDENCIAS');
    const arquivado = await mudarEstado(curso.id, 'arquivado', curso.versao);
    assert.equal(arquivado.status, 200);
    assert.equal(arquivado.body.dados.estado, 'arquivado');
  });

  test('versão antiga → 409', async () => {
    const curso = (await criar()).body.dados;
    await editar(curso.id, { ...paraEdicao(curso), precoKz: 30000 });
    assert.equal((await mudarEstado(curso.id, 'publicado', 0)).status, 409);
  });
});

describe('DELETE /api/admin/cursos/:id', () => {
  test('sem pedidos nem inscrições → 204', async () => {
    const curso = (await criar()).body.dados;
    assert.equal(
      (await comToken(request(app).delete(`/api/admin/cursos/${curso.id}`))).status,
      204,
    );
    assert.equal((await obter(curso.id)).status, 404);
  });

  test('com pedidos → 409 TEM_DEPENDENCIAS', async () => {
    const curso = (await criar()).body.dados;
    await colecao('pedidos').insertOne({ cursoId: new mongoose.Types.ObjectId(curso.id) });
    const resposta = await comToken(request(app).delete(`/api/admin/cursos/${curso.id}`));
    assert.equal(resposta.status, 409);
    assert.equal(resposta.body.erro.codigo, 'TEM_DEPENDENCIAS');
  });
});
