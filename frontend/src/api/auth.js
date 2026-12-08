/**
 * Chamadas de autenticação e perfil (API.md 4 e 6). Devolvem só os "dados" da resposta.
 */
import { pedido } from './cliente.js';

/** @typedef {{ id: string, nome: string, email: string, telefone: string, papel: 'aluno' | 'admin', criadoEm: string }} Utilizador */

/** @returns {Promise<{ token: string, utilizador: Utilizador }>} */
export async function registar(dados) {
  return (await pedido('/api/auth/registo', { metodo: 'POST', corpo: dados })).dados;
}

/** @returns {Promise<{ token: string, utilizador: Utilizador }>} */
export async function entrar(credenciais) {
  return (await pedido('/api/auth/entrar', { metodo: 'POST', corpo: credenciais })).dados;
}

/** @returns {Promise<Utilizador>} */
export async function obterEu() {
  return (await pedido('/api/auth/eu')).dados;
}

/** @param {string} email */
export async function pedirRecuperacao(email) {
  return (await pedido('/api/auth/recuperar', { metodo: 'POST', corpo: { email } })).dados;
}

/** @param {{ token: string, palavraPasse: string }} dados */
export async function redefinirPalavraPasse(dados) {
  await pedido('/api/auth/redefinir', { metodo: 'POST', corpo: dados });
}

/** @returns {Promise<Utilizador>} */
export async function atualizarPerfil(alteracoes) {
  return (await pedido('/api/eu/perfil', { metodo: 'PATCH', corpo: alteracoes })).dados;
}

/** @returns {Promise<{ token: string }>} */
export async function mudarPalavraPasse(dados) {
  return (await pedido('/api/eu/palavra-passe', { metodo: 'PUT', corpo: dados })).dados;
}

export async function sairDeTodas() {
  await pedido('/api/eu/sair-todas', { metodo: 'POST' });
}
