import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { executarMigracoes } from '../src/migracoes.js';
import { iniciarBdMemoria, pararBdMemoria } from './ajuda/bd.js';

let bd;
before(async () => {
  bd = (await iniciarBdMemoria()).db;
  // O ajudante já aplica as migrações: começar de uma base vazia para as testar.
  await bd.dropDatabase();
});
after(pararBdMemoria);

test('aplica as migrações pendentes e regista-as', async () => {
  const aplicadas = await executarMigracoes(bd);
  assert.deepEqual(aplicadas, [
    '001-configuracoes-iniciais',
    '002-indices-utilizadores',
    '003-indices-cursos',
    '004-indices-pedidos',
    '005-indices-workshops',
    '006-indices-certificados',
  ]);
  const registo = await bd.collection('migracoes').findOne({ _id: '001-configuracoes-iniciais' });
  assert.ok(registo.aplicadaEm instanceof Date);

  const configuracoes = await bd.collection('configuracoes').findOne({ _id: 'geral' });
  assert.match(configuracoes.mensagemWhatsapp, /\{referencia\}/);
  assert.equal(configuracoes.whatsapp, undefined);
});

test('002 cria os índices da autenticação (Q1, Q2, Q18)', async () => {
  const utilizadores = await bd.collection('utilizadores').indexes();
  assert.ok(utilizadores.some((i) => i.name === 'email_1' && i.unique));
  assert.ok(utilizadores.some((i) => i.name === 'papel_1_criadoEm_-1'));
  const tokens = await bd.collection('tokensRecuperacao').indexes();
  assert.ok(tokens.some((i) => i.name === 'hashToken_1' && i.unique));
  assert.ok(tokens.some((i) => i.name === 'expiraEm_1' && i.expireAfterSeconds === 0));
});

test('003 cria os índices dos cursos (Q4, Q5)', async () => {
  const cursos = await bd.collection('cursos').indexes();
  assert.ok(cursos.some((i) => i.name === 'estado_1_destaque_-1_ordem_1'));
  assert.ok(cursos.some((i) => i.name === 'slug_1' && i.unique));
});

test('004 cria os índices dos pedidos e inscrições (Q8–Q12, Q14, Q15)', async () => {
  const pedidos = await bd.collection('pedidos').indexes();
  assert.ok(pedidos.some((i) => i.name === 'referencia_1' && i.unique));
  assert.ok(pedidos.some((i) => i.name === 'alunoId_1_tipo_1_criadoEm_-1'));
  assert.ok(pedidos.some((i) => i.name === 'estado_1_criadoEm_1'));
  assert.ok(pedidos.some((i) => i.name === 'estado_1_decididoEm_1'));
  const q12 = pedidos.find((i) => i.name === 'alunoId_1_cursoId_1');
  assert.ok(q12.unique);
  assert.deepEqual(q12.partialFilterExpression, { estado: 'pendente', tipo: 'curso' });
  const inscricoes = await bd.collection('inscricoes').indexes();
  assert.ok(inscricoes.some((i) => i.name === 'alunoId_1_cursoId_1' && i.unique));
  assert.ok(inscricoes.some((i) => i.name === 'cursoId_1_ativa_1'));
});

test('005 cria os índices dos workshops (Q6, Q7) e dos inscritos (Q13)', async () => {
  const workshops = await bd.collection('workshops').indexes();
  assert.ok(workshops.some((i) => i.name === 'estado_1_data_1'));
  assert.ok(workshops.some((i) => i.name === 'slug_1' && i.unique));
  const pedidos = await bd.collection('pedidos').indexes();
  assert.ok(pedidos.some((i) => i.name === 'sessaoId_1_estado_1'));
});

test('006 cria os índices dos certificados (Q16, Q17)', async () => {
  const certificados = await bd.collection('certificados').indexes();
  assert.ok(certificados.some((i) => i.name === 'codigo_1' && i.unique));
  assert.ok(certificados.some((i) => i.name === 'alunoId_1_cursoId_1' && i.unique));
});

test('correr de novo não aplica nada nem altera dados editados', async () => {
  await bd
    .collection('configuracoes')
    .updateOne({ _id: 'geral' }, { $set: { whatsapp: '+244900000000' } });

  assert.deepEqual(await executarMigracoes(bd), []);

  // Mesmo forçando a migração outra vez, é idempotente.
  await bd.collection('migracoes').deleteMany({});
  await executarMigracoes(bd);
  const configuracoes = await bd.collection('configuracoes').findOne({ _id: 'geral' });
  assert.equal(configuracoes.whatsapp, '+244900000000');
  assert.equal(await bd.collection('configuracoes').countDocuments(), 1);
});
