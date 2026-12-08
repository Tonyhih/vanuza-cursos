/**
 * npm run dados-exemplo (T11.2): dados fictícios para desenvolvimento e demonstração.
 * Recusa produção (NODE_ENV=production ou a base "vanuza_cursos") e uma base que já tem dados,
 * a não ser com `limpar`, que apaga primeiro os dados (exceto as migrações).
 * Todos os e-mails são @exemplo.ao; a palavra-passe é PALAVRA_PASSE_EXEMPLO.
 */
import mongoose from 'mongoose';
import { ErroApp } from '../../utilitarios/erros.js';
import { UM_DIA_MS, diaLuanda, inicioDiaLuanda } from '../../utilitarios/datas.js';
import { gerarReferencia } from '../../utilitarios/referencias.js';
import { emitirCertificado } from '../certificados/servico.js';
import { Curso } from '../cursos/modelo.js';
import { Inscricao } from '../inscricoes/modelo.js';
import { Pedido } from '../pedidos/modelo.js';
import { Utilizador } from '../utilizadores/modelo.js';
import { gerarHash } from '../utilizadores/palavrasPasse.js';
import { Workshop } from '../workshops/modelo.js';

export const PALAVRA_PASSE_EXEMPLO = 'exemplo-vanuza-2026';
export const BASE_PRODUCAO = 'vanuza_cursos';
// Big Buck Bunny (Blender Foundation, CC BY): um vídeo público que se pode incorporar.
const VIDEO = 'aqz-KE-bpKQ';

/**
 * Lança um erro se não for seguro escrever dados de exemplo nesta base.
 * @param {{ ambiente: string, base: string }} destino
 */
export function verificarDestino({ ambiente, base }) {
  if (ambiente === 'production' || base === BASE_PRODUCAO) {
    throw new ErroApp(
      422,
      'REGRA_NEGOCIO',
      'Recusado: os dados de exemplo nunca se criam em produção.',
    );
  }
}

const aula = (titulo, duracaoMin, extra = {}) => ({
  titulo,
  idVideo: VIDEO,
  duracaoMin,
  descricao: null,
  ...extra,
});

const CURSOS = [
  {
    slug: 'etiqueta-a-mesa',
    titulo: 'Etiqueta à Mesa',
    resumo: 'Tudo para estar à vontade num almoço de negócios ou num jantar formal.',
    descricao:
      'Um curso prático sobre o lugar de cada talher, copo e guardanapo, a postura e a conversa à mesa.',
    aprendizagens: ['Usar os talheres pela ordem certa', 'Ler a disposição de uma mesa formal'],
    precoKz: 25000,
    estado: 'publicado',
    destaque: true,
    ordem: 1,
    modulos: [
      {
        titulo: 'Começar',
        aulas: [aula('Boas-vindas', 4, { gratuita: true }), aula('A mesa posta: o mapa', 12)],
      },
      {
        titulo: 'Durante a refeição',
        aulas: [aula('Os talheres', 15), aula('Os copos e o guardanapo', 10)],
      },
    ],
  },
  {
    slug: 'imagem-pessoal-e-postura',
    titulo: 'Imagem Pessoal e Postura',
    resumo: 'Como se apresentar com confiança: vestuário, postura e primeira impressão.',
    descricao: 'Vestuário para cada ocasião, postura, cumprimentos e a primeira impressão.',
    aprendizagens: ['Escolher o vestuário para cada ocasião'],
    precoKz: 30000,
    estado: 'publicado',
    ordem: 2,
    modulos: [
      {
        titulo: 'Imagem',
        aulas: [aula('A primeira impressão', 8, { gratuita: true }), aula('Vestuário', 14)],
      },
    ],
  },
  {
    slug: 'protocolo-empresarial',
    titulo: 'Protocolo Empresarial',
    resumo: 'Reuniões, apresentações e eventos de empresa sem hesitações.',
    descricao: 'Em preparação.',
    precoKz: 40000,
    estado: 'rascunho',
    ordem: 3,
    modulos: [{ titulo: 'Reuniões', aulas: [aula('Antes da reunião', 10)] }],
  },
];

const ALUNOS = [
  { nome: 'Maria Silva', email: 'maria@exemplo.ao', telefone: '+244923000001' },
  { nome: 'João Baptista', email: 'joao@exemplo.ao', telefone: '+244923000002' },
  { nome: 'Ana Costa', email: 'ana@exemplo.ao', telefone: '+244923000003' },
];

/** Apaga os documentos de todas as coleções, exceto o registo das migrações. */
async function limparBase(bd) {
  const colecoes = await bd.collections();
  await Promise.all(
    colecoes
      .filter((colecao) => colecao.collectionName !== 'migracoes')
      .map((colecao) => colecao.deleteMany({})),
  );
}

/**
 * Cria os dados de exemplo.
 * @param {{ ambiente: string, limpar?: boolean, agora?: Date }} opcoes
 * @returns {Promise<Record<string, number>>} quantos documentos de cada tipo
 */
