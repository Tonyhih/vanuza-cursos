import { lerConfig } from './config.js';
import { criarApp } from './app.js';
import { desligarBd, ligarBd } from './bd.js';
import { descreverErroBd, registar } from './utilitarios/registo.js';

// Erros não tratados: registar e terminar; o Render reinicia o processo (ARCHITECTURE 11.1).
process.on('unhandledRejection', (erro) => {
  registar('erro', 'promessa rejeitada sem tratamento', { pilha: erro?.stack ?? String(erro) });
  process.exit(1);
});
process.on('uncaughtException', (erro) => {
  registar('erro', 'exceção não tratada', { pilha: erro?.stack });
  process.exit(1);
});

const config = lerConfig();

try {
  await ligarBd(config.MONGODB_URI, { ambiente: config.NODE_ENV });
  registar('info', 'base de dados ligada');
} catch (erro) {
  // Nunca registar a cadeia de ligação (descreverErroBd retira-a da mensagem).
  registar('erro', 'não foi possível ligar à base de dados', descreverErroBd(erro));
  process.exit(1);
}

const app = criarApp(config);
const servidor = app.listen(config.PORT, () => {
  registar('info', 'API a escutar', { porta: config.PORT, versao: config.VERSAO_APP });
});

let aEncerrar = false;
function encerrar(sinal) {
  if (aEncerrar) return;
  aEncerrar = true;
  registar('info', 'a encerrar', { sinal });
  servidor.close(async () => {
    await desligarBd();
    process.exit(0);
  });
  // Se houver ligações presas, termina na mesma ao fim de 10 s.
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', () => encerrar('SIGTERM'));
process.on('SIGINT', () => encerrar('SIGINT'));
