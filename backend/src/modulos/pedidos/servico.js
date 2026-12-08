import mongoose from 'mongoose';
import { ErroApp } from '../../utilitarios/erros.js';
import { blocoPaginacao, saltar } from '../../utilitarios/paginacao.js';
import { regexSemAcentos } from '../../utilitarios/pesquisa.js';
import {
  comReferenciaUnica,
  normalizarReferencia,
  PREFIXOS_PEDIDO,
} from '../../utilitarios/referencias.js';
import { registar } from '../../utilitarios/registo.js';
import { emailPedidoConfirmado } from '../../servicos/modelosEmail.js';
import { Curso } from '../cursos/modelo.js';
import { Inscricao, PROGRESSO_INICIAL } from '../inscricoes/modelo.js';
import { Utilizador } from '../utilizadores/modelo.js';
import { Pedido, pedidoAdmin, pedidoAluno } from './modelo.js';

const pedidoNaoEncontrado = () => new ErroApp(404, 'NAO_ENCONTRADO', 'Este pedido não existe.');
const cursoNaoEncontrado = () => new ErroApp(404, 'NAO_ENCONTRADO', 'Este curso não existe.');

const MENSAGENS_ESTADO = {
  confirmado: 'Este pedido já foi confirmado.',
  rejeitado: 'Este pedido foi rejeitado.',
  cancelado: 'Este pedido foi cancelado.',
  pendente: 'Este pedido ainda está pendente.',
};

/** Referência vinda do endereço: formato impossível é simplesmente um pedido que não existe. */
function referenciaOu404(texto) {
  const referencia = normalizarReferencia(texto);
  if (!referencia) throw pedidoNaoEncontrado();
  return referencia;
}

/** O pedido existe mas não está no estado pedido: 409 ESTADO_INVALIDO (ou 404 se não existe). */
async function erroDeEstado(filtro) {
  const pedido = await Pedido.findOne(filtro).select('estado').lean();
  if (!pedido) return pedidoNaoEncontrado();
  return new ErroApp(409, 'ESTADO_INVALIDO', MENSAGENS_ESTADO[pedido.estado]);
}

/** { slug, titulo } atuais dos cursos dos pedidos, por id. */
async function cursosDosPedidos(pedidos) {
  const ids = [...new Set(pedidos.filter((p) => p.cursoId).map((p) => String(p.cursoId)))];
  if (!ids.length) return new Map();
  const cursos = await Curso.find({ _id: mongoose.trusted({ $in: ids }) })
    .select('slug titulo')
    .lean();
  return new Map(
    cursos.map((curso) => [String(curso._id), { slug: curso.slug, titulo: curso.titulo }]),
  );
}

async function paraAluno(pedidos) {
  const cursos = await cursosDosPedidos(pedidos);
  return pedidos.map((pedido) =>
    pedidoAluno(pedido, { curso: cursos.get(String(pedido.cursoId)) ?? null }),
  );
}

async function paraAdmin(pedidos) {
  const cursos = await cursosDosPedidos(pedidos);
  const idsUtilizadores = [
    ...new Set(pedidos.flatMap((p) => [p.alunoId, p.decididoPor].filter(Boolean).map(String))),
  ];
  const utilizadores = await Utilizador.find({ _id: mongoose.trusted({ $in: idsUtilizadores }) })
    .select('nome email telefone')
    .lean();
  const porId = new Map(utilizadores.map((u) => [String(u._id), u]));
  return pedidos.map((pedido) =>
    pedidoAdmin(pedido, {
      curso: cursos.get(String(pedido.cursoId)) ?? null,
      aluno: porId.get(String(pedido.alunoId)) ?? null,
      decisor: pedido.decididoPor ? (porId.get(String(pedido.decididoPor)) ?? null) : null,
    }),
  );
}

const pendenteExiste = (referencia) =>
  new ErroApp(
    409,
    'PEDIDO_PENDENTE_EXISTE',
    `Já tem um pedido pendente para este curso (${referencia}).`,
    [{ referencia }],
  );

// ---------------------------------------------------------------------------------------------
// Aluno (API.md 6): todas as consultas filtram por alunoId (DATABASE.md 6, regra 1).

/**
 * Cria um pedido de curso. O preço e a descrição são lidos aqui, nunca vêm do cliente.
 * @param {string} alunoId
 * @param {{ cursoId: string }} dados
 */
