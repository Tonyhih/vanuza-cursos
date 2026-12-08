import { diaLuanda, inicioDiaLuanda } from '../../utilitarios/datas.js';
import { Inscricao } from '../inscricoes/modelo.js';
import { Pedido } from '../pedidos/modelo.js';
import { paraAdmin } from '../pedidos/servico.js';
import { Utilizador } from '../utilizadores/modelo.js';

const PENDENTES_NO_PAINEL = 5;

/**
 * Início e fim (exclusivo) do mês civil de Luanda que contém `agora`, em UTC.
 * Ex.: 2026-12-31T23:30Z é 1 de janeiro em Luanda → [2026-12-31T23:00Z, 2027-01-31T23:00Z).
 * @param {Date} agora
 */
export function mesLuanda(agora) {
  const [ano, mes] = diaLuanda(agora).split('-').map(Number);
  const seguinte = mes === 12 ? { ano: ano + 1, mes: 1 } : { ano, mes: mes + 1 };
  const dia = ({ ano: a, mes: m }) => `${a}-${String(m).padStart(2, '0')}-01`;
  return { inicio: inicioDiaLuanda(dia({ ano, mes })), fim: inicioDiaLuanda(dia(seguinte)) };
}

/**
 * GET /api/admin/painel (API.md 7): os quatro indicadores e os pedidos pendentes mais antigos.
 * Receita do mês: pedidos confirmados com decididoEm no mês civil atual de Luanda (índice Q12).
 * @param {Date} [agora]
 */
export async function obterPainel(agora = new Date()) {
  const { inicio, fim } = mesLuanda(agora);
  const [pedidosPendentes, alunos, inscricoesAtivas, receita, antigos] = await Promise.all([
    Pedido.countDocuments({ estado: 'pendente' }),
    // Contas eliminadas (DATABASE.md 9.3) já não contam como alunos.
    Utilizador.countDocuments({ papel: 'aluno', anonimizadoEm: null }),
    Inscricao.countDocuments({ ativa: true }),
    Pedido.aggregate([
      { $match: { estado: 'confirmado', decididoEm: { $gte: inicio, $lt: fim } } },
      { $group: { _id: null, total: { $sum: '$valorKz' } } },
    ]),
    Pedido.find({ estado: 'pendente' }).sort({ criadoEm: 1 }).limit(PENDENTES_NO_PAINEL).lean(),
  ]);
  return {
    pedidosPendentes,
    alunos,
    inscricoesAtivas,
    receitaMesKz: receita[0]?.total ?? 0,
    pendentesMaisAntigos: await paraAdmin(antigos),
  };
}
