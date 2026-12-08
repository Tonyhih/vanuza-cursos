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

/** Texto vazio conta como ausente (ex.: "BREVO_API_KEY=" no .env). */
const opcional = (esquema) =>
  z.preprocess((valor) => (valor === '' ? undefined : valor), esquema.optional());

/**
 * Variáveis de ambiente (ver .env.example e ARCHITECTURE.md 10.2).
 */
const esquemaConfig = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    VERSAO_APP: z.string().min(1).default(versaoPacote),
    MONGODB_URI: opcional(z.string().regex(/^mongodb(\+srv)?:\/\/\S+$/)),
    CORS_ORIGENS: listaOrigens,
    JWT_SECRET: opcional(z.string().min(32)),
    JWT_VALIDADE: z
      .string()
      .regex(/^\d+[smhd]$/)
      .default('7d'),
    URL_SITE: z
      .url({ protocol: /^https?$/ })
      .default('http://localhost:5173')
      .transform((url) => url.replace(/\/+$/, '')),
    BREVO_API_KEY: opcional(z.string().min(10)),
    EMAIL_REMETENTE: opcional(z.email()),
    NOME_REMETENTE: z.string().min(1).default('Vanuza Cursos'),
  })
  .superRefine((config, contexto) => {
    // Nos testes, a ligação e o segredo são dados pelo próprio teste.
    if (config.NODE_ENV === 'test') return;
    for (const nome of ['MONGODB_URI', 'JWT_SECRET']) {
      if (!config[nome])
        contexto.addIssue({ code: 'custom', path: [nome], message: 'Obrigatória.' });
    }
    if (config.BREVO_API_KEY && !config.EMAIL_REMETENTE) {
      contexto.addIssue({
        code: 'custom',
        path: ['EMAIL_REMETENTE'],
        message: 'Obrigatória com o Brevo.',
      });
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
