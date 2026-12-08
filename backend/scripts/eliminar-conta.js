// npm run eliminar-conta -- <email> [--sim]: eliminação de conta a pedido (DATABASE.md 9.3).
// Anonimiza a conta numa transação. Não pode ser desfeito: pede confirmação, a não ser com --sim.
import { createInterface } from 'node:readline/promises';
import { lerConfig } from '../src/config.js';
import { desligarBd, ligarBd } from '../src/bd.js';
import { eliminarConta } from '../src/modulos/manutencao/servico.js';
import { ErroApp } from '../src/utilitarios/erros.js';
import { mascararEmail } from '../src/utilitarios/registo.js';

const argumentos = process.argv.slice(2);
const email = argumentos.find((a) => !a.startsWith('--'));

async function confirmar() {
  if (argumentos.includes('--sim')) return true;
  const leitor = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const resposta = await leitor.question(
      `Eliminar a conta ${email}? Isto não pode ser desfeito. Escreva ELIMINAR para confirmar: `,
    );
    return resposta.trim() === 'ELIMINAR';
  } finally {
    leitor.close();
  }
}

try {
  if (!email) {
    process.stderr.write('Uso: npm run eliminar-conta -- <email> [--sim]\n');
    process.exitCode = 1;
  } else if (!(await confirmar())) {
    process.stderr.write('Cancelado: nada foi alterado.\n');
    process.exitCode = 1;
  } else {
    const config = lerConfig();
    await ligarBd(config.MONGODB_URI, { ambiente: config.NODE_ENV });
    const r = await eliminarConta(email);
    process.stdout.write(
      `Conta ${mascararEmail(email)} eliminada (id ${r.id}): ${r.pedidos} pedido(s) sem ` +
        `participante, ${r.certificados} certificado(s) revogado(s), ${r.inscricoes} acesso(s) ` +
        `retirado(s), ${r.tokens} token(s) apagado(s).\n`,
    );
  }
} catch (erro) {
  process.stderr.write(
    erro instanceof ErroApp
      ? `${erro.message}\n`
      : `Não foi possível eliminar a conta (${erro?.name}).\n`,
  );
  process.exitCode = 1;
} finally {
  await desligarBd();
}
