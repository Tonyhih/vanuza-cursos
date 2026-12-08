/**
 * Mensagens em linguagem simples para os erros da API (DESIGN.md 7.4: nunca códigos técnicos).
 * A API já envia "mensagem" em português; aqui só se ajustam os casos de rede e os genéricos.
 * @param {import('../api/cliente.js').ErroApi | Error} erro
 */
export function mensagemErro(erro) {
  switch (erro?.codigo) {
    case 'SEM_LIGACAO':
      return 'Não foi possível ligar ao servidor. Verifique a sua ligação e tente de novo.';
    case 'TEMPO_ESGOTADO':
      return 'O servidor está a demorar a responder. Tente de novo dentro de momentos.';
    case 'LIMITE_EXCEDIDO':
      return 'Fez demasiadas tentativas. Aguarde alguns minutos e tente de novo.';
    case 'ERRO_INTERNO':
    case 'ERRO_DESCONHECIDO':
    case undefined:
      return 'Ocorreu um erro inesperado. Tente de novo dentro de momentos.';
    default:
      return erro.message;
  }
}
