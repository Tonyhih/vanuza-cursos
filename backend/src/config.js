import { z } from 'zod';
import { readFileSync } from 'node:fs';

const versaoPacote = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
).version;

/** "https://a.com, http://localhost:5173" → ["https://a.com", "http://localhost:5173"] */
const listaOrigens = z
  .string()
  .default('http://localhost:5173')
  .transform((texto) =>
    texto
      .split(',')
      .map((origem) => origem.trim())
      .filter(Boolean),
  )
  .pipe(
    z.array(
      z.string().refine((origem) => {
        try {
          return new URL(origem).origin === origem;
        } catch {
          return false;
        }
      }, 'Cada origem é só esquema, domínio e porta, sem barra final nem caminho.'),
    ),
  );

/**
 * Variáveis de ambiente usadas nesta fase do projeto.
 * Cada fase acrescenta as suas (ver .env.example e ARCHITECTURE.md 10.2).
 */
const esquemaConfig = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    VERSAO_APP: z.string().min(1).default(versaoPacote),
    MONGODB_URI: z
      .string()
      .regex(/^mongodb(\+srv)?:\/\/\S+$/)
      .optional(),
    CORS_ORIGENS: listaOrigens,
  })
  .superRefine((config, contexto) => {
    // Nos testes, a ligação é feita a uma base em memória criada pelo próprio teste.
    if (config.NODE_ENV !== 'test' && !config.MONGODB_URI) {
      contexto.addIssue({ code: 'custom', path: ['MONGODB_URI'], message: 'Obrigatória.' });
    }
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
    const nomes = [...new Set(resultado.error.issues.map((problema) => problema.path[0]))].join(
      ', ',
    );
    throw new Error(`Configuração inválida nas variáveis: ${nomes}`);
  }
  return resultado.data;
}
