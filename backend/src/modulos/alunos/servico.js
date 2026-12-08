import mongoose from 'mongoose';
import { ErroApp } from '../../utilitarios/erros.js';
import { blocoPaginacao, saltar } from '../../utilitarios/paginacao.js';
import { regexSemAcentos } from '../../utilitarios/pesquisa.js';
import { Curso } from '../cursos/modelo.js';
import { Inscricao, PROGRESSO_INICIAL } from '../inscricoes/modelo.js';
import { Pedido, pedidoAdmin } from '../pedidos/modelo.js';
import { calcularPercentagem, idsAulas } from '../progresso/servico.js';
import { Utilizador } from '../utilizadores/modelo.js';

const alunoNaoEncontrado = () => new ErroApp(404, 'NAO_ENCONTRADO', 'Este aluno não existe.');
const cursoNaoEncontrado = () => new ErroApp(404, 'NAO_ENCONTRADO', 'Este curso não existe.');
const eId = (texto) => /^[a-f0-9]{24}$/i.test(String(texto));

/** Linha da lista (API.md 7). */
function alunoResumo(aluno, cursosAtivos = 0) {
  return {
    id: String(aluno._id),
    nome: aluno.nome,
    email: aluno.email,
    telefone: aluno.telefone,
    ativo: aluno.ativo,
    criadoEm: aluno.criadoEm,
    ultimoAcessoEm: aluno.ultimoAcessoEm ?? null,
    cursosAtivos,
  };
}

/** Só utilizadores com papel = aluno: uma administradora "não existe" nesta área. */
async function obterAlunoOu404(id) {
  if (!eId(id)) throw alunoNaoEncontrado();
  const aluno = await Utilizador.findOne({ _id: id, papel: 'aluno' }).lean();
  if (!aluno) throw alunoNaoEncontrado();
  return aluno;
}

async function contarCursosAtivos(ids) {
  if (!ids.length) return new Map();
  const contagens = await Inscricao.aggregate([
    { $match: { alunoId: { $in: ids }, ativa: true } },
    { $group: { _id: '$alunoId', total: { $sum: 1 } } },
  ]);
  return new Map(contagens.map((c) => [String(c._id), c.total]));
}

/** GET /api/admin/alunos?q=&pagina=: por criadoEm desc; q no nome, e-mail ou telefone. */
export async function listarAlunos({ q, ...paginacao }) {
  const filtro = { papel: 'aluno' };
  if (q) {
    const digitos = q.replace(/\D/g, '');
    filtro.$or = [
      { nome: regexSemAcentos(q) },
      { email: regexSemAcentos(q) },
      ...(digitos.length >= 3 ? [{ telefone: new RegExp(digitos) }] : []),
    ];
  }
  const [alunos, total] = await Promise.all([
    Utilizador.find(filtro)
      .sort({ criadoEm: -1, _id: -1 })
      .skip(saltar(paginacao))
      .limit(paginacao.limite)
      .lean(),
    Utilizador.countDocuments(filtro),
  ]);
  const cursosAtivos = await contarCursosAtivos(alunos.map((a) => a._id));
  return {
    dados: alunos.map((aluno) => alunoResumo(aluno, cursosAtivos.get(String(aluno._id)) ?? 0)),
    paginacao: blocoPaginacao(paginacao, total),
  };
}

/** Inscrição na ficha do aluno: o curso, o acesso e o progresso atual. */
function inscricaoFicha(inscricao, curso) {
  const aulas = curso ? idsAulas(curso) : [];
  const concluidas = inscricao.progresso?.aulasConcluidas ?? [];
  return {
    curso: curso
      ? { id: String(curso._id), slug: curso.slug, titulo: curso.titulo, totalAulas: aulas.length }
      : null,
    ativa: inscricao.ativa,
    origem: inscricao.origem,
    concedidaEm: inscricao.concedidaEm,
    retiradaEm: inscricao.retiradaEm ?? null,
    motivoRetirada: inscricao.motivoRetirada ?? null,
    progresso: {
      percentagem: calcularPercentagem(concluidas, aulas),
      aulasConcluidas: concluidas.map(String).filter((id) => aulas.includes(id)).length,
      concluidoEm: inscricao.progresso?.concluidoEm ?? null,
    },
  };
}

