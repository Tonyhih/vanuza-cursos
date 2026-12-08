import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizarTelefone } from '../src/utilitarios/telefone.js';
import { eComum } from '../src/modulos/utilizadores/palavrasPasse.js';
import { emailRecuperacao } from '../src/servicos/modelosEmail.js';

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
