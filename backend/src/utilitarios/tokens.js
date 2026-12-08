import jwt from 'jsonwebtoken';

const EMISSOR = 'vanuza-cursos-api';
const AUDIENCIA = 'vanuza-cursos-web';

/**
 * JWT de sessão (API.md 2.1): HS256, sub = id, v = versaoToken, iss, aud, exp.
 * @param {{ id: string, versaoToken: number }} utilizador
 * @param {{ JWT_SECRET: string, JWT_VALIDADE: string }} config
 */
export function emitirToken({ id, versaoToken }, config) {
  return jwt.sign({ v: versaoToken }, config.JWT_SECRET, {
    algorithm: 'HS256',
    subject: String(id),
    issuer: EMISSOR,
    audience: AUDIENCIA,
    expiresIn: config.JWT_VALIDADE,
  });
}

/**
 * Verifica assinatura (só HS256), emissor, audiência e validade.
 * @returns {{ sub: string, v: number } | null} null se o token não for válido
 */
export function verificarToken(token, config) {
  try {
    const conteudo = jwt.verify(token, config.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: EMISSOR,
      audience: AUDIENCIA,
    });
    if (typeof conteudo.sub !== 'string' || !Number.isInteger(conteudo.v)) return null;
    return { sub: conteudo.sub, v: conteudo.v };
  } catch {
    return null;
  }
}
