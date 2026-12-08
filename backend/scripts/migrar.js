// npm run migrar: aplica as migrações pendentes (DATABASE.md 11.1).
// Faça uma cópia de segurança antes de correr em produção.
import { lerConfig } from '../src/config.js';
import { desligarBd, ligarBd } from '../src/bd.js';
import { executarMigracoes } from '../src/migracoes.js';
import { registar } from '../src/utilitarios/registo.js';

const config = lerConfig();
try {
  const ligacao = await ligarBd(config.MONGODB_URI, { ambiente: config.NODE_ENV });
  const aplicadas = await executarMigracoes(ligacao.db, {
    aoAplicar: (nome) => registar('info', 'migração aplicada', { migracao: nome }),
  });
  registar('info', aplicadas.length ? 'migrações concluídas' : 'nenhuma migração pendente', {
    base: ligacao.db.databaseName,
    total: aplicadas.length,
  });
} catch (erro) {
  registar('erro', 'falha nas migrações', { tipo: erro?.name, mensagem: erro?.message });
  process.exitCode = 1;
} finally {
  await desligarBd();
}
