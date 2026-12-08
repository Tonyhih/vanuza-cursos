/**
 * Formulário do editor de workshop (API.md 7): conversão de/para WorkshopAdmin, validação igual
 * à da API e rótulos dos erros. Os caminhos dos erros são os mesmos dos "detalhes" da API
 * (ex.: "sessoes.1.vagas"), para mostrar os dois da mesma forma.
 *
 * As datas trabalham-se em hora de Luanda (UTC+1, sem hora de verão): o dia do workshop é
 * "AAAA-MM-DD" e cada sessão tem a hora de início e de fim ("HH:MM").
 */
import { novaChave } from './editorCurso.js';
import * as regras from './validacaoAdmin.js';

export { gerarSlug } from './editorCurso.js';

const DESVIO_LUANDA_MS = 60 * 60 * 1000;
const local = (iso) => new Date(new Date(iso).getTime() + DESVIO_LUANDA_MS).toISOString();

/** "2027-03-19T23:00:00.000Z" → "2027-03-20" (dia em Luanda). */
export const diaLuanda = (iso) => local(iso).slice(0, 10);
/** "2027-03-20T08:00:00.000Z" → "09:00" (hora em Luanda). */
export const horaLuanda = (iso) => local(iso).slice(11, 16);
/** ("2027-03-20", "09:00") → "2027-03-20T09:00:00+01:00". */
export const instanteLuanda = (dia, hora) => `${dia}T${hora}:00+01:00`;

export const MAX_SESSOES = 6;
export const MAX_TEMAS = 4;

export function novaSessao() {
  return {
    chave: novaChave(),
    id: null,
    publico: '',
    comFaixa: false,
    idadeMin: '',
    idadeMax: '',
    horaInicio: '',
    horaFim: '',
    precoKz: '',
    vagas: '',
    vagasOcupadas: 0,
  };
}

export function novoTema() {
  return { chave: novaChave(), titulo: '', pontos: '' };
}

export function workshopVazio() {
  return {
    id: null,
    estado: 'rascunho',
    versao: 0,
    motivoCancelamento: '',
    slug: '',
    titulo: '',
    resumo: '',
    descricao: '',
    temas: [],
    data: '',
    local: { nome: '', endereco: '', cidade: 'Luanda', mapaUrl: '' },
    imagemUrl: '',
    sessoes: [novaSessao()],
  };
}

/**
 * WorkshopAdmin → formulário. Reutiliza as chaves de um formulário anterior (pelo id).
 * @param {object} workshop WorkshopAdmin
 * @param {object} [anterior] formulário anterior
 */
export function deApi(workshop, anterior) {
  const chaves = new Map((anterior?.sessoes ?? []).filter((s) => s.id).map((s) => [s.id, s.chave]));
  return {
    id: workshop.id,
    estado: workshop.estado,
    versao: workshop.versao,
    motivoCancelamento: workshop.motivoCancelamento ?? '',
    slug: workshop.slug,
    titulo: workshop.titulo,
    resumo: workshop.resumo,
    descricao: workshop.descricao ?? '',
    temas: workshop.temas.map((tema, i) => ({
      chave: anterior?.temas?.[i]?.chave ?? novaChave(),
      titulo: tema.titulo,
      pontos: tema.pontos.join('\n'),
    })),
    data: diaLuanda(workshop.data),
    local: {
      nome: workshop.local.nome,
      endereco: workshop.local.endereco ?? '',
      cidade: workshop.local.cidade,
      mapaUrl: workshop.local.mapaUrl ?? '',
    },
    imagemUrl: workshop.imagemUrl ?? '',
    sessoes: workshop.sessoes.map((sessao) => ({
      chave: chaves.get(sessao.id) ?? novaChave(),
      id: sessao.id,
      publico: sessao.publico,
      comFaixa: Number.isInteger(sessao.idadeMin),
      idadeMin: Number.isInteger(sessao.idadeMin) ? String(sessao.idadeMin) : '',
      idadeMax: Number.isInteger(sessao.idadeMax) ? String(sessao.idadeMax) : '',
      horaInicio: horaLuanda(sessao.inicio),
      horaFim: horaLuanda(sessao.fim),
      precoKz: String(sessao.precoKz),
      vagas: String(sessao.vagas),
      vagasOcupadas: sessao.vagasOcupadas ?? 0,
    })),
  };
}

