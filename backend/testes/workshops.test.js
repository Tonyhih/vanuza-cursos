import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { Pedido } from '../src/modulos/pedidos/modelo.js';
import { Workshop } from '../src/modulos/workshops/modelo.js';
import { diaLuanda, inicioDiaLuanda, dataHoraLuanda } from '../src/utilitarios/datas.js';
import { configTeste } from './ajuda/config.js';
import { iniciarBdMemoria, limparColecoes, pararBdMemoria } from './ajuda/bd.js';
import { criarSessao } from './ajuda/sessoes.js';

const config = configTeste();
let app;
let emails;
let admin;
let aluna;
let outra;

const UM_DIA = 24 * 60 * 60 * 1000;
/** Dia de Luanda daqui a n dias: "AAAA-MM-DD". */
const diaDaqui = (dias) => diaLuanda(new Date(Date.now() + dias * UM_DIA));
const DIA = diaDaqui(30);
const hora = (h, dia = DIA) => `${dia}T${String(h).padStart(2, '0')}:00:00+01:00`;

const WORKSHOP = {
  titulo: 'Etiqueta Social',
  resumo: 'Uma tarde prática sobre etiqueta social e à mesa.',
  descricao: 'Workshop presencial com exercícios práticos.',
  temas: [{ titulo: 'Etiqueta à mesa', pontos: ['Talheres', 'Copos'] }],
  data: DIA,
  local: { nome: 'Hotel Exemplo', endereco: 'Rua 1, n.º 2', cidade: 'Luanda' },
  sessoes: [
    {
      publico: 'Crianças',
      idadeMin: 6,
      idadeMax: 12,
      inicio: hora(9),
      fim: hora(12),
      precoKz: 15000,
      vagas: 20,
    },
    { publico: 'Adultos', inicio: hora(14), fim: hora(18), precoKz: 25000, vagas: 30 },
  ],
};

const comToken = (pedido, sessao = admin) => pedido.set('Authorization', `Bearer ${sessao.token}`);
const criar = (corpo = WORKSHOP, sessao) =>
  comToken(request(app).post('/api/admin/workshops').send(corpo), sessao);
const editar = (id, corpo) => comToken(request(app).put(`/api/admin/workshops/${id}`).send(corpo));
const mudarEstado = (id, estado, versao) =>
  comToken(request(app).patch(`/api/admin/workshops/${id}/estado`).send({ estado, versao }));
const pedir = (corpo, sessao = aluna) =>
  comToken(request(app).post('/api/eu/pedidos').send(corpo), sessao);
const confirmar = (referencia) =>
  comToken(
    request(app)
      .post(`/api/admin/pedidos/${referencia}/confirmar`)
      .send({ formaPagamento: 'transferencia' }),
  );

/** Corpo de edição a partir do WorkshopAdmin (como faz o editor). */
function paraEdicao(workshop) {
  return {
    slug: workshop.slug,
    titulo: workshop.titulo,
    resumo: workshop.resumo,
    descricao: workshop.descricao ?? undefined,
    temas: workshop.temas,
    data: workshop.data,
    local: { nome: workshop.local.nome, cidade: workshop.local.cidade },
    sessoes: workshop.sessoes.map(({ vagasOcupadas: _v, idadeMin, idadeMax, ...sessao }) => ({
      ...sessao,
      ...(idadeMin === null ? {} : { idadeMin, idadeMax }),
    })),
    versao: workshop.versao,
  };
}

/** Cria e publica um workshop; devolve o WorkshopAdmin publicado. */
async function publicado(corpo = WORKSHOP) {
  const criado = (await criar(corpo).expect(201)).body.dados;
  return (await mudarEstado(criado.id, 'publicado', criado.versao).expect(200)).body.dados;
}

const pedidoAdultos = (workshop, nome = 'Maria Silva', extra = {}) => ({
  tipo: 'workshop',
  workshopId: workshop.id,
  sessaoId: workshop.sessoes[1].id,
  participante: { nome, ...extra },
});

before(iniciarBdMemoria);
after(pararBdMemoria);
beforeEach(async () => {
  await limparColecoes();
  emails = [];
  app = criarApp(config, { servicoEmail: { enviar: async (m) => emails.push(m) } });
  admin = await criarSessao('admin', config);
  aluna = await criarSessao('aluno', config);
  outra = await criarSessao('aluno', config);
});

