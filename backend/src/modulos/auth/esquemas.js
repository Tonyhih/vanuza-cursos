import { z } from 'zod';
import {
  esquemaEmail,
  esquemaNome,
  esquemaPalavraPasse,
  esquemaTelefone,
} from '../utilizadores/esquemas.js';

/** Registo: qualquer outro campo (papel, ativo…) é rejeitado com 400. */
export const esquemaRegisto = z.strictObject({
  nome: esquemaNome,
  email: esquemaEmail,
  telefone: esquemaTelefone,
  palavraPasse: esquemaPalavraPasse,
  aceitaPrivacidade: z.literal(true, 'Tem de aceitar a política de privacidade.'),
});

export const esquemaEntrar = z.strictObject({
  email: esquemaEmail,
  palavraPasse: z.string().min(1).max(200),
});

export const esquemaRecuperar = z.strictObject({ email: esquemaEmail });

export const esquemaRedefinir = z.strictObject({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, 'Link inválido.'),
  palavraPasse: esquemaPalavraPasse,
});