export async function criarPedidoCurso(alunoId, { cursoId }) {
  const curso = await Curso.findOne({ _id: cursoId, estado: 'publicado' })
    .select('titulo slug precoKz')
    .lean();
  if (!curso) throw cursoNaoEncontrado();

  const inscricao = await Inscricao.exists({ alunoId, cursoId, ativa: true });
  if (inscricao) throw new ErroApp(409, 'JA_TEM_ACESSO', 'Já tem acesso a este curso.');

  const pendente = await Pedido.findOne({ alunoId, cursoId, tipo: 'curso', estado: 'pendente' })
    .select('referencia')
    .lean();
  if (pendente) throw pendenteExiste(pendente.referencia);

  try {
    const pedido = await comReferenciaUnica(PREFIXOS_PEDIDO.curso, (referencia) =>
      Pedido.create({
        referencia,
        tipo: 'curso',
        alunoId,
        cursoId,
        descricaoItem: curso.titulo,
        valorKz: curso.precoKz,
        estado: 'pendente',
      }),
    );
    return pedidoAluno(pedido.toObject(), { curso: { slug: curso.slug, titulo: curso.titulo } });
  } catch (erro) {
    // Duplo toque: dois pedidos ao mesmo tempo; o índice Q12 deixa passar só um.
    if (erro?.code === 11000 && erro.keyPattern?.cursoId) {
      const primeiro = await Pedido.findOne({ alunoId, cursoId, tipo: 'curso', estado: 'pendente' })
        .select('referencia')
        .lean();
      if (primeiro) throw pendenteExiste(primeiro.referencia);
    }
    throw erro;
  }
}

/**
 * "Os meus pedidos", mais recentes primeiro (Q9).
 * @param {string} alunoId
 * @param {{ tipo?: string, estado?: string, pagina: number, limite: number }} filtro
 */
export async function listarPedidosAluno(alunoId, { tipo, estado, ...paginacao }) {
  const filtro = { alunoId, ...(tipo ? { tipo } : {}), ...(estado ? { estado } : {}) };
  const [pedidos, total] = await Promise.all([
    Pedido.find(filtro)
      .sort({ criadoEm: -1 })
      .skip(saltar(paginacao))
      .limit(paginacao.limite)
      .lean(),
    Pedido.countDocuments(filtro),
  ]);
  return { dados: await paraAluno(pedidos), paginacao: blocoPaginacao(paginacao, total) };
}

export async function obterPedidoAluno(alunoId, textoReferencia) {
  const referencia = referenciaOu404(textoReferencia);
  const pedido = await Pedido.findOne({ referencia, alunoId }).lean();
  if (!pedido) throw pedidoNaoEncontrado();
  return (await paraAluno([pedido]))[0];
}

/** O aluno cancela um pedido seu ainda pendente. */
export async function cancelarPedidoAluno(alunoId, textoReferencia) {
  const referencia = referenciaOu404(textoReferencia);
  const pedido = await Pedido.findOneAndUpdate(
    { referencia, alunoId, estado: 'pendente' },
    { $set: { estado: 'cancelado', canceladoPor: 'aluno', decididoEm: new Date() } },
    { returnDocument: 'after', lean: true },
  );
  if (!pedido) throw await erroDeEstado({ referencia, alunoId });
  return (await paraAluno([pedido]))[0];
}

/**
 * Estado do botão da página do curso (API.md 6): acesso e pedido pendente.
 * @param {string} alunoId
 * @param {string} slug
 */
export async function estadoCursoAluno(alunoId, slug) {
  const curso = await Curso.findOne({ slug }).select('estado').lean();
  if (!curso) throw cursoNaoEncontrado();
  const [inscricao, pendente] = await Promise.all([
    Inscricao.exists({ alunoId, cursoId: curso._id, ativa: true }),
    Pedido.findOne({ alunoId, cursoId: curso._id, tipo: 'curso', estado: 'pendente' })
      .select('referencia valorKz')
      .lean(),
  ]);
  // Um curso que não está publicado só "existe" para quem já tem acesso.
  if (curso.estado !== 'publicado' && !inscricao) throw cursoNaoEncontrado();
  return {
    temAcesso: Boolean(inscricao),
    pedidoPendente: pendente
      ? { referencia: pendente.referencia, valorKz: pendente.valorKz }
      : null,
  };
}