describe('administração de workshops', () => {
  test('só a administradora: aluno → 403', async () => {
    const resposta = await criar(WORKSHOP, aluna).expect(403);
    assert.equal(resposta.body.erro.codigo, 'SEM_PERMISSAO');
  });

  test('cria em rascunho, com slug gerado, data às 00:00 de Luanda e vagas livres', async () => {
    const { dados } = (await criar().expect(201)).body;
    assert.equal(dados.estado, 'rascunho');
    assert.equal(dados.slug, 'etiqueta-social');
    assert.equal(dados.data, inicioDiaLuanda(DIA).toISOString());
    assert.equal(dados.sessoes.length, 2);
    assert.ok(dados.sessoes.every((s) => s.id && s.vagasOcupadas === 0));
    assert.equal(dados.sessoes[1].idadeMin, null);
    assert.equal(dados.versao, 0);

    const segundo = (await criar().expect(201)).body.dados;
    assert.equal(segundo.slug, 'etiqueta-social-2');
    const repetido = await criar({ ...WORKSHOP, slug: 'etiqueta-social' }).expect(409);
    assert.equal(repetido.body.erro.codigo, 'SLUG_EM_USO');
  });

  test('valida idades, horário no dia do workshop e campos que não vêm do cliente', async () => {
    const [criancas, adultos] = WORKSHOP.sessoes;
    const casos = [
      [{ ...criancas, idadeMax: undefined }, 'sessoes.0.idadeMax'],
      [{ ...criancas, idadeMin: 13 }, 'sessoes.0.idadeMax'],
      [{ ...criancas, fim: hora(8) }, 'sessoes.0.fim'],
      [
        { ...criancas, inicio: hora(9, diaDaqui(31)), fim: hora(12, diaDaqui(31)) },
        'sessoes.0.inicio',
      ],
      [{ ...criancas, vagasOcupadas: 3 }, 'sessoes.0'],
    ];
    for (const [sessao, campo] of casos) {
      const resposta = await criar({ ...WORKSHOP, sessoes: [sessao, adultos] }).expect(400);
      assert.equal(resposta.body.erro.codigo, 'VALIDACAO');
      assert.ok(
        resposta.body.erro.detalhes.some((d) => d.campo.startsWith(campo)),
        `${campo}: ${JSON.stringify(resposta.body.erro.detalhes)}`,
      );
    }
    const seteSessoes = Array.from({ length: 7 }, () => adultos);
    await criar({ ...WORKSHOP, sessoes: seteSessoes }).expect(400);
  });

  test('editar mantém o id das sessões; versão antiga → 409; sessão de outro workshop → 400', async () => {
    const criado = (await criar().expect(201)).body.dados;
    const corpo = paraEdicao(criado);
    corpo.titulo = 'Etiqueta Social e à Mesa';
    corpo.sessoes[1].vagas = 40;
    corpo.sessoes.push({
      publico: 'Casais',
      inicio: hora(19),
      fim: hora(21),
      precoKz: 40000,
      vagas: 10,
    });
    const editado = (await editar(criado.id, corpo).expect(200)).body.dados;
    assert.equal(editado.titulo, 'Etiqueta Social e à Mesa');
    assert.equal(editado.sessoes[0].id, criado.sessoes[0].id);
    assert.equal(editado.sessoes[1].vagas, 40);
    assert.equal(editado.sessoes.length, 3);
    assert.equal(editado.versao, 1);

    const antiga = await editar(criado.id, corpo).expect(409);
    assert.equal(antiga.body.erro.codigo, 'VERSAO_DESATUALIZADA');

    const outro = (await criar().expect(201)).body.dados;
    const intrusa = paraEdicao(editado);
    intrusa.sessoes[0].id = outro.sessoes[0].id;
    const resposta = await editar(criado.id, intrusa).expect(400);
    assert.equal(resposta.body.erro.detalhes[0].campo, 'sessoes.0.id');
  });

  test('publicar exige sessões; voltar a rascunho com pedidos → 409', async () => {
    const vazio = (await criar({ ...WORKSHOP, sessoes: [] }).expect(201)).body.dados;
    const semSessoes = await mudarEstado(vazio.id, 'publicado', 0).expect(422);
    assert.equal(semSessoes.body.erro.codigo, 'REGRA_NEGOCIO');

    const workshop = await publicado();
    assert.equal(workshop.estado, 'publicado');
    await pedir(pedidoAdultos(workshop)).expect(201);
    const resposta = await mudarEstado(workshop.id, 'rascunho', workshop.versao).expect(409);
    assert.equal(resposta.body.erro.codigo, 'TEM_DEPENDENCIAS');
    const encerrado = (await mudarEstado(workshop.id, 'encerrado', workshop.versao).expect(200))
      .body.dados;
    assert.equal(encerrado.estado, 'encerrado');
  });

  test('sessão com inscrições não se remove; vagas abaixo das ocupadas → 422', async () => {
    const workshop = await publicado();
    const pedido = (await pedir(pedidoAdultos(workshop)).expect(201)).body.dados;

    const semAdultos = paraEdicao(workshop);
    semAdultos.sessoes.pop();
    const removida = await editar(workshop.id, semAdultos).expect(409);
    assert.equal(removida.body.erro.codigo, 'TEM_DEPENDENCIAS');

    await confirmar(pedido.referencia).expect(200);
    const atual = (await comToken(request(app).get(`/api/admin/workshops/${workshop.id}`))).body
      .dados;
    assert.equal(atual.sessoes[1].vagasOcupadas, 1);
    const corpo = paraEdicao(atual);
    corpo.sessoes[1].vagas = 0;
    await editar(workshop.id, corpo).expect(400); // mínimo 1 no esquema
    await Workshop.updateOne(
      { _id: workshop.id, 'sessoes._id': workshop.sessoes[1].id },
      { $set: { 'sessoes.$.vagasOcupadas': 5 } },
    );
    corpo.sessoes[1].vagas = 4;
    const poucas = await editar(workshop.id, corpo).expect(422);
    assert.equal(poucas.body.erro.detalhes[0].campo, 'sessoes.1.vagas');

    // A edição nunca repõe as vagas ocupadas que leu o editor.
    corpo.sessoes[1].vagas = 50;
    const editado = (await editar(workshop.id, corpo).expect(200)).body.dados;
    assert.equal(editado.sessoes[1].vagasOcupadas, 5);
  });

  test('apagar: sem pedidos 204, com pedidos 409', async () => {
    const rascunho = (await criar().expect(201)).body.dados;
    await comToken(request(app).delete(`/api/admin/workshops/${rascunho.id}`)).expect(204);
    await comToken(request(app).get(`/api/admin/workshops/${rascunho.id}`)).expect(404);
    await comToken(request(app).get('/api/admin/workshops/nao-e-um-id')).expect(404);

    const workshop = await publicado();
    await pedir(pedidoAdultos(workshop)).expect(201);
    const resposta = await comToken(
      request(app).delete(`/api/admin/workshops/${workshop.id}`),
    ).expect(409);
    assert.equal(resposta.body.erro.codigo, 'TEM_DEPENDENCIAS');
  });

  test('lista de inscritos: por sessão e nome, com o responsável', async () => {
    const workshop = await publicado();
    const criancas = (nome, idade) => ({
      tipo: 'workshop',
      workshopId: workshop.id,
      sessaoId: workshop.sessoes[0].id,
      participante: { nome, idade },
    });
    await pedir(pedidoAdultos(workshop, 'Zélia Costa')).expect(201);
    await pedir(criancas('Bruno Costa', 8), outra).expect(201);
    await pedir(criancas('Ana Costa', 10), outra).expect(201);
    const cancelado = (await pedir(pedidoAdultos(workshop, 'Carla'))).body.dados;
    await comToken(
      request(app).post(`/api/eu/pedidos/${cancelado.referencia}/cancelar`),
      aluna,
    ).expect(200);

    const { dados } = (
      await comToken(request(app).get(`/api/admin/workshops/${workshop.id}/inscritos`)).expect(200)
    ).body;
    assert.deepEqual(
      dados.map((linha) => linha.participante.nome),
      ['Ana Costa', 'Bruno Costa', 'Zélia Costa'],
    );
    assert.equal(dados[0].sessao.publico, 'Crianças');
    assert.equal(dados[0].participante.idade, 10);
    assert.equal(dados[0].responsavel.email, outra.utilizador.email);
    assert.equal(dados[0].responsavel.telefone, '+244923000000');

    const soAdultos = await comToken(
      request(app)
        .get(`/api/admin/workshops/${workshop.id}/inscritos`)
        .query({ sessaoId: workshop.sessoes[1].id, estado: 'cancelado' }),
    ).expect(200);
    assert.deepEqual(
      soAdultos.body.dados.map((linha) => linha.participante.nome),
      ['Carla'],
    );
    await comToken(
      request(app)
        .get(`/api/admin/workshops/${workshop.id}/inscritos`)
        .query({ sessaoId: String(workshop.id) }),
    ).expect(404);
  });
});

