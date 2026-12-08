/** Contas e referências partilhadas entre o ambiente (dados.js) e os testes. */
export const PALAVRA_PASSE = 'exemplo-vanuza-2026';
export const ADMIN = 'admin@exemplo.ao';
/** Concluiu "Etiqueta à Mesa" e tem certificado (dados de exemplo). */
export const MARIA = 'maria@exemplo.ao';

/** Os nomes dos projetos do playwright.config.js. */
export const PROJETOS = ['telemovel', 'desktop'];
export const CENARIOS = ['estudar', 'workshop', 'sessao'];

export const emailAluno = (cenario, projeto) => `e2e-${cenario}-${projeto}@exemplo.ao`;
/** Pedido pendente de "Imagem Pessoal e Postura" do aluno do cenário "estudar". */
export const referenciaEstudar = (projeto) => (projeto === 'desktop' ? 'CUR-E2E7D1' : 'CUR-E2E7T1');
