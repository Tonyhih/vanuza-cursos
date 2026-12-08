// npm run dados-exemplo [-- --limpar]: dados fictícios para desenvolvimento (T11.2).
// Recusa produção antes de ligar à base. --limpar apaga todos os dados (exceto as migrações).
import { lerConfig } from '../src/config.js';
import { desligarBd, ligarBd } from '../src/bd.js';
import {
  PALAVRA_PASSE_EXEMPLO,
  criarDadosExemplo,
  verificarDestino,
} from '../src/modulos/manutencao/dadosExemplo.js';
import { ErroApp } from '../src/utilitarios/erros.js';

/** Singular e plural de cada tipo, para o resumo. */
const NOMES = {
  alunos: ['aluno', 'alunos'],
  cursos: ['curso', 'cursos'],
  workshops: ['workshop', 'workshops'],
  pedidos: ['pedido', 'pedidos'],
  inscricoes: ['inscrição', 'inscrições'],
  certificados: ['certificado', 'certificados'],
};

try {
  // Primeiro a verificação, sem tocar na base.
  verificarDestino({ ambiente: process.env.NODE_ENV ?? 'development', base: '' });
  const config = lerConfig();
  await ligarBd(config.MONGODB_URI, { ambiente: config.NODE_ENV });
  const criados = await criarDadosExemplo({
    ambiente: config.NODE_ENV,
    limpar: process.argv.includes('--limpar'),
  });
  process.stdout.write(
    `Dados de exemplo criados: ${Object.entries(criados)
      .map(([tipo, n]) => `${n} ${NOMES[tipo][n === 1 ? 0 : 1]}`)
      .join(', ')}.\n` +
      `Entre com maria@exemplo.ao (ou admin@exemplo.ao) e a palavra-passe ${PALAVRA_PASSE_EXEMPLO}.\n`,
  );
} catch (erro) {
  process.stderr.write(
    erro instanceof ErroApp
      ? `${erro.message}\n`
      : `Não foi possível criar os dados de exemplo (${erro?.name}).\n`,
  );
  process.exitCode = 1;
} finally {
  await desligarBd();
}
