/**
 * Cabeçalhos de cache (API.md 5 e 10).
 * - Dados pessoais e da administração: nunca guardados (nem pelo browser nem por proxies).
 * - Dados públicos: 60 s no browser.
 */
export function semCache(_req, res, next) {
  res.setHeader('Cache-Control', 'private, no-store');
  next();
}

export function cachePublica(_req, res, next) {
  res.setHeader('Cache-Control', 'public, max-age=60');
  next();
}
