import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { Inscricao } from '../src/modulos/inscricoes/modelo.js';
import { mesLuanda, obterPainel } from '../src/modulos/painel/servico.js';
import { Pedido } from '../src/modulos/pedidos/modelo.js';
import { Utilizador } from '../src/modulos/utilizadores/modelo.js';
import { configTeste } from './ajuda/config.js';
import { iniciarBdMemoria, limparColecoes, pararBdMemoria } from './ajuda/bd.js';
import { criarSessao } from './ajuda/sessoes.js';

const config = configTeste();
let app;
let admin;
let aluna;

const comToken = (pedido, sessao = admin) => pedido.set('Authorization', `Bearer ${sessao.token}`);
let sequencia = 0;

/** Pedido gravado diretamente (datas à escolha, sem os timestamps do Mongoose). */
function pedido({ estado = 'pendente', valorKz = 10000, criadoEm, decididoEm } = {}) {
  sequencia += 1;
  return {
    referencia: `CUR-${String(sequencia).padStart(6, '0')}`,
    tipo: 'curso',
    alunoId: aluna.utilizador._id,
    cursoId: new mongoose.Types.ObjectId(),
    descricaoItem: `Curso ${sequencia}`,
    valorKz,
    estado,
    ...(estado === 'confirmado' ? { formaPagamento: 'transferencia' } : {}),
    criadoEm: criadoEm ?? new Date(),
    atualizadoEm: new Date(),
    ...(decididoEm ? { decididoEm } : {}),
  };
}

before(iniciarBdMemoria);
after(pararBdMemoria);
beforeEach(async () => {
  await limparColecoes();
  app = criarApp(config);
  admin = await criarSessao('admin', config);
  aluna = await criarSessao('aluno', config);
});

describe('mês civil de Luanda', () => {
  test('a mudança de mês segue a hora de Luanda (UTC+1)', () => {
    // 31/12 às 23h30 UTC já é 1 de janeiro em Luanda.
    assert.deepEqual(mesLuanda(new Date('2026-12-31T23:30:00Z')), {
      inicio: new Date('2026-12-31T23:00:00Z'),
      fim: new Date('2027-01-31T23:00:00Z'),
    });
    assert.deepEqual(mesLuanda(new Date('2026-12-31T22:30:00Z')), {
      inicio: new Date('2026-11-30T23:00:00Z'),
      fim: new Date('2026-12-31T23:00:00Z'),
    });
  });
});

describe('GET /api/admin/painel', () => {
  test('só a administração: aluno 403, sem sessão 401', async () => {
    assert.equal((await comToken(request(app).get('/api/admin/painel'), aluna)).status, 403);
    assert.equal((await request(app).get('/api/admin/painel')).status, 401);
  });

  test('indicadores e os 5 pendentes mais antigos', async () => {
    const dia = (n) => new Date(Date.UTC(2026, 10, n, 10));
    await Pedido.collection.insertMany([
      ...[6, 2, 5, 1, 4, 3].map((n) => pedido({ criadoEm: dia(n) })),
      pedido({ estado: 'confirmado', valorKz: 25000, decididoEm: new Date() }),
      pedido({ estado: 'confirmado', valorKz: 15000, decididoEm: new Date() }),
      pedido({ estado: 'cancelado' }),
    ]);
    // Outra aluna, uma conta eliminada e duas inscrições (uma ativa).
    await Utilizador.create({
      nome: 'Joana Pereira',
      email: 'joana@exemplo.ao',
      telefone: '+244912345678',
      hashPalavraPasse: 'x',
      privacidadeAceiteEm: new Date(),
    });
    // Conta eliminada (DATABASE.md 9.3): sem telefone, por isso gravada diretamente.
    await Utilizador.collection.insertOne({
      nome: 'Conta eliminada',
      email: 'eliminado-1@invalido.local',
      papel: 'aluno',
      hashPalavraPasse: 'x',
      ativo: false,
      anonimizadoEm: new Date(),
    });
    const acesso = {
      alunoId: aluna.utilizador._id,
      origem: 'manual',
      concedidaPor: admin.utilizador._id,
      concedidaEm: new Date(),
    };
    await Inscricao.create([
      { ...acesso, cursoId: new mongoose.Types.ObjectId() },
      { ...acesso, cursoId: new mongoose.Types.ObjectId(), ativa: false },
    ]);

    const resposta = await comToken(request(app).get('/api/admin/painel'));
    assert.equal(resposta.status, 200);
    assert.equal(resposta.headers['cache-control'], 'private, no-store');
    const painel = resposta.body.dados;
    assert.equal(painel.pedidosPendentes, 6);
    assert.equal(painel.alunos, 2);
    assert.equal(painel.inscricoesAtivas, 1);
    assert.equal(painel.receitaMesKz, 40000);
    assert.deepEqual(
      painel.pendentesMaisAntigos.map((p) => p.descricaoItem),
      ['Curso 4', 'Curso 2', 'Curso 6', 'Curso 5', 'Curso 3'],
    );
    const primeiro = painel.pendentesMaisAntigos[0];
    assert.equal(primeiro.aluno.nome, aluna.utilizador.nome);
    assert.equal(primeiro.estado, 'pendente');
  });

  test('receita do mês: conta pela data da decisão em Luanda', async () => {
    await Pedido.collection.insertMany([
      // 1 de dezembro às 00h30 em Luanda: conta para dezembro.
      pedido({
        estado: 'confirmado',
        valorKz: 30000,
        decididoEm: new Date('2026-11-30T23:30:00Z'),
      }),
      // 30 de novembro às 23h30 em Luanda: é de novembro.
      pedido({
        estado: 'confirmado',
        valorKz: 7000,
        decididoEm: new Date('2026-11-30T22:30:00Z'),
      }),
      // 31 de dezembro às 23h59 em Luanda: ainda dezembro.
      pedido({
        estado: 'confirmado',
        valorKz: 5000,
        decididoEm: new Date('2026-12-31T22:59:00Z'),
      }),
      // Rejeitado no mês: não é receita.
      {
        ...pedido({ estado: 'rejeitado', decididoEm: new Date('2026-12-10T10:00:00Z') }),
        motivo: 'x',
      },
    ]);
    assert.equal((await obterPainel(new Date('2026-12-15T12:00:00Z'))).receitaMesKz, 35000);
    assert.equal((await obterPainel(new Date('2026-11-15T12:00:00Z'))).receitaMesKz, 7000);
    assert.equal((await obterPainel(new Date('2027-01-15T12:00:00Z'))).receitaMesKz, 0);
  });
});
