import { describe, expect, it } from 'vitest';
import casos from '../../backend/testes/dados/casos-youtube.json';
import { extrairIdYoutube, miniaturaYoutube } from '../src/utilitarios/youtube.js';

// Os mesmos casos dos testes da API (T5.3): as duas funções têm de concordar.
describe('extrairIdYoutube', () => {
  it.each(casos.validos)('aceita %j', (entrada, esperado) => {
    expect(extrairIdYoutube(entrada)).toBe(esperado);
  });

  it.each(casos.invalidos)('recusa %j', (entrada) => {
    expect(extrairIdYoutube(entrada)).toBeNull();
  });

  it('miniatura pública', () => {
    expect(miniaturaYoutube('dQw4w9WgXcQ')).toBe(
      'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    );
  });
});
