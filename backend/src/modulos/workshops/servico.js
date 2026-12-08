import mongoose from 'mongoose';
import { ErroApp, MENSAGENS } from '../../utilitarios/erros.js';
import { hojeLuanda } from '../../utilitarios/datas.js';
import { gerarSlug } from '../../utilitarios/slug.js';
import { Pedido } from '../pedidos/modelo.js';
import { Utilizador } from '../utilizadores/modelo.js';
import { porInicio, Workshop } from './modelo.js';

const naoEncontrado = () => new ErroApp(404, 'NAO_ENCONTRADO', 'Este workshop não existe.');
const versaoDesatualizada = () =>
  new ErroApp(409, 'VERSAO_DESATUALIZADA', MENSAGENS.VERSAO_DESATUALIZADA);
const jaCancelado = () =>
  new ErroApp(409, 'ESTADO_INVALIDO', 'Este workshop foi cancelado e já não pode ser alterado.');

/** Pedidos que ocupam (confirmado) ou podem vir a ocupar (pendente) um lugar. */
const ATIVOS = ['pendente', 'confirmado'];

function validarId(id) {
  if (!mongoose.isValidObjectId(id) || !/^[a-f0-9]{24}$/i.test(String(id))) throw naoEncontrado();
}

async function obterWorkshop(id, sessao = null) {
  validarId(id);
  const workshop = await Workshop.findById(id).session(sessao);
  if (!workshop) throw naoEncontrado();
  return workshop;
}

function exigirVersao(workshop, versao) {
  if (workshop.__v !== versao) throw versaoDesatualizada();
}

async function temPedidos(workshopId) {
  return (await Pedido.countDocuments({ workshopId }, { limit: 1 })) > 0;
}

/** Slug livre a partir do título: "workshop-etiqueta", "workshop-etiqueta-2", … */
async function slugLivre(titulo) {
  const base = gerarSlug(titulo);
  if (base.length < 3) {
    throw new ErroApp(400, 'VALIDACAO', MENSAGENS.VALIDACAO, [
      { campo: 'slug', mensagem: 'Indique o endereço do workshop (ex.: workshop-etiqueta).' },
    ]);
  }
  for (let n = 1; n <= 50; n += 1) {
    const sufixo = n === 1 ? '' : `-${n}`;
    const candidato = `${base.slice(0, 80 - sufixo.length).replace(/-+$/, '')}${sufixo}`;
    if (!(await Workshop.exists({ slug: candidato }))) return candidato;
  }
  throw new ErroApp(409, 'SLUG_EM_USO', 'Este endereço já está a ser usado.');
}

/** O PUT substitui: campos opcionais ausentes ficam vazios. */
function camposEditaveis(dados) {
  return {
    titulo: dados.titulo,
    resumo: dados.resumo,
    descricao: dados.descricao,
    temas: dados.temas,
    data: dados.data,
    local: dados.local,
    imagemUrl: dados.imagemUrl,
  };
}

// ---------------------------------------------------------------------------------------------
// Administração (API.md 7).

/** @param {{ estado?: string }} filtro */
export async function listarWorkshops({ estado } = {}) {
  return Workshop.find(estado ? { estado } : {})
    .sort({ data: -1, criadoEm: -1 })
    .lean();
}

export async function obterWorkshopAdmin(id) {
  return obterWorkshop(id);
}

/** Cria um workshop em rascunho; os ids de sessão que venham no corpo são ignorados. */
export async function criarWorkshop(dados) {
  const slug = dados.slug ?? (await slugLivre(dados.titulo));
  return Workshop.create({
    ...camposEditaveis(dados),
    slug,
    estado: 'rascunho',
    sessoes: dados.sessoes.map(({ id: _id, ...sessao }) => sessao),
  });
}

/**
 * Substitui dados e sessões (API.md 7). Sessões com id mantêm-no e as suas vagas ocupadas; sem id
 * são novas; um id que não pertence ao workshop é recusado. Corre numa transação: uma confirmação
 * que mude as vagas ocupadas entre a leitura e a gravação obriga a repetir (WriteConflict).
 * @param {string} id
 * @param {object} dados validados por esquemaEditarWorkshop
 */
export async function editarWorkshop(id, dados) {
  validarId(id);
  const sessaoBd = await mongoose.startSession();
  try {
    let resultado;
    await sessaoBd.withTransaction(async () => {
      resultado = await editarNaTransacao(id, dados, sessaoBd);
    });
    return resultado;
  } finally {
    await sessaoBd.endSession();
  }
}

