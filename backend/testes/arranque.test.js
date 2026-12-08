// Preparação da produção no build do Render (T14.1).
import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Configuracoes, ID_CONFIGURACOES } from '../src/modulos/configuracoes/modelo.js';
import { garantirAdministradora, garantirWhatsapp } from '../src/modulos/manutencao/arranque.js';
import { Utilizador } from '../src/modulos/utilizadores/modelo.js';
import { verificarPalavraPasse } from '../src/modulos/utilizadores/palavrasPasse.js';
import { iniciarBdMemoria, limparColecoes, pararBdMemoria } from './ajuda/bd.js';

const ADMIN = {
  ADMIN_NOME: 'Vanuza Teste',
  ADMIN_EMAIL: '  Vanuza@Exemplo.AO ',
  ADMIN_TELEFONE: '923 456 789',
  ADMIN_PALAVRA_PASSE: 'uma-frase-longa-e-segura',
};

before(iniciarBdMemoria);
after(pararBdMemoria);
beforeEach(limparColecoes);

describe('garantirAdministradora', () => {
  test('sem ADMIN_EMAIL não faz nada', async () => {
    assert.equal(await garantirAdministradora({}), 'sem-dados');
    assert.equal(await Utilizador.countDocuments(), 0);
  });

  test('cria a administradora uma vez; depois não a altera', async () => {
    assert.equal(await garantirAdministradora(ADMIN), 'criada');
    const admin = await Utilizador.findOne().select('+hashPalavraPasse').lean();
    assert.equal(admin.papel, 'admin');
    assert.equal(admin.email, 'vanuza@exemplo.ao');
    assert.equal(admin.telefone, '+244923456789');

    const outra = { ...ADMIN, ADMIN_PALAVRA_PASSE: 'outra-frase-diferente-123' };
    assert.equal(await garantirAdministradora(outra), 'existente');
    const depois = await Utilizador.findOne().select('+hashPalavraPasse').lean();
    assert.ok(await verificarPalavraPasse(ADMIN.ADMIN_PALAVRA_PASSE, depois.hashPalavraPasse));
    assert.equal(await Utilizador.countDocuments(), 1);
  });

  test('faltam campos: erro com os nomes das variáveis, sem criar nada', async () => {
    const incompleto = { ...ADMIN, ADMIN_TELEFONE: '', ADMIN_PALAVRA_PASSE: undefined };
    await assert.rejects(garantirAdministradora(incompleto), /ADMIN_TELEFONE, ADMIN_PALAVRA_PASSE/);
    assert.equal(await Utilizador.countDocuments(), 0);
  });
});

describe('garantirWhatsapp', () => {
  test('sem WHATSAPP_INICIAL não faz nada', async () => {
    assert.equal(await garantirWhatsapp({}), 'sem-dados');
  });

  test('grava o número normalizado só se ainda não houver nenhum', async () => {
    assert.equal(await garantirWhatsapp({ WHATSAPP_INICIAL: '+244 923 456 789' }), 'definido');
    let doc = await Configuracoes.findById(ID_CONFIGURACOES).lean();
    assert.equal(doc.whatsapp, '+244923456789');

    // Mudado depois em Admin › Configurações: o deploy seguinte não o repõe.
    await Configuracoes.updateOne({ _id: ID_CONFIGURACOES }, { whatsapp: '+244911111111' });
    assert.equal(await garantirWhatsapp({ WHATSAPP_INICIAL: '+244923456789' }), 'existente');
    doc = await Configuracoes.findById(ID_CONFIGURACOES).lean();
    assert.equal(doc.whatsapp, '+244911111111');
  });

  test('número inválido: erro', async () => {
    await assert.rejects(garantirWhatsapp({ WHATSAPP_INICIAL: 'abc' }));
  });
});
