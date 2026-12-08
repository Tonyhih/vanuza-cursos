import mongoose from 'mongoose';
import { z } from 'zod';
import { REGEX_SLUG } from '../../utilitarios/slug.js';
import { extrairIdYoutube } from '../../servicos/youtube.js';
import { esquemaUrlHttps } from '../configuracoes/esquemas.js';
import { ESTADOS_CURSO } from './modelo.js';

export const esquemaObjectId = z
  .string()
  .refine((valor) => mongoose.isValidObjectId(valor) && /^[a-f0-9]{24}$/i.test(valor), {
    message: 'Identificador inválido.',
  });

/** Aceita o ID do YouTube ou um link (watch?v=, youtu.be/, shorts/, embed/). */
const esquemaVideo = z
  .string()
  .trim()
  .max(300)
  .transform((valor, contexto) => {
    const id = extrairIdYoutube(valor);
    if (!id) {
      contexto.addIssue({ code: 'custom', message: 'Indique um link válido do YouTube.' });
      return z.NEVER;
    }
    return id;
  });

const esquemaAula = z.strictObject({
  id: esquemaObjectId.optional(),
  titulo: z.string().trim().min(2).max(120),
  descricao: z.string().trim().max(5000).optional(),
  idVideo: esquemaVideo,
  duracaoMin: z.number().int().min(1).max(600),
  gratuita: z.boolean().default(false),
});

const esquemaModulo = z.strictObject({
  id: esquemaObjectId.optional(),
  titulo: z.string().trim().min(2).max(120),
  aulas: z.array(esquemaAula).max(60).default([]),
});

/** Campos editáveis de um curso (API.md 7). Derivados e estado nunca vêm do cliente. */
const camposCurso = {
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(80)
    .regex(REGEX_SLUG, 'Use só letras minúsculas, números e hífenes (ex.: etiqueta-a-mesa).')
    .optional(),
  titulo: z.string().trim().min(3).max(120),
  resumo: z.string().trim().min(10).max(200),
  descricao: z.string().trim().min(10).max(5000),
  aprendizagens: z.array(z.string().trim().min(3).max(160)).max(12).default([]),
  publicoAlvo: z.string().trim().max(200).optional(),
  imagemCapaUrl: esquemaUrlHttps.optional(),
  idVideoApresentacao: esquemaVideo.optional(),
  precoKz: z.number().int().min(1).max(10_000_000),
  destaque: z.boolean().default(false),
  ordem: z.number().int().min(-1000).max(1000).default(0),
  modulos: z.array(esquemaModulo).max(30).default([]),
};

/** Ids de aulas e módulos não se repetem no mesmo pedido. */
function semIdsRepetidos(dados, contexto) {
  const vistos = new Set();
  dados.modulos.forEach((modulo, m) => {
    const itens = [
      [modulo.id, ['modulos', m, 'id']],
      ...modulo.aulas.map((aula, a) => [aula.id, ['modulos', m, 'aulas', a, 'id']]),
    ];
    for (const [id, caminho] of itens) {
      if (!id) continue;
      if (vistos.has(id)) {
        contexto.addIssue({ code: 'custom', path: caminho, message: 'Identificador repetido.' });
      }
      vistos.add(id);
    }
  });
}

/** POST /api/admin/cursos. A versão pode vir (o editor envia sempre) e é ignorada. */
export const esquemaCriarCurso = z
  .strictObject({ ...camposCurso, versao: z.number().int().min(0).optional() })
  .superRefine(semIdsRepetidos);

/** PUT /api/admin/cursos/:id: inclui a versão lida pelo editor. */
export const esquemaEditarCurso = z
  .strictObject({ ...camposCurso, versao: z.number().int().min(0) })
  .superRefine(semIdsRepetidos);

export const esquemaEstadoCurso = z.strictObject({
  estado: z.enum(ESTADOS_CURSO),
  versao: z.number().int().min(0),
});

export const esquemaListaCursos = z.strictObject({ estado: z.enum(ESTADOS_CURSO).optional() });

export const esquemaIdCurso = z.strictObject({ id: z.string() });

export const esquemaValidarYoutube = z.strictObject({
  url: z.string().trim().min(1).max(300),
});