// ---------------------------------------------------------------------------------------------
// Administração (API.md 7).

/** Filtro da pesquisa `q`: referência exata ou parte do nome, e-mail ou telefone do aluno. */
async function filtroPesquisa(q) {
  const referencia = normalizarReferencia(q);
  if (referencia) return { referencia };
  const regex = regexSemAcentos(q.trim());
  const digitos = q.replace(/\D/g, '');
  const alunos = await Utilizador.find({
    $or: [
      { nome: regex },
      { email: regex },
      ...(digitos.length >= 3 ? [{ telefone: new RegExp(digitos) }] : []),
    ],
  })
    .select('_id')
    .limit(200)
    .lean();
  return { alunoId: mongoose.trusted({ $in: alunos.map((aluno) => aluno._id) }) };
}

/**
 * Lista da administração. Pendentes: mais antigos primeiro (Q10); restantes: mais recentes.
 * Sem filtro de estado, os pendentes aparecem primeiro.
 * @param {{ estado?: string, tipo?: string, q?: string, pagina: number, limite: number }} filtro
 */
export async function listarPedidosAdmin({ estado, tipo, q, ...paginacao }) {
  const filtro = {
    ...(estado ? { estado } : {}),
    ...(tipo ? { tipo } : {}),
    ...(q?.trim() ? await filtroPesquisa(q) : {}),
  };
  let consulta;
  if (estado) {
    consulta = Pedido.find(filtro)
      .sort({ criadoEm: estado === 'pendente' ? 1 : -1 })
      .skip(saltar(paginacao))
      .limit(paginacao.limite)
      .lean();
  } else {
    // Na agregação os valores não são convertidos: aqui já são strings e ObjectIds.
    consulta = Pedido.aggregate([
      { $match: filtro },
      {
        $addFields: {
          _grupo: { $cond: [{ $eq: ['$estado', 'pendente'] }, 0, 1] },
          _ordem: {
            $cond: [
              { $eq: ['$estado', 'pendente'] },
              { $toLong: '$criadoEm' },
              { $multiply: [-1, { $toLong: '$criadoEm' }] },
            ],
          },
        },
      },
      { $sort: { _grupo: 1, _ordem: 1 } },
      { $skip: saltar(paginacao) },
      { $limit: paginacao.limite },
      { $project: { _grupo: 0, _ordem: 0 } },
    ]);
  }
  const [pedidos, total] = await Promise.all([consulta, Pedido.countDocuments(filtro)]);
  return { dados: await paraAdmin(pedidos), paginacao: blocoPaginacao(paginacao, total) };
}

export async function obterPedidoAdmin(textoReferencia) {
  const referencia = referenciaOu404(textoReferencia);
  const pedido = await Pedido.findOne({ referencia }).lean();
  if (!pedido) throw pedidoNaoEncontrado();
  return (await paraAdmin([pedido]))[0];
}

/**
 * Confirma um pedido pendente (DATABASE.md 7): numa transação, o pedido passa a confirmado e a
 * inscrição é criada ou reativada. O e-mail só é enviado depois de gravar, e a sua falha não
 * desfaz nada.
 * @param {string} textoReferencia
 * @param {{ formaPagamento: string, notaInterna?: string }} dados
 * @param {string} adminId
 * @param {{ enviar: Function }} servicoEmail
 * @param {{ URL_SITE: string }} config
 */
