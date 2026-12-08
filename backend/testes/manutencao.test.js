import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import mongoose from 'mongoose';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { TokenRecuperacao } from '../src/modulos/auth/modeloTokenRecuperacao.js';
import { Certificado } from '../src/modulos/certificados/modelo.js';
import { Curso } from '../src/modulos/cursos/modelo.js';
import { Inscricao } from '../src/modulos/inscricoes/modelo.js';
import {
  PALAVRA_PASSE_EXEMPLO,
  criarDadosExemplo,
  verificarDestino,
} from '../src/modulos/manutencao/dadosExemplo.js';
import {
  corteParticipantes,
  eliminarConta,
  limparParticipantes,
} from '../src/modulos/manutencao/servico.js';
import { Pedido } from '../src/modulos/pedidos/modelo.js';
import { Utilizador } from '../src/modulos/utilizadores/modelo.js';
import { Workshop } from '../src/modulos/workshops/modelo.js';
import { configTeste } from './ajuda/config.js';
import { iniciarBdMemoria, limparColecoes, pararBdMemoria } from './ajuda/bd.js';
import { criarSessao } from './ajuda/sessoes.js';

const executar = promisify(execFile);
const config = configTeste();
const PASTA_BACKEND = new URL('..', import.meta.url);
const AGORA = new Date('2027-06-15T10:00:00Z');
let aluna;
let admin;

before(iniciarBdMemoria);
after(pararBdMemoria);
beforeEach(async () => {
  await limparColecoes();
  admin = await criarSessao('admin', config);
  aluna = await criarSessao('aluno', config);
});

/** Workshop num dia (00:00 de Luanda) com uma sessão. */
async function workshopEm(dia, slug) {
  return Workshop.create({
    slug,
    titulo: `Workshop ${slug}`,
    resumo: 'Um workshop de exemplo para os testes.',
    data: new Date(`${dia}T00:00:00+01:00`),
    local: { nome: 'Hotel', cidade: 'Luanda' },
    estado: 'publicado',
    sessoes: [
      {
        publico: 'Crianças',
        inicio: new Date(`${dia}T09:00:00+01:00`),
        fim: new Date(`${dia}T12:00:00+01:00`),
        precoKz: 15000,
        vagas: 20,
      },
    ],
  });
}

let sequencia = 0;
function pedidoWorkshop(workshop, extra = {}) {
  sequencia += 1;
  return {
    referencia: `WSH-${String(sequencia).padStart(6, '0')}`,
    tipo: 'workshop',
    alunoId: aluna.utilizador._id,
    workshopId: workshop._id,
    sessaoId: workshop.sessoes[0]._id,
    participante: { nome: 'Rita Costa', idade: 8 },
    descricaoItem: workshop.titulo,
    valorKz: 15000,
    estado: 'confirmado',
    formaPagamento: 'numerario',
    criadoEm: AGORA,
    atualizadoEm: AGORA,
    ...extra,
  };
}

describe('limpar-participantes (DATABASE.md 9.2)', () => {
  test('corte: o mesmo dia, 12 meses antes', () => {
    assert.deepEqual(corteParticipantes(AGORA), new Date('2026-06-15T10:00:00Z'));
  });

  test('apaga os participantes dos workshops com mais de 12 meses; cancela pendentes > 30 dias', async () => {
    const antigo = await workshopEm('2026-06-14', 'antigo');
    const recente = await workshopEm('2026-06-16', 'recente');
    const dia = (n) => new Date(AGORA.getTime() - n * 86_400_000);
    await Pedido.collection.insertMany([
      pedidoWorkshop(antigo),
      pedidoWorkshop(antigo, { estado: 'cancelado', formaPagamento: undefined }),
      pedidoWorkshop(recente),
      // Pendentes: 31 dias (cancela) e 29 dias (fica).
      pedidoWorkshop(recente, { estado: 'pendente', formaPagamento: undefined, criadoEm: dia(31) }),
      pedidoWorkshop(recente, { estado: 'pendente', formaPagamento: undefined, criadoEm: dia(29) }),
    ]);

    const resultado = await limparParticipantes({ agora: AGORA });
    assert.deepEqual(resultado, { participantesApagados: 2, pendentesCancelados: 1 });

    const doAntigo = await Pedido.find({ workshopId: antigo._id }).lean();
    assert.ok(doAntigo.every((p) => p.participante === undefined));
    // O histórico financeiro fica.
    assert.ok(doAntigo.every((p) => p.valorKz === 15000 && p.descricaoItem));
    const doRecente = await Pedido.find({ workshopId: recente._id }).sort({ referencia: 1 }).lean();
    assert.ok(doRecente.every((p) => p.participante?.nome === 'Rita Costa'));
    assert.deepEqual(
      doRecente.map((p) => [p.estado, p.canceladoPor ?? null]),
      [
        ['confirmado', null],
        ['cancelado', 'sistema'],
        ['pendente', null],
      ],
    );

    // Idempotente.
    assert.deepEqual(await limparParticipantes({ agora: AGORA }), {
      participantesApagados: 0,
      pendentesCancelados: 0,
    });
  });
});

