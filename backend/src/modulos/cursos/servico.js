import mongoose from 'mongoose';
import { ErroApp, MENSAGENS } from '../../utilitarios/erros.js';
import { gerarSlug } from '../../utilitarios/slug.js';
import { Curso } from './modelo.js';

const naoEncontrado = () => new ErroApp(404, 'NAO_ENCONTRADO', 'Este curso não existe.');
const versaoDesatualizada = () =>
  new ErroApp(409, 'VERSAO_DESATUALIZADA', MENSAGENS.VERSAO_DESATUALIZADA);

/** Coleções de outros módulos (pedidos em F6, inscrições em F7), lidas sem os seus modelos. */
const colecao = (nome) => mongoose.connection.db.collection(nome);

async function obterCurso(id) {
  if (!mongoose.isValidObjectId(id)) throw naoEncontrado();
  const curso = await Curso.findById(id);
  if (!curso) throw naoEncontrado();
  return curso;
}

function exigirVersao(curso, versao) {
  if (curso.__v !== versao) throw versaoDesatualizada();
}

/** Número de inscrições ativas por curso (para a lista da administração). */
async function contarInscricoesAtivas(ids) {
  const linhas = await colecao('inscricoes')
    .aggregate([
      { $match: { cursoId: { $in: ids }, ativa: true } },
      { $group: { _id: '$cursoId', total: { $sum: 1 } } },
    ])
    .toArray();
  return new Map(linhas.map((linha) => [String(linha._id), linha.total]));
}

async function temInscricoes(cursoId) {
  return (await colecao('inscricoes').countDocuments({ cursoId }, { limit: 1 })) > 0;
}

async function temPedidos(cursoId) {
  return (await colecao('pedidos').countDocuments({ cursoId }, { limit: 1 })) > 0;
}

/**
 * Lista da administração (API.md 7), por ordem e depois os mais recentes.
 * @param {{ estado?: string }} filtro
 */
export async function listarCursos({ estado } = {}) {
  const cursos = await Curso.find(estado ? { estado } : {})
    .select('-modulos')
    .sort({ ordem: 1, criadoEm: -1 })
    .lean();
  const inscricoes = await contarInscricoesAtivas(cursos.map((curso) => curso._id));
  return cursos.map((curso) => ({
    curso,
    inscricoesAtivas: inscricoes.get(String(curso._id)) ?? 0,
  }));
}

export async function obterCursoAdmin(id) {
  return obterCurso(id);
}

/** Slug livre a partir do título: "etiqueta-a-mesa", "etiqueta-a-mesa-2", … */
async function slugLivre(titulo) {
  const base = gerarSlug(titulo);
  if (base.length < 3) {
    throw new ErroApp(400, 'VALIDACAO', MENSAGENS.VALIDACAO, [
      { campo: 'slug', mensagem: 'Indique o endereço do curso (ex.: etiqueta-a-mesa).' },
    ]);
  }
  for (let n = 1; n <= 50; n += 1) {
    const sufixo = n === 1 ? '' : `-${n}`;
    const candidato = `${base.slice(0, 80 - sufixo.length).replace(/-+$/, '')}${sufixo}`;
    if (!(await Curso.exists({ slug: candidato }))) return candidato;
  }
  throw new ErroApp(409, 'SLUG_EM_USO', 'Este endereço já está a ser usado.');
}

/** Campos opcionais: ausentes no pedido ficam vazios no curso (o PUT substitui). */
function camposEditaveis(dados) {
  return {
    titulo: dados.titulo,
    resumo: dados.resumo,
    descricao: dados.descricao,
    aprendizagens: dados.aprendizagens,
    publicoAlvo: dados.publicoAlvo,
    imagemCapaUrl: dados.imagemCapaUrl,
    idVideoApresentacao: dados.idVideoApresentacao,
    precoKz: dados.precoKz,
    destaque: dados.destaque,
    ordem: dados.ordem,
  };
}

const semId = ({ id: _id, ...resto }) => resto;

/**
 * Cria um curso em rascunho. Os ids que venham no corpo são ignorados (tudo é novo).
 * @param {object} dados validados por esquemaCriarCurso
 */
export async function criarCurso(dados) {
  const slug = dados.slug ?? (await slugLivre(dados.titulo));
  return Curso.create({
    ...camposEditaveis(dados),
    slug,
    estado: 'rascunho',
    modulos: dados.modulos.map((modulo) => ({
      ...semId(modulo),
      aulas: modulo.aulas.map(semId),
    })),
  });
}

/**
 * Substitui dados, módulos e aulas (API.md 7). Aulas e módulos com id mantêm-no (o progresso
 * dos alunos depende dele); sem id são novos; um id que não pertence ao curso é recusado.
 * @param {string} id
 * @param {object} dados validados por esquemaEditarCurso
 */
