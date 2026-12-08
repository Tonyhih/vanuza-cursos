/**
 * Links do WhatsApp (ARCHITECTURE 4.7): só wa.me, sem SDK.
 */

/**
 * Link de conversa: "https://wa.me/244900000000?text=…".
 * @param {string} numeroE164 Número em E.164, ex.: "+244900000000"
 * @param {string} [mensagem] Mensagem pré-preenchida
 * @returns {string}
 */
export function linkWhatsapp(numeroE164, mensagem) {
  const digitos = String(numeroE164).replace(/\D/g, '');
  if (digitos.length < 8) {
    throw new TypeError('Número de WhatsApp inválido.');
  }
  const base = `https://wa.me/${digitos}`;
  return mensagem ? `${base}?text=${encodeURIComponent(mensagem)}` : base;
}

/**
 * Número E.164 para leitura: "+244900000000" → "+244 900 000 000".
 * Números de outros países ficam como estão.
 * @param {string} numeroE164
 * @returns {string}
 */
export function formatarTelefone(numeroE164) {
  const correspondencia = /^\+244(\d{3})(\d{3})(\d{3})$/.exec(numeroE164);
  return correspondencia ? `+244 ${correspondencia.slice(1).join(' ')}` : numeroE164;
}

/**
 * Preenche o modelo de mensagem das configurações: {nome}, {item}, {valor} e {referencia}.
 * Marcadores desconhecidos ficam como estão.
 * @param {string} modelo ex.: "Olá! Fiz o pedido {referencia} ({item}, {valor})…"
 * @param {{ nome?: string, item?: string, valor?: string, referencia?: string }} dados
 */
export function preencherMensagem(modelo, dados) {
  return String(modelo ?? '').replace(/\{(nome|item|valor|referencia)\}/g, (marcador, chave) =>
    dados[chave] === undefined ? marcador : String(dados[chave]),
  );
}

/**
 * Link do WhatsApp para combinar o pagamento de um pedido (T7.5), com a mensagem do modelo.
 * Devolve null se ainda não houver número configurado.
 * @param {{ whatsapp: string | null, mensagemWhatsapp: string }} configuracoes
 * @param {{ nome?: string, item: string, valor: string, referencia: string }} dados
 * @returns {string | null}
 */
export function gerarLinkWhatsapp(configuracoes, dados) {
  if (!configuracoes?.whatsapp) return null;
  return linkWhatsapp(
    configuracoes.whatsapp,
    preencherMensagem(configuracoes.mensagemWhatsapp, dados),
  );
}