export async function criarDadosExemplo({ ambiente, limpar = false, agora = new Date() }) {
  const bd = mongoose.connection.db;
  verificarDestino({ ambiente, base: bd.databaseName });
  if (limpar) {
    await limparBase(bd);
  } else if ((await Curso.estimatedDocumentCount()) || (await Pedido.estimatedDocumentCount())) {
    throw new ErroApp(
      409,
      'ESTADO_INVALIDO',
      'A base já tem cursos ou pedidos. Use --limpar para apagar tudo e recomeçar.',
    );
  }

  const hash = await gerarHash(PALAVRA_PASSE_EXEMPLO);
  const comuns = { hashPalavraPasse: hash, privacidadeAceiteEm: agora };
  let admin = await Utilizador.findOne({ papel: 'admin' }).lean();
  if (!admin) {
    admin = await Utilizador.create({
      nome: 'Vanuza (exemplo)',
      email: 'admin@exemplo.ao',
      telefone: '+244923000000',
      papel: 'admin',
      ...comuns,
    });
  }
  const [maria, joao, ana] = await Utilizador.create(ALUNOS.map((a) => ({ ...a, ...comuns })));
  const [etiqueta, imagem] = await Curso.create(
    CURSOS.map((curso) => ({
      ...curso,
      publicadoEm: curso.estado === 'publicado' ? agora : undefined,
    })),
  );

  // Workshop daqui a 30 dias (dia de Luanda), com uma sessão para crianças e outra para adultos.
  const dia = diaLuanda(new Date(agora.getTime() + 30 * UM_DIA_MS));
  const hora = (h) => new Date(`${dia}T${String(h).padStart(2, '0')}:00:00+01:00`);
  const workshop = await Workshop.create({
    slug: 'workshop-etiqueta-social',
    titulo: 'Workshop Etiqueta Social e à Mesa',
    resumo: 'Uma manhã prática sobre como se apresentar, conversar e estar à mesa.',
    descricao: 'Exercícios práticos em grupo, com um almoço no fim.',
    temas: [
      { titulo: 'Etiqueta Social', pontos: ['Apresentações e cumprimentos', 'Postura'] },
      { titulo: 'Etiqueta à Mesa', pontos: ['Talheres', 'Copos e guardanapo'] },
    ],
    data: inicioDiaLuanda(dia),
    local: { nome: 'Hotel de exemplo', endereco: 'Rua de exemplo, 1', cidade: 'Luanda' },
    estado: 'publicado',
    sessoes: [
      {
        publico: 'Crianças',
        idadeMin: 6,
        idadeMax: 12,
        inicio: hora(9),
        fim: hora(12),
        precoKz: 15000,
        vagas: 20,
        vagasOcupadas: 1,
      },
      { publico: 'Adultos', inicio: hora(14), fim: hora(18), precoKz: 25000, vagas: 30 },
    ],
  });
  const [criancas, adultos] = workshop.sessoes;

  const pedido = (dados) => ({
    referencia: gerarReferencia(dados.tipo === 'curso' ? 'CUR' : 'WSH'),
    ...dados,
  });
  const decidido = { decididoPor: admin._id, decididoEm: agora, formaPagamento: 'transferencia' };
  const [pedidoMaria] = await Pedido.create([
    pedido({
      tipo: 'curso',
      alunoId: maria._id,
      cursoId: etiqueta._id,
      descricaoItem: etiqueta.titulo,
      valorKz: etiqueta.precoKz,
      estado: 'confirmado',
      ...decidido,
    }),
    pedido({
      tipo: 'curso',
      alunoId: joao._id,
      cursoId: imagem._id,
      descricaoItem: imagem.titulo,
      valorKz: imagem.precoKz,
    }),
    pedido({
      tipo: 'workshop',
      alunoId: ana._id,
      workshopId: workshop._id,
      sessaoId: criancas._id,
      participante: { nome: 'Rita Costa', idade: 8 },
      descricaoItem: `${workshop.titulo} — Crianças`,
      valorKz: criancas.precoKz,
      estado: 'confirmado',
      ...decidido,
    }),
    pedido({
      tipo: 'workshop',
      alunoId: joao._id,
      workshopId: workshop._id,
      sessaoId: adultos._id,
      participante: { nome: 'João Baptista' },
      descricaoItem: `${workshop.titulo} — Adultos`,
      valorKz: adultos.precoKz,
    }),
  ]);

  // A Maria concluiu o curso: acesso, progresso a 100 % e certificado.
  const aulas = etiqueta.modulos.flatMap((m) => m.aulas.map((a) => a._id));
  await Inscricao.create({
    alunoId: maria._id,
    cursoId: etiqueta._id,
    origem: 'pedido',
    pedidoId: pedidoMaria._id,
    concedidaPor: admin._id,
    concedidaEm: agora,
    progresso: {
      aulasConcluidas: aulas,
      ultimaAulaId: aulas.at(-1),
      percentagem: 100,
      concluidoEm: agora,
    },
  });
  await emitirCertificado({ alunoId: maria._id, curso: etiqueta, concluidoEm: agora });

  return {
    alunos: ALUNOS.length,
    cursos: CURSOS.length,
    workshops: 1,
    pedidos: 4,
    inscricoes: 1,
    certificados: 1,
  };
}