const semVazio = (valor) => (String(valor ?? '').trim() ? String(valor).trim() : undefined);
const linhas = (texto) =>
  String(texto ?? '')
    .split('\n')
    .map((linha) => linha.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);

/** Formulário → corpo de POST/PUT (sem estado, cancelamento nem vagas ocupadas). */
export function paraApi(formulario) {
  return {
    slug: semVazio(formulario.slug),
    titulo: formulario.titulo.trim(),
    resumo: formulario.resumo.trim(),
    descricao: semVazio(formulario.descricao),
    temas: formulario.temas.map((tema) => ({
      titulo: tema.titulo.trim(),
      pontos: linhas(tema.pontos),
    })),
    data: formulario.data,
    local: {
      nome: formulario.local.nome.trim(),
      endereco: semVazio(formulario.local.endereco),
      cidade: formulario.local.cidade.trim(),
      mapaUrl: semVazio(formulario.local.mapaUrl),
    },
    imagemUrl: semVazio(formulario.imagemUrl),
    sessoes: formulario.sessoes.map((sessao) => ({
      ...(sessao.id ? { id: sessao.id } : {}),
      publico: sessao.publico.trim(),
      ...(sessao.comFaixa
        ? {
            idadeMin: regras.paraInteiro(sessao.idadeMin) ?? sessao.idadeMin,
            idadeMax: regras.paraInteiro(sessao.idadeMax) ?? sessao.idadeMax,
          }
        : {}),
      inicio: instanteLuanda(formulario.data, sessao.horaInicio),
      fim: instanteLuanda(formulario.data, sessao.horaFim),
      precoKz: regras.paraInteiro(sessao.precoKz) ?? sessao.precoKz,
      vagas: regras.paraInteiro(sessao.vagas) ?? sessao.vagas,
    })),
    ...(formulario.id ? { versao: formulario.versao } : {}),
  };
}

const REGEX_DIA = /^\d{4}-\d{2}-\d{2}$/;
const REGEX_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

const REGRAS_DADOS = {
  titulo: regras.texto({ min: 3, max: 120, mensagem: 'Indique o título do workshop.' }),
  slug: regras.slug,
  resumo: regras.texto({ min: 10, max: 200, mensagem: 'Escreva um resumo curto.' }),
  descricao: regras.texto({ max: 5000 }),
  data: (valor) =>
    REGEX_DIA.test(String(valor ?? '')) && !Number.isNaN(Date.parse(valor))
      ? ''
      : 'Indique o dia do workshop.',
  imagemUrl: regras.urlHttps,
};
const REGRAS_LOCAL = {
  nome: regras.texto({ min: 2, max: 160, mensagem: 'Indique o nome do local.' }),
  endereco: regras.texto({ max: 200 }),
  cidade: regras.texto({ min: 2, max: 80, mensagem: 'Indique a cidade.' }),
  mapaUrl: regras.urlHttps,
};
const regraTituloTema = regras.texto({ min: 2, max: 80, mensagem: 'Indique o título do tema.' });
const regraPonto = regras.texto({ min: 2, max: 160 });
const REGRAS_SESSAO = {
  publico: regras.texto({ min: 2, max: 40, mensagem: 'Indique o público (ex.: Adultos).' }),
  precoKz: regras.inteiro({ min: 1, max: 10_000_000, mensagem: 'Indique o preço em Kz.' }),
  vagas: regras.inteiro({ min: 1, max: 1000, mensagem: 'Indique o número de vagas.' }),
};
const regraIdade = regras.inteiro({ min: 0, max: 120, mensagem: 'Indique a idade.' });
const regraHora = (valor) => (REGEX_HORA.test(String(valor ?? '')) ? '' : 'Indique a hora.');

/**
 * Valida o formulário inteiro.
 * @returns {Record<string, string>} caminho → mensagem (vazio se estiver tudo certo)
 */