async function editarNaTransacao(id, dados, sessaoBd) {
  const workshop = await obterWorkshop(id, sessaoBd);
  exigirVersao(workshop, dados.versao);
  if (workshop.estado === 'cancelado') throw jaCancelado();

  if (dados.slug && dados.slug !== workshop.slug && workshop.estado !== 'rascunho') {
    throw new ErroApp(
      422,
      'REGRA_NEGOCIO',
      'O endereço só pode ser alterado enquanto o workshop está em rascunho.',
      [{ campo: 'slug', mensagem: 'Volte a pôr o workshop em rascunho para mudar o endereço.' }],
    );
  }

  const atuais = new Map(workshop.sessoes.map((sessao) => [String(sessao._id), sessao]));
  const problemas = [];
  dados.sessoes.forEach((sessao, i) => {
    if (!sessao.id) return;
    const atual = atuais.get(sessao.id);
    if (!atual) {
      problemas.push({
        campo: `sessoes.${i}.id`,
        mensagem: 'Esta sessão não pertence ao workshop.',
      });
    } else if (sessao.vagas < atual.vagasOcupadas) {
      problemas.push({
        campo: `sessoes.${i}.vagas`,
        mensagem: `Já há ${atual.vagasOcupadas} inscrições confirmadas nesta sessão: as vagas não podem ser menos do que isso.`,
      });
    }
  });
  if (problemas.some((p) => p.campo.endsWith('.id'))) {
    throw new ErroApp(
      400,
      'VALIDACAO',
      MENSAGENS.VALIDACAO,
      problemas.filter((p) => p.campo.endsWith('.id')),
    );
  }
  if (problemas.length) {
    throw new ErroApp(
      422,
      'REGRA_NEGOCIO',
      'Há sessões com menos vagas do que inscritos.',
      problemas,
    );
  }
  if (workshop.estado === 'publicado' && dados.sessoes.length === 0) {
    throw new ErroApp(
      422,
      'REGRA_NEGOCIO',
      'Um workshop publicado tem de ter pelo menos uma sessão.',
      [{ campo: 'sessoes', mensagem: 'Adicione pelo menos uma sessão, ou encerre o workshop.' }],
    );
  }

  // Sessões removidas com inscrições (pendentes ou confirmadas) não podem ser apagadas.
  const mantidas = new Set(dados.sessoes.map((sessao) => sessao.id).filter(Boolean));
  const removidas = workshop.sessoes.filter((sessao) => !mantidas.has(String(sessao._id)));
  if (removidas.length) {
    const ocupada = removidas.some((sessao) => sessao.vagasOcupadas > 0);
    const comPedidos =
      ocupada ||
      (await Pedido.countDocuments(
        {
          sessaoId: mongoose.trusted({ $in: removidas.map((sessao) => sessao._id) }),
          estado: mongoose.trusted({ $in: ATIVOS }),
        },
        { limit: 1, session: sessaoBd },
      )) > 0;
    if (comPedidos) {
      throw new ErroApp(
        409,
        'TEM_DEPENDENCIAS',
        'Há inscrições numa sessão que tentou remover. Pode editá-la, mas não apagá-la.',
      );
    }
  }

  workshop.set({
    ...camposEditaveis(dados),
    ...(dados.slug ? { slug: dados.slug } : {}),
    sessoes: dados.sessoes.map(({ id: idSessao, ...sessao }) => ({
      ...sessao,
      ...(idSessao
        ? { _id: idSessao, vagasOcupadas: atuais.get(idSessao).vagasOcupadas }
        : { vagasOcupadas: 0 }),
    })),
  });
  return workshop.save({ session: sessaoBd });
}

/**
 * PATCH estado (API.md 7): publicar exige sessões; voltar a rascunho exige não haver pedidos.
 * Um workshop cancelado já não muda de estado.
 * @param {string} id
 * @param {{ estado: string, versao: number }} dados
 */
export async function mudarEstadoWorkshop(id, { estado, versao }) {
  const workshop = await obterWorkshop(id);
  exigirVersao(workshop, versao);
  if (workshop.estado === 'cancelado') throw jaCancelado();
  if (workshop.estado === estado) return workshop;

  if (estado === 'publicado' && workshop.sessoes.length < 1) {
    throw new ErroApp(422, 'REGRA_NEGOCIO', 'Falta informação para publicar este workshop.', [
      { campo: 'sessoes', mensagem: 'Adicione pelo menos uma sessão.' },
    ]);
  }
  if (estado === 'rascunho' && (await temPedidos(workshop._id))) {
    throw new ErroApp(
      409,
      'TEM_DEPENDENCIAS',
      'Este workshop já tem inscrições: não pode voltar a rascunho. Pode encerrá-lo ou cancelá-lo.',
    );
  }
  workshop.estado = estado;
  return workshop.save();
}

/**
 * Cancela o workshop (API.md 7, DATABASE.md 7): numa transação, o workshop passa a cancelado,
 * os pedidos pendentes e confirmados passam a cancelados (canceladoPor: sistema, com o motivo,
 * que o aluno vê) e as vagas ficam livres.
 * @param {string} id
 * @param {{ motivo: string }} dados
 */
