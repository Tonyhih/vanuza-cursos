import { z } from 'zod';

// Mensagens de validação do Zod em português.
z.config(z.locales.pt());

/**
 * Strings vazias contam como ausentes (API.md 1: "Campos vazios").
 * Percorre objetos e arrays simples.
 */
function limparVazios(valor) {
  if (valor === '') return undefined;
  if (Array.isArray(valor)) return valor.map(limparVazios);
  if (valor && typeof valor === 'object' && Object.getPrototypeOf(valor) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(valor)
        .map(([chave, interior]) => [chave, limparVazios(interior)])
        .filter(([, interior]) => interior !== undefined),
    );
  }
  return valor;
}

/**
 * Valida params, query e body com esquemas Zod (que devem ser `z.strictObject`, API.md 1).
 * Os valores validados substituem os originais. Em erro, o ZodError segue para o
 * middleware central, que responde 400 VALIDACAO com os detalhes por campo.
 * @param {{ params?: z.ZodType, query?: z.ZodType, body?: z.ZodType }} esquemas
 */
export function validar(esquemas) {
  return (req, _res, next) => {
    for (const parte of ['params', 'query', 'body']) {
      const esquema = esquemas[parte];
      if (!esquema) continue;
      const valido = esquema.parse(limparVazios(req[parte] ?? {}));
      // No Express 5, req.query é só de leitura: redefine-se a propriedade.
      Object.defineProperty(req, parte, {
        value: valido,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }
    next();
  };
}
