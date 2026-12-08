/**
 * Erro previsto pela aplicação (ARCHITECTURE 11.1), convertido pelo middleware central
 * no formato do API.md 1.3. A mensagem é mostrada ao utilizador: português, tratamento "você".
 */
export class ErroApp extends Error {
  /**
   * @param {number} estado código HTTP
   * @param {string} codigo código do API.md 1.4 (ex.: "PEDIDO_PENDENTE_EXISTE")
   * @param {string} mensagem
   * @param {Array<Record<string, unknown>>} [detalhes]
   */
  constructor(estado, codigo, mensagem, detalhes) {
    super(mensagem);
    this.name = 'ErroApp';
    this.estado = estado;
    this.codigo = codigo;
    if (detalhes) this.detalhes = detalhes;
  }
}

/** Mensagens por omissão dos erros genéricos. */
export const MENSAGENS = {
  VALIDACAO: 'Alguns campos não estão corretos.',
  JSON_INVALIDO: 'O pedido não está num formato válido.',
  NAO_ENCONTRADO: 'O recurso pedido não existe.',
  CONFLITO: 'Já existe um registo com estes dados.',
  VERSAO_DESATUALIZADA:
    'Estes dados foram alterados entretanto (noutra janela ou por outra pessoa). Recarregue a página para ver a versão mais recente.',
  CORPO_DEMASIADO_GRANDE: 'O pedido é demasiado grande.',
  LIMITE_EXCEDIDO: 'Fez demasiados pedidos. Aguarde um pouco e tente de novo.',
  ERRO_INTERNO: 'Ocorreu um erro inesperado. Tente de novo dentro de momentos.',
  INDISPONIVEL: 'O serviço está temporariamente indisponível. Tente de novo dentro de momentos.',
};
