import { z } from 'zod';
import { readFileSync } from 'node:fs';

const versaoPacote = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
).version;

/**
 * Variáveis de ambiente usadas nesta fase do projeto.
 * Cada fase acrescenta as suas (ver .env.example e ARCHITECTURE.md 10.2).
 */
const esquemaConfig = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  VERSAO_APP: z.string().min(1).default(versaoPacote),
});

/**
 * Lê e valida as variáveis de ambiente.
 * Em caso de erro, mostra só os nomes das variáveis inválidas (nunca os valores).
 * @param {Record<string, string | undefined>} [ambiente]
 * @returns {z.infer<typeof esquemaConfig>}
 */
export function lerConfig(ambiente = process.env) {
  const resultado = esquemaConfig.safeParse(ambiente);
  if (!resultado.success) {
    const nomes = resultado.error.issues.map((problema) => problema.path.join('.')).join(', ');
    throw new Error(`Configuração inválida nas variáveis: ${nomes}`);
  }
  return resultado.data;
}