describe('workshops públicos', () => {
  test('futuros, passados, detalhe e catálogo; rascunho nunca aparece', async () => {
    const futuro = await publicado();
    await criar({ ...WORKSHOP, titulo: 'Rascunho Secreto' }).expect(201);
    const passadoDia = diaDaqui(-10);
    await Workshop.create({
      ...WORKSHOP,
      slug: 'workshop-antigo',
      titulo: 'Workshop Antigo',
      data: inicioDiaLuanda(passadoDia),
      estado: 'encerrado',
      sessoes: [
        { ...WORKSHOP.sessoes[1], inicio: hora(14, passadoDia), fim: hora(18, passadoDia) },
      ],
    });

    const futuros = (await request(app).get('/api/publico/workshops').expect(200)).body.dados;
    assert.deepEqual(
      futuros.map((w) => w.slug),
      ['etiqueta-social'],
    );
    assert.deepEqual(Object.keys(futuros[0]).sort(), [
      'data',
      'esgotado',
      'estado',
      'id',
      'imagemUrl',
      'local',
      'precoMinimoKz',
      'resumo',
      'slug',
      'titulo',
    ]);
    assert.equal(futuros[0].precoMinimoKz, 15000);
    assert.equal(futuros[0].esgotado, false);

    const passados = (await request(app).get('/api/publico/workshops?quando=passados').expect(200))
      .body.dados;
    assert.deepEqual(
      passados.map((w) => w.slug),
      ['workshop-antigo'],
    );

    const detalhe = (await request(app).get('/api/publico/workshops/Etiqueta-Social').expect(200))
      .body.dados;
    assert.equal(detalhe.id, futuro.id);
    assert.equal(detalhe.local.endereco, 'Rua 1, n.º 2');
    assert.equal(detalhe.sessoes[0].vagasDisponiveis, 20);
    assert.equal(detalhe.sessoes[0].inscricoesAbertas, true);
    assert.equal(detalhe.sessoes[0].vagasOcupadas, undefined);
    assert.equal(detalhe.motivoCancelamento, undefined);

    await request(app).get('/api/publico/workshops/rascunho-secreto').expect(404);
    await request(app).get('/api/publico/workshops/x').expect(404);

    const catalogo = (await request(app).get('/api/publico/catalogo').expect(200)).body.dados;
    assert.deepEqual(
      catalogo.workshops.map((w) => w.slug),
      ['etiqueta-social'],
    );
  });

  test('sessão esgotada e workshop esgotado', async () => {
    const workshop = await publicado();
    await Workshop.updateOne(
      { _id: workshop.id },
      { $set: { 'sessoes.0.vagasOcupadas': 20, 'sessoes.1.vagasOcupadas': 30 } },
    );
    const detalhe = (await request(app).get('/api/publico/workshops/etiqueta-social')).body.dados;
    assert.ok(detalhe.sessoes.every((s) => s.esgotada && s.vagasDisponiveis === 0));
    assert.equal(detalhe.esgotado, true);
  });
});

