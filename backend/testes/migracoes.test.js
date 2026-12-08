import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { executarMigracoes } from '../src/migracoes.js';
import { iniciarBdMemoria, pararBdMemoria } from './ajuda/bd.js';

let bd;
before(async () => {
  bd = (await iniciarBdMemoria()).db;
});
after(pararBdMemoria);

test('aplica as migrações pendentes e regista-as', async () => {
  const aplicadas = await executarMigracoes(bd);
  assert.ok(aplicadas.includes('001-configuracoes-iniciais'));
  const registo = await bd.collection('migracoes').findOne({ _id: '001-configuracoes-iniciais' });
  assert.ok(registo.aplicadaEm instanceof Date);

  const configuracoes = await bd.collection('configuracoes').findOne({ _id: 'geral' });
  assert.match(configuracoes.mensagemWhatsapp, /\{referencia\}/);
  assert.equal(configuracoes.whatsapp, undefined);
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
