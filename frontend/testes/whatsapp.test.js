import { describe, expect, it } from 'vitest';
import { formatarTelefone, linkWhatsapp } from '../src/utilitarios/whatsapp.js';

describe('linkWhatsapp', () => {
  it('usa só os dígitos do número', () => {
    expect(linkWhatsapp('+244 900 000 000')).toBe('https://wa.me/244900000000');
  });

  it('codifica a mensagem', () => {
    expect(linkWhatsapp('+244900000000', 'Olá! Pedido CUR-7K3M9P & mais')).toBe(
      'https://wa.me/244900000000?text=Ol%C3%A1!%20Pedido%20CUR-7K3M9P%20%26%20mais',
    );
  });

  it('rejeita números curtos', () => {
    expect(() => linkWhatsapp('123')).toThrow(TypeError);
  });
});

describe('formatarTelefone', () => {
  it('agrupa números angolanos', () => {
    expect(formatarTelefone('+244900000000')).toBe('+244 900 000 000');
  });

  it('deixa outros números como estão', () => {
    expect(formatarTelefone('+351912345678')).toBe('+351912345678');
  });
});
