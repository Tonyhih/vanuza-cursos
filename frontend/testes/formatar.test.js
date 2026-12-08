import { describe, expect, it } from 'vitest';
import {
  formatarData,
  formatarHora,
  formatarIntervaloHoras,
  formatarKz,
  formatarTelefone,
} from '../src/utilitarios/formatar.js';

describe('formatarKz', () => {
  it('usa ponto nos milhares e "Kz"', () => {
    expect(formatarKz(20000)).toBe('20.000 Kz');
    expect(formatarKz(2000)).toBe('2.000 Kz');
    expect(formatarKz(1250000)).toBe('1.250.000 Kz');
    expect(formatarKz(500)).toBe('500 Kz');
    expect(formatarKz(0)).toBe('0 Kz');
  });

  it('rejeita valores não inteiros', () => {
    expect(() => formatarKz(10.5)).toThrow(TypeError);
  });
});

describe('formatarData (fuso de Luanda)', () => {
  // 23h30 UTC de 27/11 já é 28/11 em Luanda (UTC+1).
  const data = '2026-11-27T23:30:00.000Z';

  it('curta', () => {
    expect(formatarData(data)).toBe('28 nov. 2026');
  });

  it('numérica', () => {
    expect(formatarData(data, 'numerica')).toBe('28/11/2026');
  });

  it('longa', () => {
    expect(formatarData(data, 'longa')).toBe('sábado, 28 de novembro de 2026');
  });

  it('rejeita datas inválidas', () => {
    expect(() => formatarData('não é data')).toThrow(TypeError);
  });
});

describe('horas', () => {
  it('formata como no cartaz', () => {
    expect(formatarHora('2026-11-28T08:00:00.000Z')).toBe('9h00');
    expect(formatarIntervaloHoras('2026-11-28T08:00:00.000Z', '2026-11-28T11:00:00.000Z')).toBe(
      '9h00–12h00',
    );
  });
});

describe('formatarTelefone', () => {
  it('mostra os números de Angola sem indicativo, em grupos de 3', () => {
    expect(formatarTelefone('+244923456789')).toBe('923 456 789');
  });

  it('mantém os outros números como estão', () => {
    expect(formatarTelefone('+351912345678')).toBe('+351912345678');
    expect(formatarTelefone(undefined)).toBe('');
  });
});
