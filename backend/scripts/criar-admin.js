// npm run criar-admin: cria a administradora (uma vez em produção; DATABASE.md 11.2).
// Pede os dados no terminal. Em alternativa, lê ADMIN_NOME, ADMIN_EMAIL, ADMIN_TELEFONE e
// ADMIN_PALAVRA_PASSE só deste comando (não os guarde no .env).
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { ZodError } from 'zod';
import { lerConfig } from '../src/config.js';
import { desligarBd, ligarBd } from '../src/bd.js';
import { criarAdministradora } from '../src/modulos/utilizadores/servico.js';
import { ErroApp } from '../src/utilitarios/erros.js';

/** Saída que pode ser silenciada enquanto se escreve a palavra-passe. */
let silenciar = false;
const saida = new Writable({
  write(pedaco, codificacao, feito) {
    if (!silenciar) process.stdout.write(pedaco, codificacao);
    feito();
  },
});

async function perguntar(leitor, pergunta, { segredo = false } = {}) {
  process.stdout.write(pergunta);
  silenciar = segredo;
  const resposta = await leitor.question('');
  silenciar = false;
  if (segredo) process.stdout.write('\n');
  return resposta.trim();
}

const config = lerConfig();
const leitor = createInterface({ input: process.stdin, output: saida, terminal: true });

try {
  const dados = {
    nome: process.env.ADMIN_NOME || (await perguntar(leitor, 'Nome: ')),
    email: process.env.ADMIN_EMAIL || (await perguntar(leitor, 'E-mail: ')),
    telefone: process.env.ADMIN_TELEFONE || (await perguntar(leitor, 'Telefone (+244…): ')),
    palavraPasse:
      process.env.ADMIN_PALAVRA_PASSE ||
      (await perguntar(leitor, 'Palavra-passe (não aparece): ', { segredo: true })),
  };
  await ligarBd(config.MONGODB_URI, { ambiente: config.NODE_ENV });
  const admin = await criarAdministradora(dados);
  process.stdout.write(`Administradora criada: ${admin.nome} (id ${admin.id}).\n`);
} catch (erro) {
  if (erro instanceof ZodError) {
    for (const problema of erro.issues) {
      process.stderr.write(`- ${problema.path.join('.')}: ${problema.message}\n`);
    }
  } else if (erro instanceof ErroApp) {
    process.stderr.write(`${erro.message}\n`);
  } else {
    process.stderr.write(`Não foi possível criar a administradora (${erro?.name}).\n`);
  }
  process.exitCode = 1;
} finally {
  leitor.close();
  await desligarBd();
}