/** GET /api/admin/alunos/:id: perfil, inscrições com progresso, pedidos recentes. */
export async function obterAluno(id) {
  const aluno = await obterAlunoOu404(id);
  const [inscricoes, pedidos] = await Promise.all([
    Inscricao.find({ alunoId: aluno._id }).sort({ ativa: -1, concedidaEm: -1 }).lean(),
    Pedido.find({ alunoId: aluno._id }).sort({ criadoEm: -1 }).limit(20).lean(),
  ]);
  const idsCursos = [
    ...new Set(
      [...inscricoes, ...pedidos]
        .map((x) => x.cursoId)
        .filter(Boolean)
        .map(String),
    ),
  ];
  const cursos = await Curso.find({ _id: mongoose.trusted({ $in: idsCursos }) })
    .select('slug titulo modulos._id modulos.aulas._id')
    .lean();
  const porId = new Map(cursos.map((curso) => [String(curso._id), curso]));
  const cursoDe = (x) => porId.get(String(x.cursoId)) ?? null;
  return {
    ...alunoResumo(aluno, inscricoes.filter((i) => i.ativa).length),
    inscricoes: inscricoes.map((inscricao) => inscricaoFicha(inscricao, cursoDe(inscricao))),
    pedidos: pedidos.map((pedido) => {
      const curso = cursoDe(pedido);
      return pedidoAdmin(pedido, {
        curso: curso ? { slug: curso.slug, titulo: curso.titulo } : null,
        aluno,
        decisor: null,
      });
    }),
    // Certificados chegam na F10.
    certificados: [],
  };
}

/**
 * PATCH /api/admin/alunos/:id { ativo }. Desativar incrementa versaoToken: todas as sessões
 * terminam já. Reativar mantém tudo (inscrições e progresso).
 */
export async function mudarAtivo(id, { ativo }) {
  if (!eId(id)) throw alunoNaoEncontrado();
  const alvo = await Utilizador.findById(id).select('papel').lean();
  if (!alvo) throw alunoNaoEncontrado();
  if (alvo.papel !== 'aluno') {
    throw new ErroApp(422, 'REGRA_NEGOCIO', 'Não é possível desativar uma conta de administração.');
  }
  const alteracao = ativo
    ? { $set: { ativo: true } }
    : { $set: { ativo: false }, $inc: { versaoToken: 1 } };
  // Desativar uma conta já desativada não volta a mexer na versão.
  const filtro = { _id: id, papel: 'aluno', ...(ativo ? {} : { ativo: true }) };
  await Utilizador.updateOne(filtro, alteracao);
  const aluno = await Utilizador.findById(id).lean();
  const cursosAtivos = await contarCursosAtivos([aluno._id]);
  return alunoResumo(aluno, cursosAtivos.get(String(aluno._id)) ?? 0);
}

/**
 * POST /api/admin/alunos/:id/acessos { cursoId }: acesso manual. Cria a inscrição ou reativa
 * a que existia (mantém o progresso). → { criada, inscricao }
 */
export async function concederAcesso(id, { cursoId }, adminId) {
  const aluno = await obterAlunoOu404(id);
  const curso = await Curso.findById(cursoId)
    .select('slug titulo modulos._id modulos.aulas._id')
    .lean();
  if (!curso) throw cursoNaoEncontrado();
  const agora = new Date();
  const concessao = {
    ativa: true,
    origem: 'manual',
    concedidaPor: adminId,
    concedidaEm: agora,
  };

  const reativada = await Inscricao.findOneAndUpdate(
    { alunoId: aluno._id, cursoId: curso._id, ativa: false },
    {
      $set: concessao,
      $unset: { pedidoId: '', retiradaPor: '', retiradaEm: '', motivoRetirada: '' },
    },
    { returnDocument: 'after', lean: true },
  );
  if (reativada) return { criada: false, inscricao: inscricaoFicha(reativada, curso) };

  try {
    const criada = await Inscricao.create({
      alunoId: aluno._id,
      cursoId: curso._id,
      ...concessao,
      progresso: PROGRESSO_INICIAL,
    });
    return { criada: true, inscricao: inscricaoFicha(criada.toObject(), curso) };
  } catch (erro) {
    // Já existe (ativa, ou criada ao mesmo tempo noutro pedido).
    if (erro?.code === 11000) {
      throw new ErroApp(409, 'JA_TEM_ACESSO', 'Este aluno já tem acesso a este curso.');
    }
    throw erro;
  }
}

/**
 * POST /api/admin/alunos/:id/acessos/:cursoId/retirar { motivo }: ativa = false, mantém o
 * progresso. Sem inscrição → 404; já retirada → devolve-a como está.
 */
export async function retirarAcesso(id, cursoId, { motivo }, adminId) {
  const aluno = await obterAlunoOu404(id);
  if (!eId(cursoId)) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Este aluno não tem este curso.');
  await Inscricao.updateOne(
    { alunoId: aluno._id, cursoId, ativa: true },
    {
      $set: { ativa: false, retiradaPor: adminId, retiradaEm: new Date(), motivoRetirada: motivo },
    },
  );
  const inscricao = await Inscricao.findOne({ alunoId: aluno._id, cursoId }).lean();
  if (!inscricao) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Este aluno não tem este curso.');
  const curso = await Curso.findById(cursoId)
    .select('slug titulo modulos._id modulos.aulas._id')
    .lean();
  return inscricaoFicha(inscricao, curso);
}
