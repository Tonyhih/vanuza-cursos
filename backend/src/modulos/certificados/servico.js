import mongoose from 'mongoose';
import { ErroApp } from '../../utilitarios/erros.js';
import { blocoPaginacao, saltar } from '../../utilitarios/paginacao.js';
import { regexSemAcentos } from '../../utilitarios/pesquisa.js';
import { gerarPdfCertificado } from '../../servicos/pdf.js';
import { obterConfiguracoes } from '../configuracoes/servico.js';
import { Curso } from '../cursos/modelo.js';
import { Utilizador } from '../utilizadores/modelo.js';
import {
  Certificado,
  certificadoAdmin,
  certificadoAluno,
  certificadoPublico,
  gerarCodigo,
  normalizarCodigo,
} from './modelo.js';

const TENTATIVAS = 3;
const naoEncontrado = () => new ErroApp(404, 'NAO_ENCONTRADO', 'Este certificado não existe.');

/** Código do erro de chave duplicada, se for num índice com este campo. */
const duplicadoEm = (erro, campo) => erro?.code === 11000 && Boolean(erro.keyPattern?.[campo]);

/**
 * Emite o certificado de um aluno num curso, uma só vez (DATABASE.md 7): upsert por
 * { alunoId, cursoId } com $setOnInsert. Pedidos simultâneos: o índice único deixa passar um;
 * o outro lê o que ficou. Colisão de código (muito rara): gera outro, até 3 vezes.
 * Devolve o certificado (novo ou já existente, mesmo que revogado).
 * @param {{ alunoId: unknown, curso: { _id: unknown, titulo: string, duracaoTotalMin?: number }, concluidoEm?: Date | null }} dados
 */
export async function emitirCertificado({ alunoId, curso, concluidoEm }) {
  const filtro = { alunoId, cursoId: curso._id };
  const existente = await Certificado.findOne(filtro).lean();
  if (existente) return existente;
  const aluno = await Utilizador.findById(alunoId).select('nome').lean();
  if (!aluno) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Este aluno não existe.');

  for (let tentativa = 1; ; tentativa += 1) {
    try {
      return await Certificado.findOneAndUpdate(
        filtro,
        {
          $setOnInsert: {
            codigo: gerarCodigo(),
            nomeAluno: aluno.nome,
            tituloCurso: curso.titulo,
            cargaHorariaMin: curso.duracaoTotalMin ?? 0,
            concluidoEm: concluidoEm ?? new Date(),
            revogado: false,
          },
        },
        { upsert: true, returnDocument: 'after', lean: true, runValidators: true },
      );
    } catch (erro) {
      // O outro pedido simultâneo ganhou: o certificado já existe.
      if (duplicadoEm(erro, 'alunoId')) return Certificado.findOne(filtro).lean();
      if (!duplicadoEm(erro, 'codigo') || tentativa >= TENTATIVAS) throw erro;
    }
  }
}

/**
 * Certificados válidos do aluno por curso (para "Os meus cursos").
 * @returns {Promise<Map<string, { codigo: string }>>} cursoId → { codigo }
 */
export async function certificadosPorCurso(alunoId) {
  const certificados = await Certificado.find({ alunoId, revogado: false })
    .select('cursoId codigo')
    .lean();
  return new Map(certificados.map((c) => [String(c.cursoId), { codigo: c.codigo }]));
}

/** Cursos (slug) dos certificados, por id. */
async function cursosDe(certificados) {
  const ids = [...new Set(certificados.map((c) => String(c.cursoId)))];
  if (!ids.length) return new Map();
  const cursos = await Curso.find({ _id: mongoose.trusted({ $in: ids }) })
    .select('slug titulo')
    .lean();
  return new Map(cursos.map((curso) => [String(curso._id), curso]));
}

/** GET /api/eu/certificados: os do aluno, do mais recente para o mais antigo. */
export async function listarCertificadosAluno(alunoId) {
  const certificados = await Certificado.find({ alunoId }).sort({ concluidoEm: -1 }).lean();
  const cursos = await cursosDe(certificados);
  return certificados.map((c) => certificadoAluno(c, cursos.get(String(c.cursoId))));
}

/** Certificado pelo texto do código; formato impossível → 400 (API.md 5). */
async function porCodigo(texto) {
  const codigo = normalizarCodigo(texto);
  if (!codigo) {
    throw new ErroApp(400, 'VALIDACAO', 'O código não tem o formato certo (ex.: VC-7K3M-9P2Q).', [
      { campo: 'codigo', mensagem: 'Use o formato VC-XXXX-XXXX.' },
    ]);
  }
  const certificado = await Certificado.findOne({ codigo }).lean();
  if (!certificado) throw naoEncontrado();
  return certificado;
}

