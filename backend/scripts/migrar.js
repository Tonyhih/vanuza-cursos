// npm run migrar: aplica as migrações pendentes (DATABASE.md 11.1).
// No Render corre em cada deploy, no fim do build (render.yaml): se falhar, o deploy pára
// e a versão anterior continua no ar. Antes de uma migração que altere dados, faça uma
// cópia de segurança.
import { lerConfig } from '../src/config.js';
import { desligarBd, ligarBd } from '../src/bd.js';
import { executarMigracoes } from '../src/migracoes.js';
import { descreverErroBd, registar } from '../src/utilitarios/registo.js';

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
  registar('erro', 'falha nas migrações', descreverErroBd(erro));
  process.exitCode = 1;
} finally {
  await desligarBd();
}
