// npm run limpar-participantes: prazos de conservação (DATABASE.md 9.2, DECISÃO B5).
// Apaga os participantes dos workshops com mais de 12 meses e cancela os pedidos pendentes com
// mais de 30 dias. Tarefa manual mensal; pode correr as vezes que quiser.
import { lerConfig } from '../src/config.js';
import { desligarBd, ligarBd } from '../src/bd.js';
import { limparParticipantes } from '../src/modulos/manutencao/servico.js';
import { descreverErroBd, registar } from '../src/utilitarios/registo.js';

try {
  const config = lerConfig();
  await ligarBd(config.MONGODB_URI, { ambiente: config.NODE_ENV });
  const resultado = await limparParticipantes();
  registar('info', 'limpeza concluída', resultado);
} catch (erro) {
  registar('erro', 'limpeza falhou', descreverErroBd(erro));
  process.exitCode = 1;
} finally {
  await desligarBd();
}
