/** Modelos de e-mail (texto simples + HTML com as cores da marca). */

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapar = (texto) => String(texto).replace(/[&<>"']/g, (c) => ESCAPES[c]);

function envolver(titulo, corpoHtml) {
  return `<!doctype html><html lang="pt"><body style="margin:0;background:#FBF8F2;font-family:Arial,sans-serif;color:#2B2420">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:560px;background:#FFFFFF;border:1px solid #E8DFD0;border-radius:12px">
<tr><td style="padding:32px">
<p style="margin:0 0 4px;font-family:Georgia,serif;font-size:22px;letter-spacing:2px">VANUZA</p>
<p style="margin:0 0 24px;font-size:11px;letter-spacing:4px;color:#8A6A1F">CURSOS</p>
<h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:24px;font-weight:600">${escapar(titulo)}</h1>
${corpoHtml}
</td></tr></table>
</td></tr></table></body></html>`;
}

/**
 * E-mail de recuperação da palavra-passe (API.md 4).
 * @param {{ nome: string, link: string }} dados
 */
export function emailRecuperacao({ nome, link }) {
  const assunto = 'Redefinir a sua palavra-passe';
  const texto = `Olá, ${nome}.

Recebemos um pedido para redefinir a palavra-passe da sua conta na Vanuza Cursos.
Abra este link para escolher uma nova (válido durante 1 hora, uma só vez):

${link}

Se não foi você, ignore este e-mail: a sua palavra-passe continua a mesma.`;

  const html = envolver(
    assunto,
    `<p style="margin:0 0 16px;line-height:1.6">Olá, ${escapar(nome)}.</p>
<p style="margin:0 0 24px;line-height:1.6">Recebemos um pedido para redefinir a palavra-passe da sua conta. O link é válido durante 1 hora e só pode ser usado uma vez.</p>
<p style="margin:0 0 24px"><a href="${escapar(link)}" style="display:inline-block;background:#8A6A1F;color:#FFFFFF;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold">Escolher nova palavra-passe</a></p>
<p style="margin:0;font-size:13px;line-height:1.6;color:#6B6157">Se não foi você, ignore este e-mail: a sua palavra-passe continua a mesma.</p>`,
  );

  return { assunto, texto, html };
}

/**
 * Pedido confirmado (T7.4): o acesso ao curso já está aberto.
 * @param {{ nome: string, descricaoItem: string, referencia: string, link: string }} dados
 */
export function emailPedidoConfirmado({ nome, descricaoItem, referencia, link }) {
  const assunto = `Pagamento confirmado: ${descricaoItem}`;
  const texto = `Olá, ${nome}.

Confirmámos o pagamento do pedido ${referencia} (${descricaoItem}).
O curso já está disponível na sua conta:

${link}

Bons estudos!`;

  const html = envolver(
    'Pagamento confirmado',
    `<p style="margin:0 0 16px;line-height:1.6">Olá, ${escapar(nome)}.</p>
<p style="margin:0 0 24px;line-height:1.6">Confirmámos o pagamento do pedido <strong>${escapar(referencia)}</strong> (${escapar(descricaoItem)}). O curso já está disponível na sua conta.</p>
<p style="margin:0 0 24px"><a href="${escapar(link)}" style="display:inline-block;background:#8A6A1F;color:#FFFFFF;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold">Começar o curso</a></p>
<p style="margin:0;font-size:13px;line-height:1.6;color:#6B6157">Bons estudos!</p>`,
  );
  return { assunto, html, texto };
}

/**
 * Inscrição num workshop confirmada (API.md 8.1): sessão, data e hora (na descrição), local e
 * participante.
 * @param {{
 *   nome: string,
 *   descricaoItem: string,
 *   referencia: string,
 *   participante: string,
 *   local: { nome: string, endereco?: string | null, cidade: string, mapaUrl?: string | null } | null,
 *   link: string,
 * }} dados
 */
export function emailInscricaoConfirmada({
  nome,
  descricaoItem,
  referencia,
  participante,
  local,
  link,
}) {
  const assunto = `Inscrição confirmada: ${descricaoItem}`;
  const morada = local ? [local.nome, local.endereco, local.cidade].filter(Boolean).join(', ') : '';
  const texto = `Olá, ${nome}.

Confirmámos o pagamento do pedido ${referencia}. A inscrição está garantida:

${descricaoItem}
Participante: ${participante}${morada ? `\nLocal: ${morada}` : ''}${local?.mapaUrl ? `\nMapa: ${local.mapaUrl}` : ''}

Pode ver as suas inscrições em:
${link}

Até breve!`;

  const linha = (rotulo, valor) =>
    `<p style="margin:0 0 8px;line-height:1.6"><strong>${rotulo}:</strong> ${valor}</p>`;
  const html = envolver(
    'Inscrição confirmada',
    `<p style="margin:0 0 16px;line-height:1.6">Olá, ${escapar(nome)}.</p>
<p style="margin:0 0 16px;line-height:1.6">Confirmámos o pagamento do pedido <strong>${escapar(referencia)}</strong>. A inscrição está garantida.</p>
${linha('Sessão', escapar(descricaoItem))}
${linha('Participante', escapar(participante))}
${morada ? linha('Local', escapar(morada)) : ''}
${local?.mapaUrl ? `<p style="margin:0 0 8px"><a href="${escapar(local.mapaUrl)}">Ver no mapa</a></p>` : ''}
<p style="margin:16px 0 24px"><a href="${escapar(link)}" style="display:inline-block;background:#8A6A1F;color:#FFFFFF;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold">Ver as minhas inscrições</a></p>
<p style="margin:0;font-size:13px;line-height:1.6;color:#6B6157">Até breve!</p>`,
  );
  return { assunto, html, texto };
}
