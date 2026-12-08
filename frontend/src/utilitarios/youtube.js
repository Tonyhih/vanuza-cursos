/**
 * Links do YouTube no front-end. Igual a backend/src/servicos/youtube.js, testado com os
 * mesmos casos (backend/testes/dados/casos-youtube.json).
 */

/** ID de um vídeo do YouTube: 11 caracteres. */
export const REGEX_ID_YOUTUBE = /^[A-Za-z0-9_-]{11}$/;

const ANFITRIOES = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

/**
 * Extrai o ID de um link (watch?v=, youtu.be/, shorts/, embed/, live/) ou do ID sozinho.
 * @param {unknown} texto
 * @returns {string | null}
 */
export function extrairIdYoutube(texto) {
  if (typeof texto !== 'string') return null;
  const valor = texto.trim();
  if (REGEX_ID_YOUTUBE.test(valor)) return valor;

  let url;
  try {
    url = new URL(/^[a-z]+:\/\//i.test(valor) ? valor : `https://${valor}`);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const anfitriao = url.hostname.toLowerCase();
  const partes = url.pathname.split('/').filter(Boolean);

  let id = null;
  if (anfitriao === 'youtu.be' || anfitriao === 'www.youtu.be') {
    id = partes[0];
  } else if (ANFITRIOES.has(anfitriao)) {
    if (partes[0] === 'watch') id = url.searchParams.get('v');
    else if (['shorts', 'embed', 'live', 'v'].includes(partes[0])) id = partes[1];
  }
  return id && REGEX_ID_YOUTUBE.test(id) ? id : null;
}

/** Miniatura pública (API.md 8.2). */
export const miniaturaYoutube = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/** Link para ver o vídeo no YouTube. */
export const linkYoutube = (id) => `https://www.youtube.com/watch?v=${id}`;

/**
 * Miniatura que não carrega (vídeo removido, sem rede): esconde a imagem partida
 * e deixa ver o fundo creme do contentor.
 */
export function esconderImagem(evento) {
  evento.target.style.visibility = 'hidden';
}

/** Capa de um curso: a imagem escolhida ou, se não houver, a miniatura do vídeo de apresentação. */
export function capaCurso(curso) {
  if (curso?.imagemCapaUrl) return curso.imagemCapaUrl;
  return curso?.idVideoApresentacao ? miniaturaYoutube(curso.idVideoApresentacao) : null;
}

/**
 * Endereço do leitor incorporado, sem cookies de seguimento até ao play (youtube-nocookie).
 * @param {string} id
 * @param {{ autoplay?: boolean }} [opcoes]
 */
export function incorporarYoutube(id, { autoplay = false } = {}) {
  const parametros = new URLSearchParams({ rel: '0', modestbranding: '1', playsinline: '1' });
  if (autoplay) parametros.set('autoplay', '1');
  return `https://www.youtube-nocookie.com/embed/${id}?${parametros}`;
}