export async function editarCurso(id, dados) {
  const curso = await obterCurso(id);
  exigirVersao(curso, dados.versao);

  if (dados.slug && dados.slug !== curso.slug && curso.estado !== 'rascunho') {
    throw new ErroApp(
      422,
      'REGRA_NEGOCIO',
      'O endereço só pode ser alterado enquanto o curso está em rascunho.',
      [{ campo: 'slug', mensagem: 'Volte a pôr o curso em rascunho para mudar o endereço.' }],
    );
  }

  const modulosAtuais = new Set(curso.modulos.map((modulo) => String(modulo._id)));
  const aulasAtuais = new Set(
    curso.modulos.flatMap((modulo) => modulo.aulas.map((aula) => String(aula._id))),
  );
  const desconhecidos = [];
  const aulasMantidas = new Set();
  dados.modulos.forEach((modulo, m) => {
    if (modulo.id && !modulosAtuais.has(modulo.id)) {
      desconhecidos.push({
        campo: `modulos.${m}.id`,
        mensagem: 'Este módulo não pertence ao curso.',
      });
    }
    modulo.aulas.forEach((aula, a) => {
      if (!aula.id) return;
      if (aulasAtuais.has(aula.id)) aulasMantidas.add(aula.id);
      else {
        desconhecidos.push({
          campo: `modulos.${m}.aulas.${a}.id`,
          mensagem: 'Esta aula não pertence ao curso.',
        });
      }
    });
  });
  if (desconhecidos.length) {
    throw new ErroApp(400, 'VALIDACAO', MENSAGENS.VALIDACAO, desconhecidos);
  }

  const totalAulas = dados.modulos.reduce((soma, modulo) => soma + modulo.aulas.length, 0);
  if (curso.estado === 'publicado' && totalAulas === 0) {
    throw new ErroApp(422, 'REGRA_NEGOCIO', 'Um curso publicado tem de ter pelo menos uma aula.', [
      { campo: 'modulos', mensagem: 'Adicione pelo menos uma aula, ou arquive o curso.' },
    ]);
  }

  // Aulas removidas com progresso registado não podem ser apagadas (DATABASE.md 4.2, B1).
  const removidas = [...aulasAtuais].filter((aulaId) => !aulasMantidas.has(aulaId));
  if (removidas.length) {
    const comProgresso = await colecao('inscricoes').countDocuments(
      {
        cursoId: curso._id,
        'progresso.aulasConcluidas': {
          $in: removidas.map((aulaId) => new mongoose.Types.ObjectId(aulaId)),
        },
      },
      { limit: 1 },
    );
    if (comProgresso) {
      throw new ErroApp(
        409,
        'TEM_DEPENDENCIAS',
        'Há alunos com progresso numa aula que tentou remover. Pode editá-la, mas não apagá-la.',
      );
    }
  }

  curso.set({
    ...camposEditaveis(dados),
    ...(dados.slug ? { slug: dados.slug } : {}),
    modulos: dados.modulos.map(({ id: idModulo, aulas, ...modulo }) => ({
      ...modulo,
      ...(idModulo ? { _id: idModulo } : {}),
      aulas: aulas.map(({ id: idAula, ...aula }) => ({
        ...aula,
        ...(idAula ? { _id: idAula } : {}),
      })),
    })),
  });
  return curso.save();
}

/**
 * PATCH estado (API.md 7): publicar exige conteúdo; voltar a rascunho exige não haver inscrições.
 * @param {string} id
 * @param {{ estado: string, versao: number }} dados
 */
export async function mudarEstadoCurso(id, { estado, versao }) {
  const curso = await obterCurso(id);
  exigirVersao(curso, versao);
  if (curso.estado === estado) return curso;

  if (estado === 'publicado') {
    const falta = [];
    if (curso.totalAulas < 1) {
      falta.push({ campo: 'modulos', mensagem: 'Adicione pelo menos uma aula.' });
    }
    if (falta.length) {
      throw new ErroApp(422, 'REGRA_NEGOCIO', 'Falta conteúdo para publicar este curso.', falta);
    }
    curso.publicadoEm ??= new Date();
  }
  if (estado === 'rascunho' && (await temInscricoes(curso._id))) {
    throw new ErroApp(
      409,
      'TEM_DEPENDENCIAS',
      'Este curso já tem alunos inscritos: não pode voltar a rascunho. Pode arquivá-lo.',
    );
  }

  curso.estado = estado;
  return curso.save();
}

/** DELETE: só cursos sem pedidos nem inscrições (os outros arquivam-se). */
export async function apagarCurso(id) {
  const curso = await obterCurso(id);
  if ((await temPedidos(curso._id)) || (await temInscricoes(curso._id))) {
    throw new ErroApp(
      409,
      'TEM_DEPENDENCIAS',
      'Este curso já tem pedidos ou alunos: não pode ser apagado. Pode arquivá-lo.',
    );
  }
  await curso.deleteOne();
}

/** Ordem do catálogo (API.md 5; índice Q4): destaques primeiro, depois `ordem`. */
const ORDEM_CATALOGO = { destaque: -1, ordem: 1, publicadoEm: -1 };

/** Cursos publicados para o catálogo, sem módulos. */
export async function listarCursosPublicos() {
  return Curso.find({ estado: 'publicado' }).select('-modulos').sort(ORDEM_CATALOGO).lean();
}

/**
 * Curso publicado pelo slug (índice Q5). Rascunho, arquivado ou inexistente → 404.
 * @param {string} slug
 */
export async function obterCursoPublico(slug) {
  const curso = await Curso.findOne({ slug, estado: 'publicado' })
    .select('-modulos.aulas.descricao')
    .lean();
  if (!curso) throw naoEncontrado();
  return curso;
}
