/**
 * Formulário do editor de curso (API.md 7): conversão de/para CursoAdmin, validação igual à
 * da API e rótulos dos erros. Os caminhos dos erros são os mesmos dos "detalhes" da API
 * (ex.: "modulos.0.aulas.1.idVideo"), para mostrar os dois da mesma forma.
 */
import { extrairIdYoutube } from './youtube.js';
import * as regras from './validacaoAdmin.js';

let contador = 0;
/** Chave estável para os v-for (as aulas novas ainda não têm id). */
export const novaChave = () => `k${(contador += 1)}`;

export function novaAula() {
  return {
    chave: novaChave(),
    id: null,
    titulo: '',
    descricao: '',
    idVideo: '',
    duracaoMin: '',
    gratuita: false,
  };
}

export function novoModulo() {
  return { chave: novaChave(), id: null, titulo: '', aulas: [novaAula()] };
}

export function cursoVazio() {
  return {
    id: null,
    estado: 'rascunho',
    versao: 0,
    slug: '',
    titulo: '',
    resumo: '',
    descricao: '',
    aprendizagens: [''],
    publicoAlvo: '',
    imagemCapaUrl: '',
    idVideoApresentacao: '',
    precoKz: '',
    destaque: false,
    ordem: '0',
    modulos: [],
  };
}

/**
 * CursoAdmin → formulário. Reutiliza as chaves de um formulário anterior (pelo id), para as
 * aulas abertas continuarem abertas depois de guardar.
 * @param {object} curso CursoAdmin
 * @param {object} [anterior] formulário anterior
 */
export function deApi(curso, anterior) {
  const chaves = new Map();
  for (const modulo of anterior?.modulos ?? []) {
    if (modulo.id) chaves.set(modulo.id, modulo.chave);
    for (const aula of modulo.aulas) if (aula.id) chaves.set(aula.id, aula.chave);
  }
  const chave = (id) => chaves.get(id) ?? novaChave();
  return {
    id: curso.id,
    estado: curso.estado,
    versao: curso.versao,
    slug: curso.slug,
    titulo: curso.titulo,
    resumo: curso.resumo,
    descricao: curso.descricao,
    aprendizagens: curso.aprendizagens.length ? [...curso.aprendizagens] : [''],
    publicoAlvo: curso.publicoAlvo ?? '',
    imagemCapaUrl: curso.imagemCapaUrl ?? '',
    idVideoApresentacao: curso.idVideoApresentacao ?? '',
    precoKz: String(curso.precoKz),
    destaque: Boolean(curso.destaque),
    ordem: String(curso.ordem ?? 0),
    modulos: curso.modulos.map((modulo) => ({
      chave: chave(modulo.id),
      id: modulo.id,
      titulo: modulo.titulo,
      aulas: modulo.aulas.map((aula) => ({
        chave: chave(aula.id),
        id: aula.id,
        titulo: aula.titulo,
        descricao: aula.descricao ?? '',
        idVideo: aula.idVideo,
        duracaoMin: String(aula.duracaoMin),
        gratuita: aula.gratuita,
      })),
    })),
  };
}

const semVazio = (valor) => (String(valor ?? '').trim() ? String(valor).trim() : undefined);

/** Formulário → corpo de POST/PUT (sem estado nem derivados). */
export function paraApi(formulario) {
  return {
    slug: semVazio(formulario.slug),
    titulo: formulario.titulo.trim(),
    resumo: formulario.resumo.trim(),
    descricao: formulario.descricao.trim(),
    aprendizagens: formulario.aprendizagens.map((item) => item.trim()).filter(Boolean),
    publicoAlvo: semVazio(formulario.publicoAlvo),
    imagemCapaUrl: semVazio(formulario.imagemCapaUrl),
    idVideoApresentacao: semVazio(formulario.idVideoApresentacao)
      ? (extrairIdYoutube(formulario.idVideoApresentacao) ?? formulario.idVideoApresentacao.trim())
      : undefined,
    precoKz: regras.paraInteiro(formulario.precoKz) ?? formulario.precoKz,
    destaque: Boolean(formulario.destaque),
    ordem: regras.paraInteiro(formulario.ordem) ?? 0,
    modulos: formulario.modulos.map((modulo) => ({
      ...(modulo.id ? { id: modulo.id } : {}),
      titulo: modulo.titulo.trim(),
      aulas: modulo.aulas.map((aula) => ({
        ...(aula.id ? { id: aula.id } : {}),
        titulo: aula.titulo.trim(),
        descricao: semVazio(aula.descricao),
        idVideo: extrairIdYoutube(aula.idVideo) ?? aula.idVideo.trim(),
        duracaoMin: regras.paraInteiro(aula.duracaoMin) ?? aula.duracaoMin,
        gratuita: Boolean(aula.gratuita),
      })),
    })),
    ...(formulario.id ? { versao: formulario.versao } : {}),
  };
}

