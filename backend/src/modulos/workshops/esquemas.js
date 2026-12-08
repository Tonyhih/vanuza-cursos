import { z } from 'zod';
import { REGEX_SLUG } from '../../utilitarios/slug.js';
import { diaLuanda, inicioDiaLuanda } from '../../utilitarios/datas.js';
import { esquemaUrlHttps } from '../configuracoes/esquemas.js';
import { esquemaObjectId } from '../cursos/esquemas.js';
import { ESTADOS_PEDIDO } from '../pedidos/modelo.js';
import { ESTADOS_WORKSHOP, MAX_SESSOES, problemasSessoes } from './modelo.js';

const instante = z.iso
  .datetime({ offset: true, message: 'Indique a data e a hora.' })
  .transform((valor) => new Date(valor));

/**
 * Dia do workshop: "AAAA-MM-DD" (o dia em Luanda) ou um instante ISO (o editor pode devolver o
 * que leu). Guarda-se sempre 00:00 de Luanda.
 */
const esquemaDia = z
  .union([z.iso.date(), z.iso.datetime({ offset: true })], {
    message: 'Indique a data do workshop.',
  })
  .transform((valor) => inicioDiaLuanda(valor.length === 10 ? valor : diaLuanda(new Date(valor))));

const idade = z.number().int().min(0).max(120);

const esquemaSessao = z.strictObject({
  id: esquemaObjectId.optional(),
  publico: z.string().trim().min(2).max(40),
  idadeMin: idade.optional(),
  idadeMax: idade.optional(),
  inicio: instante,
  fim: instante,
  precoKz: z.number().int().min(1).max(10_000_000),
  vagas: z.number().int().min(1).max(1000),
});

const esquemaTema = z.strictObject({
  titulo: z.string().trim().min(2).max(80),
  pontos: z.array(z.string().trim().min(2).max(160)).max(10).default([]),
});

/** Campos editáveis (API.md 7). Estado, vagasOcupadas e cancelamento nunca vêm do cliente. */
const camposWorkshop = {
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(80)
    .regex(REGEX_SLUG, 'Use só letras minúsculas, números e hífenes (ex.: workshop-etiqueta).')
    .optional(),
  titulo: z.string().trim().min(3).max(120),
  resumo: z.string().trim().min(10).max(200),
  descricao: z.string().trim().max(5000).optional(),
  temas: z.array(esquemaTema).max(4).default([]),
  data: esquemaDia,
  local: z.strictObject({
    nome: z.string().trim().min(2).max(160),
    endereco: z.string().trim().max(200).optional(),
    cidade: z.string().trim().min(2).max(80),
    mapaUrl: esquemaUrlHttps.optional(),
  }),
  imagemUrl: esquemaUrlHttps.optional(),
  sessoes: z.array(esquemaSessao).max(MAX_SESSOES).default([]),
};

/** Regras entre campos: idades, horário no dia do workshop, ids de sessão não repetidos. */
function regrasSessoes(dados, contexto) {
  for (const { campo, mensagem } of problemasSessoes(dados)) {
    contexto.addIssue({ code: 'custom', path: campo.split('.').map(numero), message: mensagem });
  }
  const vistos = new Set();
  dados.sessoes.forEach((sessao, i) => {
    if (!sessao.id) return;
    if (vistos.has(sessao.id)) {
      contexto.addIssue({
        code: 'custom',
        path: ['sessoes', i, 'id'],
        message: 'Identificador repetido.',
      });
    }
    vistos.add(sessao.id);
  });
}

const numero = (parte) => (/^\d+$/.test(parte) ? Number(parte) : parte);

/** POST /api/admin/workshops. A versão pode vir (o editor envia sempre) e é ignorada. */
export const esquemaCriarWorkshop = z
  .strictObject({ ...camposWorkshop, versao: z.number().int().min(0).optional() })
  .superRefine(regrasSessoes);

/** PUT /api/admin/workshops/:id: inclui a versão lida pelo editor. */
export const esquemaEditarWorkshop = z
  .strictObject({ ...camposWorkshop, versao: z.number().int().min(0) })
  .superRefine(regrasSessoes);

export const esquemaEstadoWorkshop = z.strictObject({
  estado: z.enum(['publicado', 'rascunho', 'encerrado']),
  versao: z.number().int().min(0),
});

export const esquemaCancelarWorkshop = z.strictObject({
  motivo: z.string().trim().min(3).max(300),
});

export const esquemaListaWorkshops = z.strictObject({
  estado: z.enum(ESTADOS_WORKSHOP).optional(),
});

export const esquemaInscritos = z.strictObject({
  sessaoId: esquemaObjectId.optional(),
  estado: z.enum(ESTADOS_PEDIDO).optional(),
});

export const esquemaIdWorkshop = z.strictObject({ id: z.string() });

export const esquemaListaPublica = z.strictObject({
  quando: z.enum(['futuros', 'passados']).default('futuros'),
});
