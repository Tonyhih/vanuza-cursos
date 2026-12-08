/**
 * Datas em Africa/Luanda (UTC+1 todo o ano, sem hora de verão). A API guarda e devolve UTC
 * (API.md 1); estas funções só servem as regras que dependem do dia local.
 */
const DESVIO_LUANDA_MS = 60 * 60 * 1000;
export const UM_DIA_MS = 24 * 60 * 60 * 1000;

/**
 * Dia de Luanda de um instante: "2026-11-28".
 * @param {Date} data
 */
export function diaLuanda(data) {
  return new Date(data.getTime() + DESVIO_LUANDA_MS).toISOString().slice(0, 10);
}

/**
 * 00:00 de Luanda desse dia, em UTC ("2026-11-28" → 2026-11-27T23:00:00.000Z).
 * @param {string} dia "AAAA-MM-DD"
 */
export function inicioDiaLuanda(dia) {
  return new Date(`${dia}T00:00:00+01:00`);
}

/** 00:00 de hoje em Luanda. */
export function hojeLuanda(agora = new Date()) {
  return inicioDiaLuanda(diaLuanda(agora));
}

/**
 * "28/11/2026 14h00" (hora de Luanda), para descrições que ficam no histórico.
 * @param {Date} data
 */
export function dataHoraLuanda(data) {
  const local = new Date(data.getTime() + DESVIO_LUANDA_MS).toISOString();
  const [ano, mes, dia] = local.slice(0, 10).split('-');
  return `${dia}/${mes}/${ano} ${local.slice(11, 13)}h${local.slice(14, 16)}`;
}
