import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizarTelefone } from '../src/utilitarios/telefone.js';
import { eComum } from '../src/modulos/utilizadores/palavrasPasse.js';
import { emailRecuperacao } from '../src/servicos/modelosEmail.js';
import { descreverErroBd } from '../src/utilitarios/registo.js';

test('normalizarTelefone', () => {
  assert.equal(normalizarTelefone('923 456 789'), '+244923456789');
  assert.equal(normalizarTelefone('+244 923-456-789'), '+244923456789');
  assert.equal(normalizarTelefone('00351 912 345 678'), '+351912345678');
  assert.equal(normalizarTelefone('(+244) 923.456.789'), '+244923456789');
});

test('palavras-passe comuns (sem distinguir maiúsculas)', () => {
  assert.equal(eComum('PASSWORD'), true);
  assert.equal(eComum('12345678'), true);
  assert.equal(eComum('angola123'), true);
  assert.equal(eComum('cha-de-caxinde-42'), false);
});

test('e-mail de recuperação escapa o nome no HTML', () => {
  const { html, texto } = emailRecuperacao({
    nome: '<script>alert(1)</script>',
    link: 'https://exemplo.ao/redefinir?token=abc',
  });
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(texto, /https:\/\/exemplo\.ao\/redefinir\?token=abc/);
});

test('descreverErroBd: código e mensagem, sem a cadeia de ligação', () => {
  const erro = Object.assign(
    new Error('bad auth : falhou para mongodb+srv://utilizador:segredo@cluster0.exemplo.net/bd'),
    { name: 'MongoServerError', code: 8000, codeName: 'AtlasError' },
  );
  const dados = descreverErroBd(erro);
  assert.equal(dados.tipo, 'MongoServerError');
  assert.equal(dados.codigo, 8000);
  assert.equal(dados.nomeCodigo, 'AtlasError');
  assert.ok(!JSON.stringify(dados).includes('segredo'));
  assert.match(dados.mensagem, /bad auth/);
  assert.deepEqual(descreverErroBd(undefined), {
    tipo: undefined,
    codigo: undefined,
    nomeCodigo: undefined,
    mensagem: '',
  });
});