describe('eliminar-conta (DATABASE.md 9.3)', () => {
  test('anonimiza tudo numa transação; a pessoa deixa de entrar', async () => {
    const app = criarApp(config);
    const id = aluna.utilizador._id;
    const workshop = await workshopEm('2027-07-01', 'julho');
    const curso = await Curso.create({
      slug: 'etiqueta-a-mesa',
      titulo: 'Etiqueta à Mesa',
      resumo: 'Regras práticas para refeições formais.',
      descricao: 'Um curso completo sobre como estar à mesa.',
      precoKz: 25000,
      estado: 'publicado',
      modulos: [
        { titulo: 'Começar', aulas: [{ titulo: 'Aula A', idVideo: 'dQw4w9WgXcQ', duracaoMin: 5 }] },
      ],
    });
    await Pedido.collection.insertOne(pedidoWorkshop(workshop));
    await Inscricao.create({
      alunoId: id,
      cursoId: curso._id,
      origem: 'manual',
      concedidaPor: admin.utilizador._id,
      concedidaEm: AGORA,
    });
    await Certificado.create({
      codigo: 'VC-7K3M-9P2Q',
      alunoId: id,
      cursoId: curso._id,
      nomeAluno: aluna.utilizador.nome,
      tituloCurso: curso.titulo,
      cargaHorariaMin: 5,
      concluidoEm: AGORA,
    });
    await TokenRecuperacao.create({
      utilizadorId: id,
      hashToken: 'a'.repeat(64),
      expiraEm: new Date(Date.now() + 3_600_000),
    });

    const resultado = await eliminarConta(` ${aluna.utilizador.email.toUpperCase()} `, {
      agora: AGORA,
    });
    assert.deepEqual(resultado, {
      id: String(id),
      pedidos: 1,
      certificados: 1,
      inscricoes: 1,
      tokens: 1,
    });

    const conta = await Utilizador.findById(id).select('+hashPalavraPasse').lean();
    assert.equal(conta.nome, 'Conta eliminada');
    assert.equal(conta.email, `eliminado-${id}@invalido.local`);
    assert.equal(conta.telefone, undefined);
    assert.equal(conta.ativo, false);
    assert.equal(conta.versaoToken, 1);
    assert.deepEqual(conta.anonimizadoEm, AGORA);
    assert.match(conta.hashPalavraPasse, /^\$2[aby]\$/);

    const pedido = await Pedido.findOne({ alunoId: id }).lean();
    assert.equal(pedido.participante, undefined);
    assert.equal(pedido.valorKz, 15000);
    const certificado = await Certificado.findOne({ alunoId: id }).lean();
    assert.equal(certificado.revogado, true);
    assert.equal(certificado.motivoRevogacao, 'Conta eliminada');
    assert.equal(certificado.nomeAluno, '—');
    const inscricao = await Inscricao.findOne({ alunoId: id }).lean();
    assert.equal(inscricao.ativa, false);
    assert.equal(await TokenRecuperacao.countDocuments({ utilizadorId: id }), 0);

    // A sessão antiga deixa de valer; a verificação pública mostra o certificado revogado.
    const eu = await request(app).get('/api/auth/eu').set('Authorization', `Bearer ${aluna.token}`);
    assert.equal(eu.status, 401);
    const publico = await request(app).get('/api/publico/certificados/VC-7K3M-9P2Q');
    assert.equal(publico.body.dados.nomeAluno, '—');
    assert.equal(publico.body.dados.revogado, true);
  });

  test('recusa: e-mail desconhecido, conta de administração, conta já eliminada', async () => {
    await assert.rejects(eliminarConta('ninguem@exemplo.ao'), { codigo: 'NAO_ENCONTRADO' });
    await assert.rejects(eliminarConta(admin.utilizador.email), { codigo: 'REGRA_NEGOCIO' });
    assert.equal(
      await Utilizador.countDocuments({ anonimizadoEm: mongoose.trusted({ $exists: true }) }),
      0,
    );
    await eliminarConta(aluna.utilizador.email);
    const email = `eliminado-${aluna.utilizador._id}@invalido.local`;
    await assert.rejects(eliminarConta(email), { codigo: 'ESTADO_INVALIDO' });
  });
});

