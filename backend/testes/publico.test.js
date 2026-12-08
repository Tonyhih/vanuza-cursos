import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { Curso } from '../src/modulos/cursos/modelo.js';
import { configTeste } from './ajuda/config.js';
import { iniciarBdMemoria, limparColecoes, pararBdMemoria } from './ajuda/bd.js';

const config = configTeste();
let app;

// IDs com 11 caracteres válidos; os pagos nunca podem aparecer numa resposta pública.
const PAGOS = ['PAGOpago001', 'PAGOpago002', 'PAGOpago003'];
const GRATIS = 'GRATISgra01';

function novoCurso(dados = {}) {
  return Curso.create({
    titulo: 'Etiqueta à Mesa',
    slug: 'etiqueta-a-mesa',
    resumo: 'Regras práticas para refeições formais.',
    descricao: 'Um curso completo sobre como estar à mesa.',
    aprendizagens: ['Usar os talheres'],
    precoKz: 25000,
    estado: 'publicado',
    idVideoApresentacao: 'APRESENTA01',
    modulos: [
      {
        titulo: 'Começar',
        aulas: [
          {
            titulo: 'Amostra',
            idVideo: GRATIS,
            duracaoMin: 5,
            gratuita: true,
            descricao: 'Notas.',
          },
          { titulo: 'Os talheres', idVideo: PAGOS[0], duracaoMin: 12, descricao: 'Privado.' },
        ],
      },
      {
        titulo: 'Avançado',
        aulas: [
          { titulo: 'Os copos', idVideo: PAGOS[1], duracaoMin: 8 },
          { titulo: 'O guardanapo', idVideo: PAGOS[2], duracaoMin: 6, gratuita: false },
        ],
      },
    ],
    ...dados,
  });
}

before(iniciarBdMemoria);
after(pararBdMemoria);
beforeEach(async () => {
  await limparColecoes();
  app = criarApp(config);
});

describe('Segurança: vídeos pagos nunca saem nas rotas públicas', () => {
  test('nenhum idVideo pago no catálogo, na lista ou no detalhe', async () => {
    await novoCurso();
    await novoCurso({ slug: 'outro', titulo: 'Outro', destaque: true });
    for (const caminho of [
      '/api/publico/catalogo',
      '/api/publico/cursos',
      '/api/publico/cursos/etiqueta-a-mesa',
      '/api/publico/cursos/outro',
    ]) {
      const resposta = await request(app).get(caminho);
      assert.equal(resposta.status, 200, caminho);
      for (const id of PAGOS) assert.ok(!resposta.text.includes(id), `${id} em ${caminho}`);
      assert.ok(!resposta.text.includes('Privado.'), `descrição de aula em ${caminho}`);
    }
  });

  test('detalhe: só a aula gratuita traz idVideo', async () => {
    await novoCurso();
    const { body } = await request(app).get('/api/publico/cursos/etiqueta-a-mesa');
    const aulas = body.dados.modulos.flatMap((modulo) => modulo.aulas);
    assert.equal(aulas.length, 4);
    assert.deepEqual(
      aulas.filter((aula) => 'idVideo' in aula).map((aula) => aula.idVideo),
      [GRATIS],
    );
    for (const aula of aulas) {
      assert.deepEqual(
        Object.keys(aula).sort(),
        aula.gratuita
          ? ['duracaoMin', 'gratuita', 'id', 'idVideo', 'titulo']
          : ['duracaoMin', 'gratuita', 'id', 'titulo'],
      );
    }
  });
});

describe('GET /api/publico/cursos/:slug', () => {
  test('CursoDetalhe com os campos do contrato e cache pública', async () => {
    await novoCurso({ publicoAlvo: 'Quem recebe convidados.' });
    const resposta = await request(app).get('/api/publico/cursos/ETIQUETA-A-MESA');
    assert.equal(resposta.status, 200);
    assert.equal(resposta.headers['cache-control'], 'public, max-age=60');
    assert.deepEqual(Object.keys(resposta.body.dados).sort(), [
      'aprendizagens',
      'descricao',
      'destaque',
      'duracaoTotalMin',
      'id',
      'idVideoApresentacao',
      'imagemCapaUrl',
      'modulos',
      'precoKz',
      'publicoAlvo',
      'resumo',
      'slug',
      'titulo',
      'totalAulas',
    ]);
    assert.equal(resposta.body.dados.totalAulas, 4);
    assert.equal(resposta.body.dados.duracaoTotalMin, 31);
  });

  test('rascunho, arquivado, inexistente e slug impossível → 404 (sem cache)', async () => {
    await novoCurso({ slug: 'rascunho', estado: 'rascunho' });
    await novoCurso({ slug: 'arquivado', estado: 'arquivado' });
    for (const slug of ['rascunho', 'arquivado', 'nao-existe', 'a%24ne', 'x'.repeat(81)]) {
      const resposta = await request(app).get(`/api/publico/cursos/${slug}`);
      assert.equal(resposta.status, 404, slug);
      assert.equal(resposta.body.erro.codigo, 'NAO_ENCONTRADO');
      assert.equal(resposta.headers['cache-control'], 'no-store');
    }
  });
});

describe('GET /api/publico/cursos', () => {
  test('só publicados; destaques primeiro, depois a ordem', async () => {
    await novoCurso({ slug: 'c-ordem-2', ordem: 2 });
    await novoCurso({ slug: 'c-ordem-1', ordem: 1 });
    await novoCurso({ slug: 'c-destaque', ordem: 9, destaque: true });
    await novoCurso({ slug: 'c-rascunho', estado: 'rascunho' });
    await novoCurso({ slug: 'c-arquivado', estado: 'arquivado' });
    const { body } = await request(app).get('/api/publico/cursos');
    assert.deepEqual(
      body.dados.map((curso) => curso.slug),
      ['c-destaque', 'c-ordem-1', 'c-ordem-2'],
    );
    assert.equal(body.paginacao, undefined);
    assert.ok(!('modulos' in body.dados[0]));
    assert.ok(!('estado' in body.dados[0]));
  });

  test('a consulta usa o índice Q4', async () => {
    await Curso.syncIndexes();
    const plano = await Curso.find({ estado: 'publicado' })
      .sort({ destaque: -1, ordem: 1, publicadoEm: -1 })
      .explain('queryPlanner');
    assert.match(JSON.stringify(plano), /estado_1_destaque_-1_ordem_1/);
  });
});

describe('GET /api/publico/catalogo', () => {
  test('cursos, workshops (sem nenhum publicado), configurações públicas e data', async () => {
    await novoCurso();
    const resposta = await request(app).get('/api/publico/catalogo');
    assert.equal(resposta.status, 200);
    assert.equal(resposta.headers['cache-control'], 'public, max-age=60');
    const { cursos, workshops, configuracoes, geradoEm } = resposta.body.dados;
    assert.equal(cursos.length, 1);
    assert.deepEqual(workshops, []);
    assert.ok('mensagemWhatsapp' in configuracoes);
    assert.ok(!('certificado' in configuracoes));
    assert.ok(!Number.isNaN(Date.parse(geradoEm)));
  });

  test('sem cursos publicados devolve listas vazias', async () => {
    const { body } = await request(app).get('/api/publico/catalogo');
    assert.deepEqual(body.dados.cursos, []);
  });
});