export function validarWorkshop(formulario) {
  const erros = {};
  const juntar = (caminho, mensagem) => {
    if (mensagem && !erros[caminho]) erros[caminho] = mensagem;
  };
  for (const [campo, regra] of Object.entries(REGRAS_DADOS))
    juntar(campo, regra(formulario[campo]));
  for (const [campo, regra] of Object.entries(REGRAS_LOCAL)) {
    juntar(`local.${campo}`, regra(formulario.local[campo]));
  }
  if (formulario.temas.length > MAX_TEMAS) juntar('temas', `No máximo ${MAX_TEMAS} temas.`);
  formulario.temas.forEach((tema, t) => {
    juntar(`temas.${t}.titulo`, regraTituloTema(tema.titulo));
    const pontos = linhas(tema.pontos);
    if (pontos.length > 10) juntar(`temas.${t}.pontos`, 'No máximo 10 pontos por tema.');
    const mau = pontos.map(regraPonto).find(Boolean);
    if (mau)
      juntar(`temas.${t}.pontos`, `Cada ponto: ${mau.charAt(0).toLowerCase()}${mau.slice(1)}`);
  });
  if (formulario.sessoes.length > MAX_SESSOES) {
    juntar('sessoes', `No máximo ${MAX_SESSOES} sessões.`);
  }
  formulario.sessoes.forEach((sessao, s) => {
    const caminho = (campo) => `sessoes.${s}.${campo}`;
    for (const [campo, regra] of Object.entries(REGRAS_SESSAO)) {
      juntar(caminho(campo), regra(sessao[campo]));
    }
    juntar(caminho('inicio'), regraHora(sessao.horaInicio));
    juntar(caminho('fim'), regraHora(sessao.horaFim));
    if (
      !erros[caminho('inicio')] &&
      !erros[caminho('fim')] &&
      sessao.horaFim <= sessao.horaInicio
    ) {
      juntar(caminho('fim'), 'O fim tem de ser depois do início.');
    }
    if (sessao.comFaixa) {
      juntar(caminho('idadeMin'), regraIdade(sessao.idadeMin));
      juntar(caminho('idadeMax'), regraIdade(sessao.idadeMax));
      const min = regras.paraInteiro(sessao.idadeMin);
      const max = regras.paraInteiro(sessao.idadeMax);
      if (min !== null && max !== null && min > max) {
        juntar(caminho('idadeMax'), 'A idade máxima tem de ser igual ou superior à mínima.');
      }
    }
    const vagas = regras.paraInteiro(sessao.vagas);
    if (vagas !== null && vagas < sessao.vagasOcupadas) {
      juntar(
        caminho('vagas'),
        `Já há ${sessao.vagasOcupadas} inscrições confirmadas: as vagas não podem ser menos.`,
      );
    }
  });
  return erros;
}

const ROTULOS_DADOS = {
  titulo: 'Título',
  slug: 'Endereço',
  resumo: 'Resumo',
  descricao: 'Descrição',
  data: 'Dia do workshop',
  imagemUrl: 'Imagem',
  'local.nome': 'Local',
  'local.endereco': 'Morada',
  'local.cidade': 'Cidade',
  'local.mapaUrl': 'Link do mapa',
  temas: 'Temas',
  sessoes: 'Sessões',
};
const ROTULOS_SESSAO = {
  publico: 'público',
  idadeMin: 'idade mínima',
  idadeMax: 'idade máxima',
  inicio: 'hora de início',
  fim: 'hora de fim',
  precoKz: 'preço',
  vagas: 'vagas',
  id: 'identificador',
};

/** Rótulo legível de um caminho de erro: "sessoes.1.vagas" → "Sessão 2: vagas". */
export function rotuloCampo(caminho) {
  const sessao = /^sessoes\.(\d+)\.(\w+)$/.exec(caminho);
  if (sessao) return `Sessão ${Number(sessao[1]) + 1}: ${ROTULOS_SESSAO[sessao[2]] ?? sessao[2]}`;
  const tema = /^temas\.(\d+)\.(\w+)$/.exec(caminho);
  if (tema) return `Tema ${Number(tema[1]) + 1}: ${tema[2] === 'pontos' ? 'pontos' : 'título'}`;
  return ROTULOS_DADOS[caminho] ?? caminho;
}

/** Separador onde está o campo: as sessões ficam em "sessoes", o resto em "dados". */
export const separadorDoCampo = (caminho) => (caminho.startsWith('sessoes') ? 'sessoes' : 'dados');

/** Id do elemento de um caminho de erro (os campos usam nome = caminho). */
export const idDoCampo = (caminho) => `campo-${caminho}`;
