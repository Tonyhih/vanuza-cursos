/**
 * Formatação de valores para a interface (DESIGN 3.3 e PRD RNF-08).
 * O Intl dá resultados diferentes conforme o motor e a língua (ex.: "20 000" ou "2000"),
 * por isso os formatos curtos são montados aqui, de forma previsível.
 */

const FUSO = 'Africa/Luanda';
const MESES_CURTOS = [
  'jan.',
  'fev.',
  'mar.',
  'abr.',
  'mai.',
  'jun.',
  'jul.',
  'ago.',
  'set.',
  'out.',
  'nov.',
  'dez.',
];

const formatoPartes = new Intl.DateTimeFormat('pt-PT', {
  timeZone: FUSO,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hourCycle: 'h23',
});

const formatoLongo = new Intl.DateTimeFormat('pt-PT', { timeZone: FUSO, dateStyle: 'full' });

/**
 * Formata um valor inteiro em Kwanzas: 20000 → "20.000 Kz".
 * @param {number} valor
 * @returns {string}
 */
export function formatarKz(valor) {
  if (!Number.isInteger(valor)) {
    throw new TypeError('O valor em Kz tem de ser um número inteiro.');
  }
  const sinal = valor < 0 ? '-' : '';
  const digitos = String(Math.abs(valor)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sinal}${digitos} Kz`;
}

/**
 * Componentes da data no fuso de Luanda.
 * @param {Date | string} data
 */
function partes(data) {
  const instante = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(instante.getTime())) {
    throw new TypeError('Data inválida.');
  }
  const mapa = Object.fromEntries(
    formatoPartes.formatToParts(instante).map((parte) => [parte.type, parte.value]),
  );
  return {
    instante,
    dia: Number(mapa.day),
    mes: Number(mapa.month),
    ano: Number(mapa.year),
    hora: Number(mapa.hour),
    minuto: mapa.minute,
  };
}

/**
 * Formata uma data (UTC vinda da API) no fuso de Luanda.
 * - "curta": "28 nov. 2026"
 * - "numerica": "28/11/2026"
 * - "longa": "sábado, 28 de novembro de 2026"
 * @param {Date | string} data
 * @param {'curta' | 'numerica' | 'longa'} [estilo]
 * @returns {string}
 */
export function formatarData(data, estilo = 'curta') {
  const { instante, dia, mes, ano } = partes(data);
  if (estilo === 'numerica') {
    return `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${ano}`;
  }
  if (estilo === 'longa') {
    return formatoLongo.format(instante);
  }
  return `${dia} ${MESES_CURTOS[mes - 1]} ${ano}`;
}

/**
 * Partes da data para o crachá de data (DESIGN.md 6.4): { dia: 28, mes: 'NOV', ano: 2026 }.
 * @param {Date | string} data
 * @returns {{ dia: number, mes: string, ano: number }}
 */
export function partesCrachaData(data) {
  const { dia, mes, ano } = partes(data);
  return { dia, mes: MESES_CURTOS[mes - 1].replace('.', '').toUpperCase(), ano };
}

/**
 * Hora no fuso de Luanda: "9h00".
 * @param {Date | string} data
 * @returns {string}
 */
export function formatarHora(data) {
  const { hora, minuto } = partes(data);
  return `${hora}h${minuto}`;
}

/**
 * Intervalo de horas: "9h00–12h00".
 * @param {Date | string} inicio
 * @param {Date | string} fim
 * @returns {string}
 */
export function formatarIntervaloHoras(inicio, fim) {
  return `${formatarHora(inicio)}–${formatarHora(fim)}`;
}

/**
 * Telefone para mostrar e editar: os números de Angola ficam sem indicativo ("923 456 789");
 * os restantes mantêm o formato internacional.
 * @param {string} telefone em E.164, ex.: "+244923456789"
 * @returns {string}
 */
export function formatarTelefone(telefone) {
  const texto = String(telefone ?? '');
  const angola = /^\+244(\d{3})(\d{3})(\d{3})$/.exec(texto);
  return angola ? angola.slice(1).join(' ') : texto;
}

/**
 * Duração em minutos para leitura: 45 → "45 min"; 125 → "2 h 05 min"; 120 → "2 h".
 * @param {number} minutos
 * @returns {string}
 */
export function formatarDuracao(minutos) {
  const total = Math.max(0, Math.round(Number(minutos) || 0));
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  if (!horas) return `${resto} min`;
  return resto ? `${horas} h ${String(resto).padStart(2, '0')} min` : `${horas} h`;
}