export async function cancelarWorkshop(id, { motivo }) {
  validarId(id);
  const agora = new Date();
  const sessaoBd = await mongoose.startSession();
  try {
    let resultado;
    await sessaoBd.withTransaction(async () => {
      const workshop = await obterWorkshop(id, sessaoBd);
      if (workshop.estado === 'cancelado') throw jaCancelado();
      const { modifiedCount } = await Pedido.updateMany(
        { workshopId: workshop._id, estado: mongoose.trusted({ $in: ATIVOS }) },
        {
          $set: {
            estado: 'cancelado',
            canceladoPor: 'sistema',
            decididoEm: agora,
            motivo: `Workshop cancelado: ${motivo}`.slice(0, 300),
          },
        },
        { session: sessaoBd },
      );
      workshop.set({ estado: 'cancelado', canceladoEm: agora, motivoCancelamento: motivo });
      for (const sessao of workshop.sessoes) sessao.vagasOcupadas = 0;
      await workshop.save({ session: sessaoBd });
      resultado = { workshop, pedidosCancelados: modifiedCount };
    });
    return resultado;
  } finally {
    await sessaoBd.endSession();
  }
}

/**
 * Lista de inscritos para impressão (API.md 7), por sessão e depois por nome. Sem filtro de
 * estado, mostra os pendentes e os confirmados. Dados de menores: só para a administração.
 * @param {string} id
 * @param {{ sessaoId?: string, estado?: string }} filtro
 */
export async function listarInscritos(id, { sessaoId, estado }) {
  const workshop = await obterWorkshop(id);
  const sessoes = [...workshop.sessoes].sort(porInicio);
  if (sessaoId && !sessoes.some((sessao) => String(sessao._id) === sessaoId)) {
    throw new ErroApp(404, 'NAO_ENCONTRADO', 'Esta sessão não existe.');
  }
  const pedidos = await Pedido.find({
    workshopId: workshop._id,
    ...(sessaoId ? { sessaoId } : {}),
    estado: estado ?? mongoose.trusted({ $in: ATIVOS }),
  })
    .select('referencia estado participante sessaoId alunoId')
    .lean();

  const alunos = await Utilizador.find({
    _id: mongoose.trusted({ $in: [...new Set(pedidos.map((p) => String(p.alunoId)))] }),
  })
    .select('nome telefone email')
    .lean();
  const alunoPorId = new Map(alunos.map((aluno) => [String(aluno._id), aluno]));
  const ordemSessao = new Map(sessoes.map((sessao, i) => [String(sessao._id), i]));
  const sessaoPorId = new Map(sessoes.map((sessao) => [String(sessao._id), sessao]));

  return pedidos
    .map((pedido) => {
      const sessao = sessaoPorId.get(String(pedido.sessaoId));
      const aluno = alunoPorId.get(String(pedido.alunoId));
      return {
        referencia: pedido.referencia,
        estado: pedido.estado,
        participante: {
          nome: pedido.participante?.nome ?? null,
          idade: pedido.participante?.idade ?? null,
        },
        sessao: sessao
          ? { id: String(sessao._id), publico: sessao.publico, inicio: sessao.inicio }
          : null,
        responsavel: aluno
          ? { nome: aluno.nome, telefone: aluno.telefone ?? null, email: aluno.email }
          : null,
        _ordem: ordemSessao.get(String(pedido.sessaoId)) ?? sessoes.length,
      };
    })
    .sort(
      (a, b) =>
        a._ordem - b._ordem ||
        String(a.participante.nome).localeCompare(String(b.participante.nome), 'pt', {
          sensitivity: 'base',
        }),
    )
    .map(({ _ordem, ...linha }) => linha);
}

/** DELETE: só workshops sem pedidos (os outros encerram-se ou cancelam-se). */
export async function apagarWorkshop(id) {
  const workshop = await obterWorkshop(id);
  if (await temPedidos(workshop._id)) {
    throw new ErroApp(
      409,
      'TEM_DEPENDENCIAS',
      'Este workshop já tem pedidos: não pode ser apagado. Pode encerrá-lo ou cancelá-lo.',
    );
  }
  await workshop.deleteOne();
}

// ---------------------------------------------------------------------------------------------
// Público (API.md 5). Rascunhos nunca saem daqui.

/** Publicados a partir de hoje (dia de Luanda), por data (índice Q6). Também para o catálogo. */
export async function listarWorkshopsFuturos(agora = new Date()) {
  return Workshop.find({ estado: 'publicado', data: mongoose.trusted({ $gte: hojeLuanda(agora) }) })
    .sort({ data: 1 })
    .lean();
}

/** Os últimos 12 que já aconteceram (publicados ou encerrados), mais recentes primeiro. */
export async function listarWorkshopsPassados(agora = new Date()) {
  return Workshop.find({
    estado: mongoose.trusted({ $in: ['publicado', 'encerrado'] }),
    data: mongoose.trusted({ $lt: hojeLuanda(agora) }),
  })
    .sort({ data: -1 })
    .limit(12)
    .lean();
}

/**
 * Workshop pelo slug (índice Q7): publicado, encerrado ou cancelado. Rascunho → 404.
 * @param {string} slug
 */
export async function obterWorkshopPublico(slug) {
  const workshop = await Workshop.findOne({
    slug,
    estado: mongoose.trusted({ $in: ['publicado', 'encerrado', 'cancelado'] }),
  }).lean();
  if (!workshop) throw naoEncontrado();
  return workshop;
}