describe('pedidos de workshop', () => {
  test('cria o pedido com o preço e a descrição do servidor; não reserva vaga', async () => {
    const workshop = await publicado();
    const resposta = await pedir(pedidoAdultos(workshop)).expect(201);
    const pedido = resposta.body.dados;
    assert.match(pedido.referencia, /^WSH-/);
    assert.equal(pedido.valorKz, 25000);
    assert.equal(
      pedido.descricaoItem,
      `Workshop Etiqueta Social — Adultos, ${dataHoraLuanda(new Date(hora(14)))}`,
    );
    assert.match(pedido.descricaoItem, / 14h00$/);
    assert.deepEqual(pedido.participante, { nome: 'Maria Silva', idade: null });
    assert.equal(pedido.workshop.slug, 'etiqueta-social');
    assert.equal(pedido.workshop.local.cidade, 'Luanda');
    assert.equal(pedido.sessao.publico, 'Adultos');
    assert.equal(pedido.curso, undefined);

    const atual = await Workshop.findById(workshop.id).lean();
    assert.equal(atual.sessoes[1].vagasOcupadas, 0);

    const lista = await comToken(
      request(app).get('/api/eu/pedidos').query({ tipo: 'workshop' }),
      aluna,
    ).expect(200);
    assert.equal(lista.body.dados[0].sessao.id, workshop.sessoes[1].id);
  });

  test('idade obrigatória e dentro da faixa → 422', async () => {
    const workshop = await publicado();
    const criancas = (idade) => ({
      tipo: 'workshop',
      workshopId: workshop.id,
      sessaoId: workshop.sessoes[0].id,
      participante: { nome: 'Ana', ...(idade === undefined ? {} : { idade }) },
    });
    for (const idade of [undefined, 5, 13]) {
      const resposta = await pedir(criancas(idade)).expect(422);
      assert.equal(resposta.body.erro.codigo, 'REGRA_NEGOCIO');
      assert.equal(resposta.body.erro.detalhes[0].campo, 'participante.idade');
    }
    await pedir(criancas(12)).expect(201);
  });

  test('duplicados: mesmo participante na mesma sessão → 409 com a referência', async () => {
    const workshop = await publicado();
    const primeiro = (await pedir(pedidoAdultos(workshop)).expect(201)).body.dados;
    const repetido = await pedir(pedidoAdultos(workshop, '  maria   SÍLVA ')).expect(409);
    assert.equal(repetido.body.erro.codigo, 'PEDIDO_PENDENTE_EXISTE');
    assert.equal(repetido.body.erro.detalhes[0].referencia, primeiro.referencia);
    // Outro participante, ou outra conta: pode.
    await pedir(pedidoAdultos(workshop, 'João Silva')).expect(201);
    await pedir(pedidoAdultos(workshop), outra).expect(201);
  });

  test('inscrições fechadas e sessão esgotada → 409; rascunho → 404', async () => {
    const rascunho = (await criar().expect(201)).body.dados;
    await pedir(pedidoAdultos(rascunho)).expect(404);

    const workshop = await publicado();
    await Workshop.updateOne(
      { _id: workshop.id },
      { $set: { 'sessoes.1.inicio': new Date(Date.now() - 60_000) } },
    );
    const comecou = await pedir(pedidoAdultos(workshop)).expect(409);
    assert.equal(comecou.body.erro.codigo, 'INSCRICOES_FECHADAS');

    await Workshop.updateOne(
      { _id: workshop.id },
      { $set: { 'sessoes.1.inicio': new Date(hora(14)), 'sessoes.1.vagasOcupadas': 30 } },
    );
    const esgotada = await pedir(pedidoAdultos(workshop)).expect(409);
    assert.equal(esgotada.body.erro.codigo, 'SESSAO_ESGOTADA');

    await Workshop.updateOne({ _id: workshop.id }, { $set: { estado: 'encerrado' } });
    const encerrado = await pedir(pedidoAdultos(workshop)).expect(409);
    assert.equal(encerrado.body.erro.codigo, 'INSCRICOES_FECHADAS');
  });

  test('confirmar ocupa a vaga e envia o e-mail da inscrição', async () => {
    const workshop = await publicado();
    const pedido = (await pedir(pedidoAdultos(workshop)).expect(201)).body.dados;
    const confirmado = (await confirmar(pedido.referencia).expect(200)).body.dados;
    assert.equal(confirmado.estado, 'confirmado');
    assert.equal(confirmado.participante.nome, 'Maria Silva');
    const atual = await Workshop.findById(workshop.id).lean();
    assert.equal(atual.sessoes[1].vagasOcupadas, 1);

    await new Promise((resolver) => setImmediate(resolver));
    assert.equal(emails.length, 1);
    assert.match(emails[0].assunto, /^Inscrição confirmada: Workshop Etiqueta Social/);
    assert.match(emails[0].texto, /Participante: Maria Silva/);
    assert.match(emails[0].texto, /Hotel Exemplo, Rua 1, n\.º 2, Luanda/);
    assert.match(emails[0].texto, /\/conta\/workshops/);
  });

  test('concorrência: 2 confirmações para a última vaga → só 1 passa', async () => {
    const workshop = await publicado();
    await Workshop.updateOne({ _id: workshop.id }, { $set: { 'sessoes.1.vagas': 1 } });
    const a = (await pedir(pedidoAdultos(workshop, 'Primeira')).expect(201)).body.dados;
    const b = (await pedir(pedidoAdultos(workshop, 'Segunda'), outra).expect(201)).body.dados;

    const respostas = await Promise.all([confirmar(a.referencia), confirmar(b.referencia)]);
    const estados = respostas.map((r) => r.status).sort();
    assert.deepEqual(estados, [200, 409]);
    const recusada = respostas.find((r) => r.status === 409);
    assert.equal(recusada.body.erro.codigo, 'SESSAO_ESGOTADA');

    const atual = await Workshop.findById(workshop.id).lean();
    assert.equal(atual.sessoes[1].vagasOcupadas, 1);
    const pedidos = await Pedido.find({ workshopId: workshop.id }).lean();
    assert.deepEqual(pedidos.map((p) => p.estado).sort(), ['confirmado', 'pendente']);
  });

  test('a administradora anula uma inscrição confirmada: a vaga fica livre', async () => {
    const workshop = await publicado();
    const pedido = (await pedir(pedidoAdultos(workshop)).expect(201)).body.dados;
    await confirmar(pedido.referencia).expect(200);
    const anulado = await comToken(
      request(app)
        .post(`/api/admin/pedidos/${pedido.referencia}/cancelar`)
        .send({ motivo: 'Pediu para trocar de data.' }),
    ).expect(200);
    assert.equal(anulado.body.dados.estado, 'cancelado');
    assert.equal(anulado.body.dados.canceladoPor, 'admin');
    const atual = await Workshop.findById(workshop.id).lean();
    assert.equal(atual.sessoes[1].vagasOcupadas, 0);

    const outraVez = await comToken(
      request(app).post(`/api/admin/pedidos/${pedido.referencia}/cancelar`).send({}),
    ).expect(409);
    assert.equal(outraVez.body.erro.codigo, 'ESTADO_INVALIDO');
  });

  test('cancelar o workshop cancela os pedidos e liberta as vagas', async () => {
    const workshop = await publicado();
    const a = (await pedir(pedidoAdultos(workshop, 'Primeira')).expect(201)).body.dados;
    await pedir(pedidoAdultos(workshop, 'Segunda')).expect(201);
    await confirmar(a.referencia).expect(200);

    const cancelar = () =>
      comToken(
        request(app)
          .post(`/api/admin/workshops/${workshop.id}/cancelar`)
          .send({ motivo: 'O local ficou indisponível.' }),
      );
    const { dados } = (await cancelar().expect(200)).body;
    assert.equal(dados.pedidosCancelados, 2);
    assert.equal(dados.workshop.estado, 'cancelado');
    assert.equal(dados.workshop.motivoCancelamento, 'O local ficou indisponível.');
    assert.ok(dados.workshop.sessoes.every((s) => s.vagasOcupadas === 0));

    const pedidos = await Pedido.find({ workshopId: workshop.id }).lean();
    assert.ok(pedidos.every((p) => p.estado === 'cancelado' && p.canceladoPor === 'sistema'));
    assert.match(pedidos[0].motivo, /O local ficou indisponível/);

    const publico = (await request(app).get('/api/publico/workshops/etiqueta-social').expect(200))
      .body.dados;
    assert.equal(publico.estado, 'cancelado');
    assert.equal(publico.motivoCancelamento, 'O local ficou indisponível.');
    assert.ok(publico.sessoes.every((s) => !s.inscricoesAbertas));

    const novo = await pedir(pedidoAdultos(workshop, 'Terceira')).expect(409);
    assert.equal(novo.body.erro.codigo, 'INSCRICOES_FECHADAS');
    assert.equal((await cancelar().expect(409)).body.erro.codigo, 'ESTADO_INVALIDO');
    await mudarEstado(workshop.id, 'publicado', dados.workshop.versao).expect(409);
  });
});
