import { z } from 'zod';
import { esquemaEmail, esquemaTelefone } from '../utilizadores/esquemas.js';

/** Marcadores aceites na mensagem do WhatsApp (DATABASE.md 4.7). */
export const MARCADORES = ['nome', 'item', 'valor', 'referencia'];

/** Domínio de cada rede social (DATABASE.md 4.7). */
const DOMINIOS = {
  facebook: 'facebook.com',
  instagram: 'instagram.com',
  tiktok: 'tiktok.com',
  youtube: 'youtube.com',
};

/** URL https:// com no máximo 500 caracteres. */
export const esquemaUrlHttps = z
  .string()
  .trim()
  .max(500)
  .pipe(z.url({ protocol: /^https$/, message: 'Indique um endereço que comece por https://.' }));

/** URL https:// do domínio da rede (ou de um subdomínio, como www. ou m.). */
function esquemaRede(rede) {
  const dominio = DOMINIOS[rede];
  return esquemaUrlHttps.refine((valor) => {
    const anfitriao = new URL(valor).hostname.toLowerCase();
    return anfitriao === dominio || anfitriao.endsWith(`.${dominio}`);
  }, `Indique um endereço de ${dominio}.`);
}

const esquemaMensagem = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine((texto) => texto.includes('{referencia}'), {
    message: 'A mensagem tem de incluir {referencia}, para identificar o pedido.',
  })
  .refine(
    (texto) => [...texto.matchAll(/\{([^{}]*)\}/g)].every(([, nome]) => MARCADORES.includes(nome)),
    { message: `Use só os marcadores ${MARCADORES.map((m) => `{${m}}`).join(', ')}.` },
  );

/** PUT /api/admin/configuracoes (API.md 7): substitui o documento; inclui a versão lida. */
export const esquemaConfiguracoes = z.strictObject({
  whatsapp: esquemaTelefone.optional(),
  mensagemWhatsapp: esquemaMensagem,
  contactos: z
    .strictObject({
      telefones: z.array(esquemaTelefone).max(3).default([]),
      email: esquemaEmail.optional(),
    })
    .default({ telefones: [] }),
  redes: z
    .strictObject({
      facebook: esquemaRede('facebook').optional(),
      instagram: esquemaRede('instagram').optional(),
      tiktok: esquemaRede('tiktok').optional(),
      youtube: esquemaRede('youtube').optional(),
    })
    .default({}),
  sobre: z
    .strictObject({
      titulo: z.string().trim().max(120).optional(),
      texto: z.string().trim().max(3000).optional(),
      fotoUrl: esquemaUrlHttps.optional(),
    })
    .default({}),
  certificado: z
    .strictObject({
      nomeFormadora: z.string().trim().max(80).optional(),
      cargo: z.string().trim().max(80).optional(),
      texto: z.string().trim().max(300).optional(),
    })
    .default({}),
  versao: z.number().int().min(0),
});
