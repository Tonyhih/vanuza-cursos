/**
 * Registos em JSON numa linha para stdout (ARCHITECTURE 11.1); o Render guarda-os.
 * Nunca registar palavras-passe, tokens, corpos de autenticação, cadeias de ligação
 * nem e-mails completos (usar mascararEmail).
 */

let silencioso = false;
let escrever = (linha) => process.stdout.write(linha);

/**
 * Os testes desligam os registos para manter a saída limpa, ou capturam-nos com `escrever`.
 * @param {{ silencioso?: boolean, escrever?: (linha: string) => void }} [opcoes]
 */
export function configurarRegisto({ silencioso: valor = false, escrever: destino } = {}) {
  silencioso = valor;
  escrever = destino ?? ((linha) => process.stdout.write(linha));
}

/**
 * @param {'info' | 'aviso' | 'erro'} nivel
 * @param {string} mensagem
 * @param {Record<string, unknown>} [dados]
 */
export function registar(nivel, mensagem, dados = {}) {
  if (silencioso) return;
  const linha = JSON.stringify({ data: new Date().toISOString(), nivel, mensagem, ...dados });
  escrever(`${linha}\n`);
}

/**
 * "maria.silva@gmail.com" → "m***@gmail.com".
 * @param {string} email
 */
export function mascararEmail(email) {
  if (typeof email !== 'string') return '';
  const arroba = email.lastIndexOf('@');
  if (arroba < 1) return '***';
  return `${email[0]}***${email.slice(arroba)}`;
}

/**
 * Dados de um erro de ligação à base de dados que podem ir para os registos:
 * tipo, código do servidor (ex.: 8000 "AtlasError" = utilizador ou palavra-passe errados)
 * e a mensagem sem qualquer cadeia de ligação.
 * @param {unknown} erro
 */
export function descreverErroBd(erro) {
  const mensagem = typeof erro?.message === 'string' ? erro.message : '';
  return {
    tipo: erro?.name,
    codigo: erro?.code,
    nomeCodigo: erro?.codeName,
    mensagem: mensagem.replace(/mongodb(\+srv)?:\/\/\S+/gi, '<cadeia de ligação>').slice(0, 300),
  };
}