export async function confirmarPedido(textoReferencia, dados, adminId, servicoEmail, config) {
  const referencia = referenciaOu404(textoReferencia);
  const agora = new Date();
  let pedido = null;

  const sessao = await mongoose.startSession();
  try {
    await sessao.withTransaction(async () => {
      pedido = await Pedido.findOneAndUpdate(
        { referencia, estado: 'pendente' },
        {
          $set: {
            estado: 'confirmado',
            formaPagamento: dados.formaPagamento,
            decididoPor: adminId,
            decididoEm: agora,
            ...(dados.notaInterna ? { notaInterna: dados.notaInterna } : {}),
          },
        },
        { returnDocument: 'after', lean: true, session: sessao, runValidators: true },
      );
      if (!pedido) return;
      if (pedido.tipo !== 'curso') {
        throw new ErroApp(
          422,
          'REGRA_NEGOCIO',
          'Os pedidos de workshops chegam numa fase seguinte.',
        );
      }
      // Cria a inscrição ou reativa a que já existia (mantém o progresso).
      await Inscricao.updateOne(
        { alunoId: pedido.alunoId, cursoId: pedido.cursoId },
        {
          $set: {
            ativa: true,
            origem: 'pedido',
            pedidoId: pedido._id,
            concedidaPor: adminId,
            concedidaEm: agora,
          },
          $unset: { retiradaPor: '', retiradaEm: '', motivoRetirada: '' },
          $setOnInsert: { progresso: PROGRESSO_INICIAL },
        },
        { upsert: true, session: sessao },
      );
    });
  } finally {
    await sessao.endSession();
  }
  if (!pedido) throw await erroDeEstado({ referencia });

  const [resposta] = await paraAdmin([pedido]);
  avisarConfirmacao(resposta, servicoEmail, config);
  return resposta;
}

/** E-mail "pedido confirmado" (T7.4). Não espera nem falha o pedido HTTP. */
function avisarConfirmacao(pedido, servicoEmail, config) {
  if (!pedido.aluno?.email) return;
  const mensagem = emailPedidoConfirmado({
    nome: pedido.aluno.nome,
    descricaoItem: pedido.descricaoItem,
    referencia: pedido.referencia,
    link: `${config.URL_SITE}/conta/cursos`,
  });
  Promise.resolve()
    .then(() =>
      servicoEmail.enviar({
        para: { email: pedido.aluno.email, nome: pedido.aluno.nome },
        ...mensagem,
      }),
    )
    .catch((erro) => {
      registar('erro', 'falha ao enviar e-mail de pedido confirmado', {
        referencia: pedido.referencia,
        motivo: erro?.message,
      });
    });
}

/** Rejeita um pedido pendente, com o motivo (visível ao aluno). */
export async function rejeitarPedido(textoReferencia, { motivo }, adminId) {
  const referencia = referenciaOu404(textoReferencia);
  const pedido = await Pedido.findOneAndUpdate(
    { referencia, estado: 'pendente' },
    { $set: { estado: 'rejeitado', motivo, decididoPor: adminId, decididoEm: new Date() } },
    { returnDocument: 'after', lean: true, runValidators: true },
  );
  if (!pedido) throw await erroDeEstado({ referencia });
  return (await paraAdmin([pedido]))[0];
}

/**
 * Cancela um pedido pendente. Um curso confirmado não se cancela: retira-se o acesso (F8).
 * Workshops confirmados (libertar a vaga) chegam na F9.
 */
export async function cancelarPedidoAdmin(textoReferencia, { motivo }, adminId) {
  const referencia = referenciaOu404(textoReferencia);
  const pedido = await Pedido.findOneAndUpdate(
    { referencia, estado: 'pendente' },
    {
      $set: {
        estado: 'cancelado',
        canceladoPor: 'admin',
        decididoPor: adminId,
        decididoEm: new Date(),
        ...(motivo ? { motivo } : {}),
      },
    },
    { returnDocument: 'after', lean: true, runValidators: true },
  );
  if (pedido) return (await paraAdmin([pedido]))[0];

  const existente = await Pedido.findOne({ referencia }).select('estado tipo').lean();
  if (!existente) throw pedidoNaoEncontrado();
  if (existente.estado === 'confirmado' && existente.tipo === 'curso') {
    throw new ErroApp(
      409,
      'ESTADO_INVALIDO',
      'Um pedido de curso confirmado não se cancela. Para tirar o acesso, retire-o na ficha do aluno.',
    );
  }
  throw new ErroApp(409, 'ESTADO_INVALIDO', MENSAGENS_ESTADO[existente.estado]);
}

/** Nota interna (só a administração a vê). Texto vazio apaga a nota. */
export async function guardarNota(textoReferencia, { notaInterna }) {
  const referencia = referenciaOu404(textoReferencia);
  const pedido = await Pedido.findOneAndUpdate(
    { referencia },
    notaInterna ? { $set: { notaInterna } } : { $unset: { notaInterna: '' } },
    { returnDocument: 'after', lean: true, runValidators: true },
  );
  if (!pedido) throw pedidoNaoEncontrado();
  return (await paraAdmin([pedido]))[0];
}
