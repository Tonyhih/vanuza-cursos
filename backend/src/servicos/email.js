import { mascararEmail, registar } from '../utilitarios/registo.js';

const URL_BREVO = 'https://api.brevo.com/v3/smtp/email';
const TEMPO_LIMITE_MS = 10_000;

/**
 * Envio de e-mails pelo Brevo (ARCHITECTURE 8): tempo limite de 10 s, sem novas tentativas.
 * Sem BREVO_API_KEY:
 *  - em desenvolvimento, o e-mail é escrito na consola (com o texto, para testar links);
 *  - em produção, regista só um aviso, nunca o conteúdo (pode ter tokens).
 * @param {{ NODE_ENV: string, BREVO_API_KEY?: string, EMAIL_REMETENTE?: string, NOME_REMETENTE: string }} config
 */
export function criarServicoEmail(config) {
  /**
   * @param {{ para: { email: string, nome: string }, assunto: string, html: string, texto: string }} mensagem
   * @throws {Error} se o Brevo falhar (quem chama decide o que fazer)
   */
  async function enviar({ para, assunto, html, texto }) {
    if (!config.BREVO_API_KEY) {
      if (config.NODE_ENV === 'development') {
        registar('info', 'e-mail (modo consola)', { para: para.email, assunto, texto });
      } else if (config.NODE_ENV === 'production') {
        registar('aviso', 'e-mail não enviado: Brevo não configurado', {
          para: mascararEmail(para.email),
          assunto,
        });
      }
      return;
    }

    const resposta = await fetch(URL_BREVO, {
      method: 'POST',
      headers: {
        'api-key': config.BREVO_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { email: config.EMAIL_REMETENTE, name: config.NOME_REMETENTE },
        to: [{ email: para.email, name: para.nome }],
        subject: assunto,
        htmlContent: html,
        textContent: texto,
      }),
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
    if (!resposta.ok) {
      throw new Error(`Brevo respondeu ${resposta.status}`);
    }
  }

  return { enviar };
}
