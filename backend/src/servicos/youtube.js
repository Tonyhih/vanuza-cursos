import { ErroApp } from '../utilitarios/erros.js';
import { registar } from '../utilitarios/registo.js';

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
 * Extrai o ID de um link do YouTube (API.md 7): watch?v=, youtu.be/, shorts/, embed/, live/,
 * ou o ID sozinho. A mesma função existe no front-end (frontend/src/utilitarios/youtube.js),
 * testada com os mesmos casos (testes/dados/casos-youtube.json).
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

/** Miniatura pública do vídeo (API.md 8.2). */
export const miniaturaYoutube = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/**
 * Confirmação de vídeos pelo oEmbed público do YouTube (API.md 8.2): sem chave, 5 s.
 * @param {{ fetch?: typeof fetch, tempoLimiteMs?: number }} [opcoes]
 */
export function criarServicoYoutube({
  fetch: obter = globalThis.fetch,
  tempoLimiteMs = 5000,
} = {}) {
  return {
    /**
     * @param {string} id
     * @returns {Promise<{ idVideo: string, titulo?: string, miniaturaUrl: string, verificado: boolean, aviso?: string }>}
     * @throws {ErroApp} 422 se o vídeo não existe, é privado ou não pode ser incorporado
     */
    async validar(id) {
      const base = { idVideo: id, miniaturaUrl: miniaturaYoutube(id) };
      const endereco = `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${id}`,
      )}&format=json`;

      let resposta;
      try {
        resposta = await obter(endereco, { signal: AbortSignal.timeout(tempoLimiteMs) });
      } catch (erro) {
        registar('aviso', 'youtube_indisponivel', { tipo: erro?.name });
        return naoVerificado(base);
      }

      if ([401, 403, 404].includes(resposta.status)) {
        throw new ErroApp(
          422,
          'REGRA_NEGOCIO',
          'Este vídeo não existe, é privado ou não permite ser incorporado. Confirme o link e as definições do vídeo no YouTube.',
          [{ campo: 'url', mensagem: 'Vídeo indisponível para incorporar.' }],
        );
      }
      if (!resposta.ok) {
        registar('aviso', 'youtube_indisponivel', { estado: resposta.status });
        return naoVerificado(base);
      }
      const dados = await resposta.json().catch(() => ({}));
      const titulo = typeof dados?.title === 'string' ? dados.title.slice(0, 200) : undefined;
      return { ...base, titulo, verificado: true };
    },
  };
}

function naoVerificado(base) {
  return {
    ...base,
    verificado: false,
    aviso: 'Não foi possível confirmar o vídeo no YouTube.',
  };
}