/** GET /api/publico/certificados/:codigo: projeção pública (sem e-mail nem telefone). */
export async function verificarCertificado(texto) {
  return certificadoPublico(await porCodigo(texto));
}

/**
 * GET /api/eu/certificados/:codigo/pdf: só o dono (ou a administração); de outra pessoa → 404
 * (não revela que existe). Revogado → 409.
 * @param {{ id: string, papel: string }} utilizador
 * @param {{ URL_SITE: string }} config
 * @returns {Promise<{ pdf: Buffer, nomeFicheiro: string }>}
 */
export async function pdfCertificado(utilizador, texto, config) {
  const certificado = await porCodigo(texto);
  if (utilizador.papel !== 'admin' && String(certificado.alunoId) !== String(utilizador.id)) {
    throw naoEncontrado();
  }
  if (certificado.revogado) {
    throw new ErroApp(409, 'ESTADO_INVALIDO', 'Este certificado foi revogado e já não é válido.');
  }
  const [configuracoes, curso] = await Promise.all([
    obterConfiguracoes(),
    Curso.findById(certificado.cursoId).select('slug').lean(),
  ]);
  const pdf = await gerarPdfCertificado(
    certificado,
    configuracoes.certificado ?? {},
    `${config.URL_SITE}/certificados/${certificado.codigo}`,
  );
  return {
    pdf,
    nomeFicheiro: `certificado-${curso?.slug ?? certificado.codigo.toLowerCase()}.pdf`,
  };
}

/** Projeções de administração para uma lista de certificados. */
async function paraAdmin(certificados) {
  const idsAlunos = [...new Set(certificados.map((c) => String(c.alunoId)))];
  const [alunos, cursos] = await Promise.all([
    idsAlunos.length
      ? Utilizador.find({ _id: mongoose.trusted({ $in: idsAlunos }) })
          .select('nome email')
          .lean()
      : [],
    cursosDe(certificados),
  ]);
  const alunoPorId = new Map(alunos.map((aluno) => [String(aluno._id), aluno]));
  return certificados.map((c) =>
    certificadoAdmin(c, {
      aluno: alunoPorId.get(String(c.alunoId)),
      curso: cursos.get(String(c.cursoId)),
    }),
  );
}

/**
 * GET /api/admin/certificados?q=…: pesquisa por código, nome ou curso; mais recentes primeiro.
 * @param {{ q?: string, pagina: number, limite: number }} filtro
 */
export async function pesquisarCertificados({ q, pagina, limite }) {
  let consulta = {};
  const texto = q?.trim();
  if (texto) {
    const codigo = normalizarCodigo(texto);
    const regex = regexSemAcentos(texto);
    consulta = {
      $or: [
        ...(codigo ? [{ codigo }] : []),
        { nomeAluno: regex },
        { tituloCurso: regex },
        { codigo: regex },
      ],
    };
  }
  const [certificados, total] = await Promise.all([
    Certificado.find(consulta)
      .sort({ criadoEm: -1 })
      .skip(saltar({ pagina, limite }))
      .limit(limite)
      .lean(),
    Certificado.countDocuments(consulta),
  ]);
  return {
    dados: await paraAdmin(certificados),
    paginacao: blocoPaginacao({ pagina, limite }, total),
  };
}

/** Certificados de um aluno, para a ficha da administração. */
export async function certificadosDoAluno(alunoId) {
  const certificados = await Certificado.find({ alunoId }).sort({ concluidoEm: -1 }).lean();
  return paraAdmin(certificados);
}

/**
 * POST /api/admin/certificados/:codigo/revogar: atómico (só se ainda não estiver revogado).
 * Já revogado → 409.
 */
export async function revogarCertificado(texto, { motivo }, adminId) {
  const certificado = await porCodigo(texto);
  const revogado = await Certificado.findOneAndUpdate(
    { _id: certificado._id, revogado: false },
    {
      $set: {
        revogado: true,
        revogadoEm: new Date(),
        revogadoPor: adminId,
        motivoRevogacao: motivo,
      },
    },
    { returnDocument: 'after', lean: true },
  );
  if (!revogado) {
    throw new ErroApp(409, 'ESTADO_INVALIDO', 'Este certificado já foi revogado.');
  }
  const [admin] = await paraAdmin([revogado]);
  return admin;
}
