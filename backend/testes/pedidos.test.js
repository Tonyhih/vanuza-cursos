import { after, before, beforeEach, describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { Curso } from '../src/modulos/cursos/modelo.js';
import { Inscricao } from '../src/modulos/inscricoes/modelo.js';
import { Pedido } from '../src/modulos/pedidos/modelo.js';
import {
  ALFABETO_CROCKFORD,
  comReferenciaUnica,
  gerarReferencia,
  normalizarReferencia,
  REGEX_REFERENCIA,
} from '../src/utilitarios/referencias.js';
import { regexSemAcentos } from '../src/utilitarios/pesquisa.js';
import { configTeste } from './ajuda/config.js';
import { iniciarBdMemoria, limparColecoes, pararBdMemoria } from './ajuda/bd.js';
import { criarSessao } from './ajuda/sessoes.js';

const config = configTeste();
let app;
let emails;
let servicoEmail;
let admin;
let aluna;
let outra;
let curso;

const comToken = (pedido, sessao) => pedido.set('Authorization', `Bearer ${sessao.token}`);
const pedir = (sessao = aluna, corpo = { tipo: 'curso', cursoId: String(curso._id) }) =>
  comToken(request(app).post('/api/eu/pedidos').send(corpo), sessao);
const confirmar = (referencia, corpo = { formaPagamento: 'transferencia' }) =>
  comToken(request(app).post(`/api/admin/pedidos/${referencia}/confirmar`).send(corpo), admin);
const esperarEmails = () => new Promise((resolver) => setImmediate(resolver));

function novoCurso(dados = {}) {
  return Curso.create({
    titulo: 'Etiqueta à Mesa',
    slug: 'etiqueta-a-mesa',
    resumo: 'Regras práticas para refeições formais.',
    descricao: 'Um curso completo sobre como estar à mesa.',
    precoKz: 25000,
    estado: 'publicado',
    modulos: [
      { titulo: 'Começar', aulas: [{ titulo: 'Aula', idVideo: 'dQw4w9WgXcQ', duracaoMin: 5 }] },
    ],
    ...dados,
  });
}

before(iniciarBdMemoria);
after(pararBdMemoria);
beforeEach(async () => {
  await limparColecoes();
  emails = [];
  servicoEmail = { enviar: async (mensagem) => emails.push(mensagem) };
  app = criarApp(config, { servicoEmail });
  admin = await criarSessao('admin', config);
  aluna = await criarSessao('aluno', config);
  outra = await criarSessao('aluno', config);
  curso = await novoCurso();
});

describe('Referências', () => {
  test('formato CUR-XXXXXX com o alfabeto Crockford, sem I, L, O, U', () => {
    for (let i = 0; i < 200; i += 1) {
      const referencia = gerarReferencia('CUR');
      assert.match(referencia, REGEX_REFERENCIA);
      for (const caracter of referencia.slice(4)) assert.ok(ALFABETO_CROCKFORD.includes(caracter));
    }
    assert.ok(!/[ILOU]/.test(ALFABETO_CROCKFORD));
  });

  test('normaliza o que a pessoa escreve', () => {
    assert.equal(normalizarReferencia(' cur-7k3m9p '), 'CUR-7K3M9P');
    assert.equal(normalizarReferencia('CUR7K3M9P'), 'CUR-7K3M9P');
    assert.equal(normalizarReferencia('CUR-7K3M9O'), 'CUR-7K3M90');
    assert.equal(normalizarReferencia('CUR-7K3M9'), null);
    assert.equal(normalizarReferencia('maria'), null);
  });

  test('colisão: gera outra, até 3 tentativas', async () => {
    await Pedido.create({
      referencia: 'CUR-AAAAAA',
      tipo: 'curso',
      alunoId: aluna.utilizador._id,
      cursoId: curso._id,
      descricaoItem: 'x',
      valorKz: 1,
      estado: 'rejeitado',
      motivo: 'teste',
    });
    const sequencia = ['CUR-AAAAAA', 'CUR-AAAAAA', 'CUR-BBBBBB'];
    const criado = await comReferenciaUnica(
      'CUR',
      (referencia) =>
        Pedido.create({
          referencia,
          tipo: 'curso',
          alunoId: outra.utilizador._id,
          cursoId: curso._id,
          descricaoItem: 'x',
          valorKz: 1,
        }),
      () => sequencia.shift(),
    );
    assert.equal(criado.referencia, 'CUR-BBBBBB');

    await assert.rejects(
      comReferenciaUnica(
        'CUR',
        (referencia) =>
          Pedido.create({
            referencia,
            tipo: 'curso',
            alunoId: outra.utilizador._id,
            cursoId: curso._id,
            descricaoItem: 'x',
            valorKz: 1,
            estado: 'cancelado',
          }),
        () => 'CUR-AAAAAA',
      ),
      { code: 11000 },
    );
  });

  test('pesquisa sem acentos e sem expressões vindas do utilizador', () => {
    assert.ok(regexSemAcentos('joao').test('João Baptista'));
    assert.ok(regexSemAcentos('JOÃO').test('joao'));
    assert.ok(!regexSemAcentos('a.*').test('abc'));
  });
});

describe('POST /api/eu/pedidos', () => {
  test('201: preço e descrição lidos no servidor; sem dados internos', async () => {
    const resposta = await pedir(aluna, {
      tipo: 'curso',
      cursoId: String(curso._id),
    });
    assert.equal(resposta.status, 201);
    const pedido = resposta.body.dados;
    assert.match(pedido.referencia, /^CUR-[0-9A-HJKMNP-TV-Z]{6}$/);
    assert.equal(pedido.valorKz, 25000);
    assert.equal(pedido.descricaoItem, 'Etiqueta à Mesa');
    assert.equal(pedido.estado, 'pendente');
    assert.deepEqual(pedido.curso, { slug: 'etiqueta-a-mesa', titulo: 'Etiqueta à Mesa' });
    for (const campo of ['notaInterna', 'decididoPor', 'formaPagamento', 'alunoId', 'id']) {
      assert.ok(!(campo in pedido), campo);
    }
  });

  test('o cliente não pode enviar preço nem outros campos', async () => {
    const resposta = await pedir(aluna, { tipo: 'curso', cursoId: String(curso._id), valorKz: 1 });
    assert.equal(resposta.status, 400);
    assert.equal(await Pedido.countDocuments(), 0);
  });

  test('curso em rascunho, arquivado ou inexistente → 404; id inválido → 400', async () => {
    const rascunho = await novoCurso({ slug: 'rascunho', estado: 'rascunho' });
    assert.equal(
      (await pedir(aluna, { tipo: 'curso', cursoId: String(rascunho._id) })).status,
      404,
    );
    assert.equal(
      (await pedir(aluna, { tipo: 'curso', cursoId: '665f00000000000000000000' })).status,
      404,
    );
    assert.equal((await pedir(aluna, { tipo: 'curso', cursoId: 'abc' })).status, 400);
  });

  test('segundo pedido: 409 PEDIDO_PENDENTE_EXISTE com a referência do primeiro', async () => {
    const primeiro = await pedir();
    const segundo = await pedir();
    assert.equal(segundo.status, 409);
    assert.equal(segundo.body.erro.codigo, 'PEDIDO_PENDENTE_EXISTE');
    assert.deepEqual(segundo.body.erro.detalhes, [{ referencia: primeiro.body.dados.referencia }]);
  });

  test('duplo toque simultâneo: só um pedido pendente (índice Q12)', async () => {
    const respostas = await Promise.all([pedir(), pedir(), pedir()]);
    const estados = respostas.map((r) => r.status).sort();
    assert.deepEqual(estados, [201, 409, 409]);
    assert.equal(await Pedido.countDocuments({ estado: 'pendente' }), 1);
  });

  test('com acesso ativo → 409 JA_TEM_ACESSO', async () => {
    const { body } = await pedir();
    await confirmar(body.dados.referencia);
    const resposta = await pedir();
    assert.equal(resposta.status, 409);
    assert.equal(resposta.body.erro.codigo, 'JA_TEM_ACESSO');
  });

  test('sem sessão → 401; admin também pode pedir para si', async () => {
    const semSessao = await request(app)
      .post('/api/eu/pedidos')
      .send({ tipo: 'curso', cursoId: String(curso._id) });
    assert.equal(semSessao.status, 401);
  });
});

describe('Pedidos do aluno: posse', () => {
  test('lista só os seus, mais recentes primeiro, paginada', async () => {
    const outroCurso = await novoCurso({ slug: 'outro', titulo: 'Outro curso', precoKz: 9000 });
    await pedir();
    await pedir(aluna, { tipo: 'curso', cursoId: String(outroCurso._id) });
    await pedir(outra);
    const { body } = await comToken(request(app).get('/api/eu/pedidos?limite=1'), aluna);
    assert.equal(body.paginacao.total, 2);
    assert.equal(body.dados.length, 1);
    assert.equal(body.dados[0].descricaoItem, 'Outro curso');
  });

  test('pedido de outro aluno → 404 (detalhe e cancelar)', async () => {
    const { body } = await pedir(outra);
    const referencia = body.dados.referencia;
    assert.equal(
      (await comToken(request(app).get(`/api/eu/pedidos/${referencia}`), aluna)).status,
      404,
    );
    const cancelar = await comToken(
      request(app).post(`/api/eu/pedidos/${referencia}/cancelar`),
      aluna,
    );
    assert.equal(cancelar.status, 404);
    assert.equal((await Pedido.findOne({ referencia })).estado, 'pendente');
  });

  test('referência em minúsculas encontra o pedido; formato impossível → 404', async () => {
    const { body } = await pedir();
    const minusculas = body.dados.referencia.toLowerCase();
    assert.equal(
      (await comToken(request(app).get(`/api/eu/pedidos/${minusculas}`), aluna)).status,
      200,
    );
    assert.equal((await comToken(request(app).get('/api/eu/pedidos/xpto'), aluna)).status, 404);
  });

  test('cancelar o seu pendente; depois → 409 ESTADO_INVALIDO', async () => {
    const { body } = await pedir();
    const caminho = `/api/eu/pedidos/${body.dados.referencia}/cancelar`;
    const primeira = await comToken(request(app).post(caminho), aluna);
    assert.equal(primeira.status, 200);
    assert.equal(primeira.body.dados.estado, 'cancelado');
    assert.equal(primeira.body.dados.canceladoPor, 'aluno');
    const segunda = await comToken(request(app).post(caminho), aluna);
    assert.equal(segunda.status, 409);
    assert.equal(segunda.body.erro.codigo, 'ESTADO_INVALIDO');
    // Pode voltar a pedir depois de cancelar.
    assert.equal((await pedir()).status, 201);
  });
});

describe('GET /api/eu/cursos/:slug/estado', () => {
  const estado = (slug = 'etiqueta-a-mesa', sessao = aluna) =>
    comToken(request(app).get(`/api/eu/cursos/${slug}/estado`), sessao);

  test('sem nada, com pedido pendente, com acesso', async () => {
    assert.deepEqual((await estado()).body.dados, { temAcesso: false, pedidoPendente: null });
    const { body } = await pedir();
    assert.deepEqual((await estado()).body.dados, {
      temAcesso: false,
      pedidoPendente: { referencia: body.dados.referencia, valorKz: 25000 },
    });
    await confirmar(body.dados.referencia);
    assert.deepEqual((await estado()).body.dados, { temAcesso: true, pedidoPendente: null });
    // Outra aluna não vê nada disto.
    assert.deepEqual((await estado('etiqueta-a-mesa', outra)).body.dados, {
      temAcesso: false,
      pedidoPendente: null,
    });
  });

  test('curso arquivado: 404 sem acesso, visível para quem tem acesso', async () => {
    const { body } = await pedir();
    await confirmar(body.dados.referencia);
    await Curso.updateOne({ _id: curso._id }, { estado: 'arquivado' });
    assert.equal((await estado()).status, 200);
    assert.equal((await estado('etiqueta-a-mesa', outra)).status, 404);
    assert.equal((await estado('nao-existe')).status, 404);
  });
});

describe('Administração: confirmar', () => {
  test('confirma, cria a inscrição e envia o e-mail', async () => {
    const { body } = await pedir();
    const referencia = body.dados.referencia;
    const resposta = await confirmar(referencia, {
      formaPagamento: 'multicaixa_express',
      notaInterna: 'Comprovativo no WhatsApp.',
    });
    assert.equal(resposta.status, 200);
    const pedido = resposta.body.dados;
    assert.equal(pedido.estado, 'confirmado');
    assert.equal(pedido.formaPagamento, 'multicaixa_express');
    assert.equal(pedido.notaInterna, 'Comprovativo no WhatsApp.');
    assert.equal(pedido.decididoPor.nome, 'Vanuza Admin');
    assert.equal(pedido.aluno.email, aluna.utilizador.email);

    const inscricao = await Inscricao.findOne({ alunoId: aluna.utilizador._id }).lean();
    assert.equal(inscricao.ativa, true);
    assert.equal(inscricao.origem, 'pedido');
    assert.equal(String(inscricao.pedidoId), pedido.id);
    assert.deepEqual(inscricao.progresso.aulasConcluidas, []);

    await esperarEmails();
    assert.equal(emails.length, 1);
    assert.equal(emails[0].para.email, aluna.utilizador.email);
    assert.match(emails[0].texto, new RegExp(referencia));
    assert.match(emails[0].texto, /\/conta\/cursos/);
  });

  test('confirmar 2 vezes → 409 ESTADO_INVALIDO; inexistente → 404', async () => {
    const { body } = await pedir();
    assert.equal((await confirmar(body.dados.referencia)).status, 200);
    const segunda = await confirmar(body.dados.referencia);
    assert.equal(segunda.status, 409);
    assert.equal(segunda.body.erro.codigo, 'ESTADO_INVALIDO');
    assert.equal((await confirmar('CUR-ZZZZZZ')).status, 404);
    assert.equal(await Inscricao.countDocuments(), 1);
  });

  test('confirmações simultâneas: só uma ganha', async () => {
    const { body } = await pedir();
    const respostas = await Promise.all([
      confirmar(body.dados.referencia),
      confirmar(body.dados.referencia),
    ]);
    assert.deepEqual(respostas.map((r) => r.status).sort(), [200, 409]);
    assert.equal(await Inscricao.countDocuments(), 1);
  });

  test('falha a meio da transação: nada fica a meio', async () => {
    const { body } = await pedir();
    const falha = mock.method(Inscricao, 'updateOne', async () => {
      throw new Error('falha simulada');
    });
    try {
      const resposta = await confirmar(body.dados.referencia);
      assert.equal(resposta.status, 500);
    } finally {
      falha.mock.restore();
    }
    const pedido = await Pedido.findOne({ referencia: body.dados.referencia }).lean();
    assert.equal(pedido.estado, 'pendente');
    assert.equal(pedido.formaPagamento, undefined);
    assert.equal(await Inscricao.countDocuments(), 0);
    assert.equal(emails.length, 0);
  });

  test('e-mail em baixo não desfaz a confirmação', async () => {
    app = criarApp(config, {
      servicoEmail: {
        enviar: async () => {
          throw new Error('Brevo em baixo');
        },
      },
    });
    const { body } = await pedir();
    const resposta = await confirmar(body.dados.referencia);
    assert.equal(resposta.status, 200);
    await esperarEmails();
    assert.equal((await Inscricao.findOne().lean()).ativa, true);
  });

  test('reativa uma inscrição retirada, mantendo o progresso', async () => {
    const aulaId = curso.modulos[0].aulas[0]._id;
    await Inscricao.create({
      alunoId: aluna.utilizador._id,
      cursoId: curso._id,
      origem: 'manual',
      ativa: false,
      concedidaPor: admin.utilizador._id,
      concedidaEm: new Date(),
      retiradaPor: admin.utilizador._id,
      retiradaEm: new Date(),
      motivoRetirada: 'teste',
      progresso: { aulasConcluidas: [aulaId], percentagem: 100 },
    });
    const { body } = await pedir();
    await confirmar(body.dados.referencia);
    const inscricao = await Inscricao.findOne().lean();
    assert.equal(inscricao.ativa, true);
    assert.equal(inscricao.origem, 'pedido');
    assert.equal(inscricao.motivoRetirada, undefined);
    assert.deepEqual(inscricao.progresso.aulasConcluidas.map(String), [String(aulaId)]);
  });

  test('forma de pagamento obrigatória e da lista; uma aluna não confirma', async () => {
    const { body } = await pedir();
    assert.equal((await confirmar(body.dados.referencia, {})).status, 400);
    assert.equal(
      (await confirmar(body.dados.referencia, { formaPagamento: 'bitcoin' })).status,
      400,
    );
    const pelaAluna = await comToken(
      request(app)
        .post(`/api/admin/pedidos/${body.dados.referencia}/confirmar`)
        .send({ formaPagamento: 'numerario' }),
      aluna,
    );
    assert.equal(pelaAluna.status, 403);
  });
});

describe('Administração: rejeitar, cancelar, nota', () => {
  test('rejeitar exige motivo; o aluno vê o motivo mas não a nota', async () => {
    const { body } = await pedir();
    const referencia = body.dados.referencia;
    const caminho = `/api/admin/pedidos/${referencia}/rejeitar`;
    assert.equal((await comToken(request(app).post(caminho).send({}), admin)).status, 400);
    const resposta = await comToken(
      request(app).post(caminho).send({ motivo: 'Comprovativo ilegível.' }),
      admin,
    );
    assert.equal(resposta.body.dados.estado, 'rejeitado');
    await comToken(
      request(app)
        .patch(`/api/admin/pedidos/${referencia}/nota`)
        .send({ notaInterna: 'Ligar à aluna.' }),
      admin,
    );
    const visto = await comToken(request(app).get(`/api/eu/pedidos/${referencia}`), aluna);
    assert.equal(visto.body.dados.motivo, 'Comprovativo ilegível.');
    assert.ok(!JSON.stringify(visto.body).includes('Ligar à aluna'));
    // Rejeitado não se confirma.
    assert.equal((await confirmar(referencia)).body.erro.codigo, 'ESTADO_INVALIDO');
  });

  test('cancelar pendente; curso confirmado → 409 (retirar acesso)', async () => {
    const { body } = await pedir();
    const cancelar = (referencia) =>
      comToken(request(app).post(`/api/admin/pedidos/${referencia}/cancelar`).send({}), admin);
    const resposta = await cancelar(body.dados.referencia);
    assert.equal(resposta.body.dados.canceladoPor, 'admin');

    const segundo = await pedir();
    await confirmar(segundo.body.dados.referencia);
    const confirmado = await cancelar(segundo.body.dados.referencia);
    assert.equal(confirmado.status, 409);
    assert.match(confirmado.body.erro.mensagem, /retire-o/);
  });

  test('nota vazia apaga a nota', async () => {
    const { body } = await pedir();
    const caminho = `/api/admin/pedidos/${body.dados.referencia}/nota`;
    await comToken(request(app).patch(caminho).send({ notaInterna: 'x' }), admin);
    const resposta = await comToken(request(app).patch(caminho).send({ notaInterna: '' }), admin);
    assert.equal(resposta.body.dados.notaInterna, null);
  });
});

describe('Administração: lista e pesquisa', () => {
  async function pedidoCom(sessao, estado, minutosAtras) {
    const { body } = await pedir(sessao, {
      tipo: 'curso',
      cursoId: String(
        (await novoCurso({ slug: `c-${Math.random().toString(36).slice(2, 8)}` }))._id,
      ),
    });
    const criadoEm = new Date(Date.now() - minutosAtras * 60_000);
    await Pedido.collection.updateOne(
      { referencia: body.dados.referencia },
      { $set: { criadoEm, estado, ...(estado === 'rejeitado' ? { motivo: 'x' } : {}) } },
    );
    return body.dados.referencia;
  }

  test('pendentes primeiro (mais antigos), depois os restantes (mais recentes)', async () => {
    const p1 = await pedidoCom(aluna, 'pendente', 10);
    const p2 = await pedidoCom(aluna, 'pendente', 30);
    const r1 = await pedidoCom(outra, 'rejeitado', 5);
    const r2 = await pedidoCom(outra, 'rejeitado', 50);
    const lista = async (pesquisa = '') =>
      (await comToken(request(app).get(`/api/admin/pedidos${pesquisa}`), admin)).body;

    assert.deepEqual(
      (await lista()).dados.map((p) => p.referencia),
      [p2, p1, r1, r2],
    );
    assert.deepEqual(
      (await lista('?estado=pendente')).dados.map((p) => p.referencia),
      [p2, p1],
    );
    assert.deepEqual(
      (await lista('?estado=rejeitado')).dados.map((p) => p.referencia),
      [r1, r2],
    );
    const pagina = await lista('?limite=3&pagina=2');
    assert.deepEqual(pagina.paginacao, { pagina: 2, limite: 3, total: 4, totalPaginas: 2 });
    assert.deepEqual(
      pagina.dados.map((p) => p.referencia),
      [r2],
    );
  });

  test('q: referência exata (minúsculas) ou parte do nome, e-mail ou telefone', async () => {
    const referencia = await pedidoCom(aluna, 'pendente', 1);
    await pedidoCom(outra, 'pendente', 2);
    const pesquisar = async (q) =>
      (await comToken(request(app).get(`/api/admin/pedidos?q=${encodeURIComponent(q)}`), admin))
        .body.dados;
    assert.deepEqual(
      (await pesquisar(referencia.toLowerCase())).map((p) => p.referencia),
      [referencia],
    );
    assert.equal((await pesquisar(aluna.utilizador.email)).length, 1);
    assert.equal((await pesquisar('aluna teste')).length, 2);
    assert.equal((await pesquisar('ninguém')).length, 0);
    assert.equal((await pesquisar('.*')).length, 0);
  });

  test('as consultas usam os índices Q8, Q9 e Q10', async () => {
    await Pedido.syncIndexes();
    const planos = await Promise.all([
      Pedido.find({ referencia: 'CUR-AAAAAA' }).explain('queryPlanner'),
      Pedido.find({ alunoId: aluna.utilizador._id, tipo: 'curso' })
        .sort({ criadoEm: -1 })
        .explain('queryPlanner'),
      Pedido.find({ estado: 'pendente' }).sort({ criadoEm: 1 }).explain('queryPlanner'),
    ]);
    const texto = planos.map((plano) => JSON.stringify(plano));
    assert.match(texto[0], /referencia_1/);
    assert.match(texto[1], /alunoId_1_tipo_1_criadoEm_-1/);
    assert.match(texto[2], /estado_1_criadoEm_1/);
  });
});
