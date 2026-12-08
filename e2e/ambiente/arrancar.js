/**
 * Ambiente dos testes ponta a ponta (T13.1), arrancado pelo Playwright (webServer):
 * 1. MongoDB em memória (conjunto de réplicas, para as transações);
 * 2. migrações, dados de exemplo (F11) e os dados próprios dos testes (dados.js);
 * 3. API em E2E_PORTA_API;
 * 4. build do site apontada para essa API, páginas de partilha e catalogo.json (F12),
 *    servida com `vite preview` em E2E_PORTA_SITE.
 * Termina tudo quando o Playwright o termina.
 */
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PORTA_API, PORTA_SITE, URL_API, URL_SITE } from './portas.js';

const RAIZ = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const BACKEND = path.join(RAIZ, 'backend');
const FRONTEND = path.join(RAIZ, 'frontend');
const importar = (caminho) => import(pathToFileURL(caminho).href);

const processos = [];
const registar = (mensagem) => process.stdout.write(`[e2e] ${mensagem}\n`);

function correr(comando, argumentos, opcoes) {
  return new Promise((resolver, rejeitar) => {
    const filho = spawn(comando, argumentos, { stdio: 'inherit', ...opcoes });
    filho.on('exit', (codigo) =>
      codigo === 0 ? resolver() : rejeitar(new Error(`${argumentos.join(' ')} saiu com ${codigo}`)),
    );
  });
}

function manter(comando, argumentos, opcoes) {
  const filho = spawn(comando, argumentos, { stdio: 'inherit', ...opcoes });
  processos.push(filho);
  filho.on('exit', (codigo) => {
    if (codigo !== null && codigo !== 0) {
      registar(`${argumentos.join(' ')} terminou com ${codigo}`);
      process.exit(1);
    }
  });
  return filho;
}

const { MongoMemoryReplSet } = await importar(
  path.join(BACKEND, 'node_modules/mongodb-memory-server/index.js'),
);
const replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } });

async function terminar() {
  for (const filho of processos) filho.kill('SIGTERM');
  await replica.stop();
  process.exit(0);
}
process.on('SIGTERM', terminar);
process.on('SIGINT', terminar);

const ambienteApi = {
  ...process.env,
  NODE_ENV: 'development',
  PORT: String(PORTA_API),
  MONGODB_URI: replica.getUri('vanuza_cursos_e2e'),
  JWT_SECRET: randomBytes(48).toString('hex'),
  JWT_VALIDADE: '7d',
  CORS_ORIGENS: URL_SITE,
  URL_SITE,
  BREVO_API_KEY: '',
};

registar('migrações e dados');
await correr(process.execPath, ['scripts/migrar.js'], { cwd: BACKEND, env: ambienteApi });
await correr(process.execPath, ['scripts/dados-exemplo.js'], { cwd: BACKEND, env: ambienteApi });
await correr(process.execPath, [fileURLToPath(new URL('dados.js', import.meta.url))], {
  cwd: BACKEND,
  env: ambienteApi,
});

registar(`API em ${URL_API}`);
manter(process.execPath, ['src/servidor.js'], { cwd: BACKEND, env: ambienteApi });
for (let i = 0; i < 50; i += 1) {
  try {
    if ((await fetch(`${URL_API}/api/saude`)).ok) break;
  } catch {
    // ainda a arrancar
  }
  await new Promise((resolver) => setTimeout(resolver, 200));
}

const ambienteSite = {
  ...process.env,
  VITE_API_URL: URL_API,
  VITE_BASE: '/',
  VITE_URL_SITE: `${URL_SITE}/`,
};
const vite = path.join(FRONTEND, 'node_modules/vite/bin/vite.js');
registar('build do site');
await correr(process.execPath, [vite, 'build', '--logLevel', 'warn'], {
  cwd: FRONTEND,
  env: ambienteSite,
});
await correr(process.execPath, ['scripts/gerar-paginas-partilha.js', 'dist'], {
  cwd: FRONTEND,
  env: ambienteSite,
});

registar(`site em ${URL_SITE}`);
manter(
  process.execPath,
  [vite, 'preview', '--host', '127.0.0.1', '--port', String(PORTA_SITE), '--strictPort'],
  { cwd: FRONTEND, env: ambienteSite },
);
