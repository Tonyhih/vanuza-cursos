import { lerConfig } from './config.js';
import { criarApp } from './app.js';

const config = lerConfig();
const app = criarApp(config);

const servidor = app.listen(config.PORT, () => {
  process.stdout.write(
    `${JSON.stringify({ nivel: 'info', mensagem: 'API a escutar', porta: config.PORT, versao: config.VERSAO_APP })}\n`,
  );
});

function encerrar() {
  servidor.close(() => process.exit(0));
}
process.on('SIGTERM', encerrar);
process.on('SIGINT', encerrar);
