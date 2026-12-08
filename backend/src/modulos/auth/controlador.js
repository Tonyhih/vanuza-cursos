import { utilizadorProprio } from '../utilizadores/modelo.js';
import { emitirToken } from '../../utilitarios/tokens.js';
import * as servico from './servico.js';

const MENSAGEM_RECUPERAR =
  'Se o e-mail estiver registado, vai receber um link para redefinir a palavra-passe.';

/**
 * Controladores finos de /api/auth: leem o pedido validado e respondem.
 * @param {object} config
 * @param {{ enviar: Function }} servicoEmail
 */
export function criarControladorAuth(config, servicoEmail) {
  const sessao = (utilizador) => ({
    token: emitirToken({ id: String(utilizador._id), versaoToken: utilizador.versaoToken }, config),
    utilizador: utilizadorProprio(utilizador),
  });

  return {
    async registo(req, res) {
      const utilizador = await servico.criarConta(req.body);
      res.status(201).json({ dados: sessao(utilizador) });
    },

    async entrar(req, res) {
      const utilizador = await servico.entrar(req.body);
      res.json({ dados: sessao(utilizador) });
    },

    eu(req, res) {
      res.json({ dados: utilizadorProprio(req.utilizador) });
    },

    async recuperar(req, res) {
      // O envio do e-mail não é esperado: a resposta é a mesma exista ou não a conta.
      await servico.pedirRecuperacao(req.body, config, servicoEmail);
      res.status(202).json({ dados: { mensagem: MENSAGEM_RECUPERAR } });
    },

    async redefinir(req, res) {
      await servico.redefinir(req.body);
      res.status(204).end();
    },
  };
}
