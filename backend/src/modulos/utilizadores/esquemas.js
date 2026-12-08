import { z } from 'zod';
import { REGEX_E164, normalizarTelefone } from '../../utilitarios/telefone.js';
import { eComum } from './palavrasPasse.js';

export const esquemaNome = z.string().trim().min(2).max(80);

export const esquemaEmail = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Indique um e-mail válido.').max(254));

export const esquemaTelefone = z
  .string()
  .transform(normalizarTelefone)
  .pipe(z.string().regex(REGEX_E164, 'Indique um número válido.'));

/** 8 caracteres a 72 bytes (limite do bcrypt) e fora da lista das mais comuns (ARCHITECTURE 7.2). */
export const esquemaPalavraPasse = z
  .string()
  .min(8, 'Use pelo menos 8 caracteres.')
  .refine((texto) => Buffer.byteLength(texto, 'utf8') <= 72, 'Use no máximo 72 caracteres.')
  .refine((texto) => !eComum(texto), 'Esta palavra-passe é demasiado comum. Escolha outra.');

/** PATCH /api/eu/perfil: pelo menos um campo; nunca e-mail, papel, ativo nem versaoToken. */
export const esquemaPerfil = z
  .strictObject({ nome: esquemaNome.optional(), telefone: esquemaTelefone.optional() })
  .refine((dados) => Object.keys(dados).length > 0, 'Indique pelo menos um campo a alterar.');

export const esquemaMudarPalavraPasse = z.strictObject({
  palavraPasseAtual: z.string().min(1).max(200),
  novaPalavraPasse: esquemaPalavraPasse,
});