describe('dados-exemplo (T11.2)', () => {
  test('recusa produção (pelo ambiente ou pelo nome da base)', () => {
    assert.throws(() => verificarDestino({ ambiente: 'production', base: 'x_dev' }), {
      codigo: 'REGRA_NEGOCIO',
    });
    assert.throws(() => verificarDestino({ ambiente: 'development', base: 'vanuza_cursos' }), {
      codigo: 'REGRA_NEGOCIO',
    });
    assert.doesNotThrow(() =>
      verificarDestino({ ambiente: 'development', base: 'vanuza_cursos_dev' }),
    );
  });

  test('o script recusa NODE_ENV=production antes de ligar à base', async () => {
    const erro = await executar(process.execPath, ['scripts/dados-exemplo.js'], {
      cwd: PASTA_BACKEND,
      env: { ...process.env, NODE_ENV: 'production', MONGODB_URI: 'mongodb://127.0.0.1:1/x' },
    }).then(
      () => null,
      (falha) => falha,
    );
    assert.ok(erro, 'o script devia terminar com erro');
    assert.equal(erro.code, 1);
    assert.match(erro.stderr, /Recusado: os dados de exemplo nunca se criam em produção/);
  });

  test('cria dados coerentes; recusa uma base com dados, a não ser com limpar', async () => {
    const criados = await criarDadosExemplo({ ambiente: 'test', agora: AGORA });
    assert.deepEqual(criados, {
      alunos: 3,
      cursos: 3,
      workshops: 1,
      pedidos: 4,
      inscricoes: 1,
      certificados: 1,
    });
    // Já existia uma administradora (a dos testes): não cria outra.
    assert.equal(await Utilizador.countDocuments({ papel: 'admin' }), 1);
    const workshop = await Workshop.findOne().lean();
    assert.equal(workshop.sessoes[0].vagasOcupadas, 1);
    const confirmadosCriancas = await Pedido.countDocuments({
      sessaoId: workshop.sessoes[0]._id,
      estado: 'confirmado',
    });
    assert.equal(confirmadosCriancas, 1);
    const maria = await Utilizador.findOne({ email: 'maria@exemplo.ao' }).lean();
    const certificado = await Certificado.findOne({ alunoId: maria._id }).lean();
    assert.equal(certificado.nomeAluno, 'Maria Silva');

    // Entra com a palavra-passe de exemplo e vê o curso concluído.
    const app = criarApp(config);
    const entrada = await request(app)
      .post('/api/auth/entrar')
      .send({ email: 'maria@exemplo.ao', palavraPasse: PALAVRA_PASSE_EXEMPLO });
    assert.equal(entrada.status, 200);
    const cursos = await request(app)
      .get('/api/eu/cursos')
      .set('Authorization', `Bearer ${entrada.body.dados.token}`);
    assert.equal(cursos.body.dados[0].progresso.percentagem, 100);
    assert.equal(cursos.body.dados[0].certificado.codigo, certificado.codigo);

    await assert.rejects(criarDadosExemplo({ ambiente: 'test' }), { codigo: 'ESTADO_INVALIDO' });
    await criarDadosExemplo({ ambiente: 'test', limpar: true });
    assert.equal(await Curso.countDocuments(), 3);
    assert.equal(await Utilizador.countDocuments({ papel: 'aluno' }), 3);
  });
});
