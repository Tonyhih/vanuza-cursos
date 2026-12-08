/** Textos das sessões de workshop (DESIGN.md 6.3 "Sessão de workshop"). */

/** A partir de quantas vagas restantes a sessão mostra "Últimas vagas". */
export const LIMITE_ULTIMAS_VAGAS = 5;

/**
 * "Dos 6 aos 12 anos", "A partir dos 18 anos" ou null (sem faixa etária).
 * @param {{ idadeMin: number | null, idadeMax: number | null }} sessao
 */
export function faixaEtaria(sessao) {
  if (!Number.isInteger(sessao?.idadeMin) || !Number.isInteger(sessao?.idadeMax)) return null;
  if (sessao.idadeMax >= 99) return `A partir dos ${sessao.idadeMin} anos`;
  if (sessao.idadeMin === sessao.idadeMax) return `${sessao.idadeMin} anos`;
  return `Dos ${sessao.idadeMin} aos ${sessao.idadeMax} anos`;
}

/** Sessão para crianças (muda o ícone do crachá de público). */
export function sessaoInfantil(sessao) {
  return Number.isInteger(sessao?.idadeMax) && sessao.idadeMax < 18;
}

/**
 * Estado das vagas: { estado: 'esgotada' | 'fechada' | 'ultimas' | 'livre', texto }.
 * @param {{ vagasDisponiveis: number, esgotada: boolean, inscricoesAbertas: boolean }} sessao
 */
export function estadoVagas(sessao) {
  if (sessao.esgotada) return { estado: 'esgotada', texto: 'Esgotada' };
  if (!sessao.inscricoesAbertas) return { estado: 'fechada', texto: 'Inscrições fechadas' };
  const n = sessao.vagasDisponiveis;
  const texto = n === 1 ? 'Resta 1 vaga' : `${n} vagas disponíveis`;
  return { estado: n <= LIMITE_ULTIMAS_VAGAS ? 'ultimas' : 'livre', texto };
}

/** Há alguma sessão em que ainda é possível inscrever-se? */
export function temInscricoesAbertas(workshop) {
  return (workshop?.sessoes ?? []).some((s) => s.inscricoesAbertas && !s.esgotada);
}
