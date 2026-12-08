import { z } from 'zod';
import { camposPaginacao } from '../../utilitarios/paginacao.js';
import { esquemaObjectId } from '../cursos/esquemas.js';
import { ESTADOS_PEDIDO, FORMAS_PAGAMENTO } from './modelo.js';

/** POST /api/eu/pedidos (API.md 6). Nunca há preço no corpo: é lido no servidor. */
export const esquemaCriarPedido = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('curso'), cursoId: esquemaObjectId }),
  z.strictObject({
    tipo: z.literal('workshop'),
    workshopId: esquemaObjectId,
    sessaoId: esquemaObjectId,
    participante: z.strictObject({
      nome: z.string().trim().min(2).max(80),
      idade: z.number().int().min(0).max(120).optional(),
    }),
  }),
]);

const TIPOS = ['curso', 'workshop'];

export const esquemaListaPedidosAluno = z.strictObject({
  ...camposPaginacao,
  tipo: z.enum(TIPOS).optional(),
  estado: z.enum(ESTADOS_PEDIDO).optional(),
});

export const esquemaListaPedidosAdmin = z.strictObject({
  ...camposPaginacao,
  tipo: z.enum(TIPOS).optional(),
  estado: z.enum(ESTADOS_PEDIDO).optional(),
  q: z.string().trim().max(80).optional(),
});

/** A referência é validada no serviço (formato impossível → 404). */
export const esquemaReferencia = z.strictObject({ referencia: z.string().max(20) });

export const esquemaSlug = z.strictObject({ slug: z.string().max(80) });

const nota = z.string().trim().max(500);

export const esquemaConfirmar = z.strictObject({
  formaPagamento: z.enum(FORMAS_PAGAMENTO),
  notaInterna: nota.optional(),
});

export const esquemaRejeitar = z.strictObject({ motivo: z.string().trim().min(3).max(300) });

export const esquemaCancelarAdmin = z.strictObject({
  motivo: z.string().trim().min(3).max(300).optional(),
});

// Vazio (ou ausente) apaga a nota: o middleware de validação retira os campos vazios.
export const esquemaNota = z.strictObject({ notaInterna: nota.optional() });