const REGRAS_DADOS = {
  titulo: regras.texto({ min: 3, max: 120, mensagem: 'Indique o título do curso.' }),
  slug: regras.slug,
  resumo: regras.texto({ min: 10, max: 200, mensagem: 'Escreva um resumo curto.' }),
  descricao: regras.texto({ min: 10, max: 5000, mensagem: 'Escreva a descrição do curso.' }),
  publicoAlvo: regras.texto({ max: 200 }),
  imagemCapaUrl: regras.urlHttps,
  idVideoApresentacao: regras.videoYoutube({ obrigatorio: false }),
  precoKz: regras.inteiro({ min: 1, max: 10_000_000, mensagem: 'Indique o preço em Kz.' }),
  ordem: regras.inteiro({ min: -1000, max: 1000 }),
};

const regraAprendizagem = regras.texto({ min: 3, max: 160 });
const regraTituloModulo = regras.texto({
  min: 2,
  max: 120,
  mensagem: 'Indique o título do módulo.',
});
const REGRAS_AULA = {
  titulo: regras.texto({ min: 2, max: 120, mensagem: 'Indique o título da aula.' }),
  idVideo: regras.videoYoutube(),
  duracaoMin: regras.inteiro({ min: 1, max: 600, mensagem: 'Indique a duração em minutos.' }),
  descricao: regras.texto({ max: 5000 }),
};

/**
 * Valida o formulário inteiro.
 * @returns {Record<string, string>} caminho → mensagem (vazio se estiver tudo certo)
 */
export function validarCurso(formulario) {
  const erros = {};
  for (const [campo, regra] of Object.entries(REGRAS_DADOS)) {
    const mensagem = regra(formulario[campo]);
    if (mensagem) erros[campo] = mensagem;
  }
  const aprendizagens = formulario.aprendizagens.filter((item) => item.trim());
  if (aprendizagens.length > 12) erros.aprendizagens = 'No máximo 12 itens.';
  formulario.aprendizagens.forEach((item, i) => {
    // Itens vazios são opcionais: não seguem para a API (paraApi filtra-os).
    if (!item.trim()) return;
    const mensagem = regraAprendizagem(item);
    if (mensagem) erros[`aprendizagens.${i}`] = mensagem;
  });
  if (formulario.modulos.length > 30) erros.modulos = 'No máximo 30 módulos.';
  formulario.modulos.forEach((modulo, m) => {
    const mensagem = regraTituloModulo(modulo.titulo);
    if (mensagem) erros[`modulos.${m}.titulo`] = mensagem;
    if (modulo.aulas.length > 60) erros[`modulos.${m}.aulas`] = 'No máximo 60 aulas por módulo.';
    modulo.aulas.forEach((aula, a) => {
      for (const [campo, regra] of Object.entries(REGRAS_AULA)) {
        const erro = regra(aula[campo]);
        if (erro) erros[`modulos.${m}.aulas.${a}.${campo}`] = erro;
      }
    });
  });
  return erros;
}

const ROTULOS_DADOS = {
  titulo: 'Título',
  slug: 'Endereço',
  resumo: 'Resumo',
  descricao: 'Descrição',
  aprendizagens: 'O que vai aprender',
  publicoAlvo: 'Para quem é',
  imagemCapaUrl: 'Imagem de capa',
  idVideoApresentacao: 'Vídeo de apresentação',
  precoKz: 'Preço',
  ordem: 'Ordem',
  destaque: 'Destaque',
  modulos: 'Módulos',
};
const ROTULOS_AULA = {
  titulo: 'título',
  idVideo: 'vídeo',
  duracaoMin: 'duração',
  descricao: 'descrição',
  id: 'identificador',
  gratuita: 'amostra grátis',
};

/** Rótulo legível de um caminho de erro: "modulos.0.aulas.1.idVideo" → "Módulo 1, aula 2: vídeo". */
export function rotuloCampo(caminho) {
  const aula = /^modulos\.(\d+)\.aulas\.(\d+)\.(\w+)$/.exec(caminho);
  if (aula) {
    return `Módulo ${Number(aula[1]) + 1}, aula ${Number(aula[2]) + 1}: ${ROTULOS_AULA[aula[3]] ?? aula[3]}`;
  }
  const modulo = /^modulos\.(\d+)\.(\w+)$/.exec(caminho);
  if (modulo)
    return `Módulo ${Number(modulo[1]) + 1}: ${modulo[2] === 'aulas' ? 'aulas' : 'título'}`;
  const aprendizagem = /^aprendizagens\.(\d+)$/.exec(caminho);
  if (aprendizagem) return `O que vai aprender, item ${Number(aprendizagem[1]) + 1}`;
  return ROTULOS_DADOS[caminho] ?? caminho;
}

/** Separador onde está o campo: os módulos e aulas ficam em "aulas", o resto em "dados". */
export const separadorDoCampo = (caminho) => (caminho.startsWith('modulos') ? 'aulas' : 'dados');

/** Slug a partir do título, como a API: "Etiqueta à Mesa" → "etiqueta-a-mesa". */
export function gerarSlug(titulo) {
  return String(titulo ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
}
