import { z } from 'zod';
import { camposPaginacao } from '../../utilitarios/paginacao.js';
import { esquemaObjectId } from '../cursos/esquemas.js';

export const esquemaListaAlunos = z.strictObject({
  ...camposPaginacao,
  q: z.string().trim().max(80).optional(),
});

/** O id é verificado no serviço: um id impossível é um aluno que não existe (404). */
export const esquemaIdAluno = z.strictObject({ id: z.string().max(40) });

export const esquemaIdAlunoCurso = z.strictObject({
  id: z.string().max(40),
  cursoId: z.string().max(40),
});

export const esquemaAtivo = z.strictObject({ ativo: z.boolean() });

export const esquemaConcederAcesso = z.strictObject({ cursoId: esquemaObjectId });

export const esquemaRetirarAcesso = z.strictObject({ motivo: z.string().trim().min(3).max(300) });
