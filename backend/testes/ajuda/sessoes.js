import { Utilizador } from '../../src/modulos/utilizadores/modelo.js';
import { emitirToken } from '../../src/utilitarios/tokens.js';

let contador = 0;

/**
 * Cria um utilizador diretamente na base (sem passar pelo registo) e devolve o token.
 * @param {'aluno' | 'admin'} papel
 * @param {object} config
 */
export async function criarSessao(papel, config) {
  contador += 1;
  const utilizador = await Utilizador.create({
    nome: papel === 'admin' ? 'Vanuza Admin' : 'Aluna Teste',
    email: `${papel}${contador}@exemplo.ao`,
    telefone: '+244923000000',
    hashPalavraPasse: 'nao-usado-nestes-testes',
    papel,
    privacidadeAceiteEm: new Date(),
  });
  return {
    utilizador,
    token: emitirToken({ id: String(utilizador._id), versaoToken: 0 }, config),
  };
}
